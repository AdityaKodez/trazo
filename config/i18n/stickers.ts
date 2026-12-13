import type { StickerMeta } from "trazo/core";

import type { Locale } from "@/lib/use-locale";

const loadedStickerNames = new Map<Locale, Readonly<Record<string, string>>>([["en", {}]]);
const pendingLoads = new Map<Locale, Promise<Readonly<Record<string, string>>>>();

export function hasLoadedStickerLocale(locale: Locale): boolean {
  return loadedStickerNames.has(locale);
}

export function loadStickerLocale(locale: Locale): Promise<Readonly<Record<string, string>>> {
  const cached = loadedStickerNames.get(locale);
  if (cached) return Promise.resolve(cached);
  const pending = pendingLoads.get(locale);
  if (pending) return pending;

  const promise = (
    locale === "zh-CN"
      ? import("./stickers/zh-CN").then((m) => m.default)
      : import("./stickers/ja").then((m) => m.default)
  )
    .then((names) => {
      loadedStickerNames.set(locale, names);
      pendingLoads.delete(locale);
      return names;
    })
    .catch((err) => {
      pendingLoads.delete(locale);
      throw err;
    });

  pendingLoads.set(locale, promise);
  return promise;
}

export function getLocalizedStickerName(
  item: Pick<StickerMeta, "id" | "name">,
  locale: Locale,
): string {
  return locale === "en" ? item.name : (loadedStickerNames.get(locale)?.[item.id] ?? item.name);
}
