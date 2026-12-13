import { toSvgString, type StickerDef } from "trazo/core";

export type StickerExportFormat = "svg" | "png";

interface ZipFileEntry {
  name: string;
  data: Uint8Array;
  compress?: boolean;
}

interface DownloadStickerPackOptions {
  stickers: readonly StickerDef[];
  format: StickerExportFormat;
  color?: string;
  paletteId: string;
  scope: string;
  pngSize?: number;
  svgSize?: number;
  onProgress?: (completed: number, total: number) => void;
}

const MIT_LICENSE_TEXT = `MIT License

Copyright (c) 2026 Aditya Ojha

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;

const textEncoder = new TextEncoder();

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function getDosTimestamp(date: Date) {
  const year = Math.max(1980, date.getFullYear());
  return {
    dosTime: ((date.getHours() & 0x1f) << 11) | ((date.getMinutes() & 0x3f) << 5) | ((date.getSeconds() >> 1) & 0x1f),
    dosDate: (((year - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0x0f) << 5) | (date.getDate() & 0x1f),
  };
}

async function deflateRaw(input: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const stream = new CompressionStream("deflate-raw");
    const writer = stream.writable.getWriter();
    const writePromise = writer.write(new Uint8Array(input)).then(() => writer.close());
    const compressed = await new Response(stream.readable).arrayBuffer();
    await writePromise;
    return new Uint8Array(compressed);
  } catch {
    return null;
  }
}

async function createZipBlob(entries: readonly ZipFileEntry[]): Promise<Blob> {
  const { dosTime, dosDate } = getDosTimestamp(new Date());
  const prepared = await Promise.all(
    entries.map(async (entry) => {
      const nameBytes = textEncoder.encode(entry.name);
      const crc = crc32(entry.data);
      let method = 0;
      let payload = entry.data;
      if (entry.compress && entry.data.byteLength > 0) {
        const deflated = await deflateRaw(entry.data);
        if (deflated && deflated.byteLength < entry.data.byteLength) {
          method = 8;
          payload = deflated;
        }
      }
      return { nameBytes, crc, method, payload, uncompressedSize: entry.data.byteLength };
    }),
  );

  let localSize = 0;
  let centralSize = 0;
  for (const item of prepared) {
    localSize += 30 + item.nameBytes.byteLength + item.payload.byteLength;
    centralSize += 46 + item.nameBytes.byteLength;
  }

  const output = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(output.buffer);
  const offsets: number[] = [];

  let offset = 0;
  for (const item of prepared) {
    offsets.push(offset);
    view.setUint32(offset, 0x04034b50, true);
    view.setUint16(offset + 4, 20, true);
    view.setUint16(offset + 6, 0x0800, true);
    view.setUint16(offset + 8, item.method, true);
    view.setUint16(offset + 10, dosTime, true);
    view.setUint16(offset + 12, dosDate, true);
    view.setUint32(offset + 14, item.crc, true);
    view.setUint32(offset + 18, item.payload.byteLength, true);
    view.setUint32(offset + 22, item.uncompressedSize, true);
    view.setUint16(offset + 26, item.nameBytes.byteLength, true);
    offset += 30;
    output.set(item.nameBytes, offset);
    offset += item.nameBytes.byteLength;
    output.set(item.payload, offset);
    offset += item.payload.byteLength;
  }

  const centralOffset = offset;
  prepared.forEach((item, i) => {
    view.setUint32(offset, 0x02014b50, true);
    view.setUint16(offset + 4, 20, true);
    view.setUint16(offset + 6, 20, true);
    view.setUint16(offset + 8, 0x0800, true);
    view.setUint16(offset + 10, item.method, true);
    view.setUint16(offset + 12, dosTime, true);
    view.setUint16(offset + 14, dosDate, true);
    view.setUint32(offset + 16, item.crc, true);
    view.setUint32(offset + 20, item.payload.byteLength, true);
    view.setUint32(offset + 24, item.uncompressedSize, true);
    view.setUint16(offset + 28, item.nameBytes.byteLength, true);
    view.setUint32(offset + 42, offsets[i], true);
    offset += 46;
    output.set(item.nameBytes, offset);
    offset += item.nameBytes.byteLength;
  });

  view.setUint32(offset, 0x06054b50, true);
  view.setUint16(offset + 8, prepared.length, true);
  view.setUint16(offset + 10, prepared.length, true);
  view.setUint32(offset + 12, centralSize, true);
  view.setUint32(offset + 16, centralOffset, true);

  return new Blob([output], { type: "application/zip" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function rasterizeStickerPng(
  def: StickerDef,
  options: { exportSize: number; color?: string; rotate?: number },
  reusableCanvas?: HTMLCanvasElement,
): Promise<Blob | null> {
  const { exportSize, color, rotate = 0 } = options;
  const svgMarkup = toSvgString(def, { size: exportSize, color, rotate, title: def.name });
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;

  const img = new window.Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to rasterize ${def.id}`));
    img.src = dataUrl;
  });

  const canvas = reusableCanvas ?? document.createElement("canvas");
  if (canvas.width !== exportSize) canvas.width = exportSize;
  if (canvas.height !== exportSize) canvas.height = exportSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, exportSize, exportSize);
  ctx.drawImage(img, 0, 0, exportSize, exportSize);
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
}

export async function downloadStickerPackZip({
  stickers,
  format,
  color,
  paletteId,
  scope,
  pngSize = 512,
  svgSize = 256,
  onProgress,
}: DownloadStickerPackOptions): Promise<{ filename: string; count: number }> {
  const total = stickers.length;
  if (total === 0) throw new Error("No stickers to export");

  const useCategoryFolders = new Set(stickers.map((item) => item.category)).size > 1;
  const entries: ZipFileEntry[] = [];

  if (format === "svg") {
    for (const def of stickers) {
      const markup = toSvgString(def, { size: svgSize, color, title: def.name });
      entries.push({
        name: useCategoryFolders ? `${def.category}/${def.id}.svg` : `${def.id}.svg`,
        data: textEncoder.encode(markup),
        compress: true,
      });
    }
    onProgress?.(total, total);
  } else {
    const results = new Array<ZipFileEntry | null>(total).fill(null);
    let nextIndex = 0;
    let completed = 0;

    const runWorker = async (canvas: HTMLCanvasElement): Promise<void> => {
      const idx = nextIndex++;
      if (idx >= total) return;
      const def = stickers[idx];
      const pngBlob = await rasterizeStickerPng(def, { exportSize: pngSize, color }, canvas);
      if (pngBlob) {
        results[idx] = {
          name: useCategoryFolders ? `${def.category}/${def.id}.png` : `${def.id}.png`,
          data: new Uint8Array(await pngBlob.arrayBuffer()),
          compress: false,
        };
      }
      onProgress?.(++completed, total);
      return runWorker(canvas);
    };

    await Promise.all(
      Array.from({ length: Math.min(4, total) }, () => {
        const canvas = document.createElement("canvas");
        canvas.width = pngSize;
        canvas.height = pngSize;
        return runWorker(canvas);
      }),
    );

    for (const item of results) if (item) entries.push(item);
    if (entries.length === 0) throw new Error("Failed to rasterize stickers for PNG export");
  }

  entries.push({ name: "LICENSE.txt", data: textEncoder.encode(MIT_LICENSE_TEXT), compress: true });
  const parts = ["trazo", scope === "all" ? "stickers" : scope];
  if (paletteId !== "mix") parts.push(paletteId);
  const filename = `${parts.join("-")}-${format}.zip`;
  downloadBlob(await createZipBlob(entries), filename);
  return { filename, count: entries.length - 1 };
}
