import type { CSSProperties } from "react";

const desktopLayout = { x: 1, y: 1, sticker: 1 };
const tabletLayout = { x: 0.82, y: 0.86, sticker: 0.9 };
export const mobileCanvasLayout = { x: 0.62, y: 0.68, sticker: 0.76 };

export function getCanvasViewportLayout(width: number) {
  if (width < 640) return mobileCanvasLayout;
  if (width < 768) return tabletLayout;
  return desktopLayout;
}

export function canvasPositionStyle(x: number, y: number, mobileY?: number) {
  const position = (px: number, py: number) =>
    `${Math.round(px)}px, ${Math.round(py)}px`;

  return {
    "--canvas-position-desktop": position(x, y),
    "--canvas-position-tablet": position(x * tabletLayout.x, y * tabletLayout.y),
    "--canvas-position-mobile": position(
      x * mobileCanvasLayout.x,
      mobileY ?? y * mobileCanvasLayout.y,
    ),
  } as CSSProperties;
}

export function canvasStickerSizeStyle(size: number) {
  return {
    "--canvas-size-desktop": `${size}px`,
    "--canvas-size-tablet": `${Math.round(size * tabletLayout.sticker)}px`,
    "--canvas-size-mobile": `${Math.round(size * mobileCanvasLayout.sticker)}px`,
  } as CSSProperties;
}
