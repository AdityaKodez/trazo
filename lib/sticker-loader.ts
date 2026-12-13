import { useEffect, useSyncExternalStore } from "react";
import type { StickerCategory, StickerDef } from "trazo/core";
import { findStickerMeta } from "trazo/meta";

const categoryLoaders: Record<StickerCategory, () => Promise<readonly StickerDef[]>> = {
  winter: () => import("trazo/catalog/winter").then((m) => m.winterStickers),
  "retro-tech": () => import("trazo/catalog/retro-tech").then((m) => m.retroTechStickers),
  sports: () => import("trazo/catalog/sports").then((m) => m.sportsStickers),
  music: () => import("trazo/catalog/music").then((m) => m.musicStickers),
  games: () => import("trazo/catalog/games").then((m) => m.gamesStickers),
  ocean: () => import("trazo/catalog/ocean").then((m) => m.oceanStickers),
  arrows: () => import("trazo/catalog/arrows").then((m) => m.arrowsStickers),
  nature: () => import("trazo/catalog/nature").then((m) => m.natureStickers),
  hearts: () => import("trazo/catalog/hearts").then((m) => m.heartsStickers),
  symbols: () => import("trazo/catalog/symbols").then((m) => m.symbolsStickers),
  cats: () => import("trazo/catalog/cats").then((m) => m.catsStickers),
  characters: () => import("trazo/catalog/characters").then((m) => m.charactersStickers),
  school: () => import("trazo/catalog/school").then((m) => m.schoolStickers),
  food: () => import("trazo/catalog/food").then((m) => m.foodStickers),
};

const loadedById = new Map<string, StickerDef>();
const loadedCategories = new Set<StickerCategory>();
const inflightCategories = new Map<StickerCategory, Promise<readonly StickerDef[]>>();
const listeners = new Set<() => void>();

let storeVersion = 0;
let notifyScheduled = false;

function emitChange() {
  if (notifyScheduled) return;
  notifyScheduled = true;
  queueMicrotask(() => {
    notifyScheduled = false;
    storeVersion += 1;
    for (const listener of listeners) listener();
  });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getSnapshot = () => storeVersion;
const getServerSnapshot = () => 0;

export function getLoadedSticker(id: string): StickerDef | undefined {
  return loadedById.get(id);
}

export function isCategoryLoaded(category: StickerCategory): boolean {
  return loadedCategories.has(category);
}

function loadCategory(category: StickerCategory): Promise<readonly StickerDef[]> {
  if (loadedCategories.has(category)) return categoryLoaders[category]();
  const existing = inflightCategories.get(category);
  if (existing) return existing;

  const promise = categoryLoaders[category]()
    .then((stickers) => {
      for (const item of stickers) loadedById.set(item.id, item);
      loadedCategories.add(category);
      inflightCategories.delete(category);
      emitChange();
      return stickers;
    })
    .catch((error) => {
      inflightCategories.delete(category);
      throw error;
    });

  inflightCategories.set(category, promise);
  return promise;
}

export function loadCategories(categories: Iterable<StickerCategory>): Promise<void> {
  const pending: Promise<readonly StickerDef[]>[] = [];
  for (const category of categories) {
    if (!loadedCategories.has(category)) pending.push(loadCategory(category));
  }
  return pending.length ? Promise.all(pending).then(() => undefined) : Promise.resolve();
}

export function loadStickerById(id: string): Promise<StickerDef | undefined> {
  const existing = loadedById.get(id);
  if (existing) return Promise.resolve(existing);
  const meta = findStickerMeta(id);
  if (!meta) return Promise.resolve(undefined);
  return loadCategory(meta.category).then(() => loadedById.get(id));
}

export function useStickerLoaderVersion(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useStickerDef(id: string | null | undefined): StickerDef | undefined {
  const def = useSyncExternalStore(
    subscribe,
    () => (id ? loadedById.get(id) : undefined),
    () => undefined,
  );

  useEffect(() => {
    if (!id || loadedById.has(id)) return;
    void loadStickerById(id);
  }, [id]);

  return def;
}
