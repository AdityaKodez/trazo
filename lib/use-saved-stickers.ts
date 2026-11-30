"use client";

import { useSyncExternalStore } from "react";
import { findStickerMeta } from "trazo/meta";
import { paletteOptions, type PaletteId } from "@/config/palette";

const STORAGE_KEY = "trazo:saved-stickers:v1";
export const BOOKMARKS_PATH = "/library/bookmarks";
const EMPTY_IDS: readonly string[] = [];
const EMPTY_SNAPSHOT = { ids: EMPTY_IDS, storageUnavailable: false };
type SavedSnapshot = typeof EMPTY_SNAPSHOT;

let cache: SavedSnapshot | null = null;
const listeners = new Set<() => void>();

function validIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string =>
    typeof id === "string" && findStickerMeta(id) !== undefined,
  ))];
}

function readSaved(): SavedSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return { ids: raw ? validIds(JSON.parse(raw)) : EMPTY_IDS, storageUnavailable: false };
  } catch {
    return { ids: cache?.ids ?? EMPTY_IDS, storageUnavailable: true };
  }
}

function getSnapshot(): SavedSnapshot {
  if (typeof window === "undefined") return EMPTY_SNAPSHOT;
  if (cache === null) cache = readSaved();
  return cache;
}

function emit() {
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== STORAGE_KEY) return;
  cache = readSaved();
  emit();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  // Catch writes made in another tab while the library was closed.
  if (!cache?.storageUnavailable) cache = readSaved();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function writeSaved(ids: readonly string[]) {
  let storageUnavailable = false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    storageUnavailable = true;
  }
  cache = { ids, storageUnavailable };
  emit();
}

export function toggleSavedSticker(id: string) {
  if (!findStickerMeta(id)) return;
  const { ids } = getSnapshot();
  writeSaved(ids.includes(id) ? ids.filter((saved) => saved !== id) : [...ids, id]);
}

export function addSavedStickers(ids: readonly string[]) {
  writeSaved([...new Set([...getSnapshot().ids, ...validIds(ids)])]);
}

export function createCollectionUrl(ids: readonly string[], paletteId: PaletteId): string {
  const url = new URL(BOOKMARKS_PATH, window.location.origin);
  url.hash = `collection=${validIds(ids).join(",")}&palette=${paletteId}`;
  return url.href;
}

export function readSharedCollection(hash: string) {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const collection = params.get("collection");
  if (collection === null) return null;
  const paletteId = paletteOptions.find((option) => option.id === params.get("palette"))?.id;
  return { ids: validIds(collection.split(",")), paletteId };
}

/** Local bookmarks shared by the library and other browser tabs. */
export function useSavedStickers(): SavedSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_SNAPSHOT);
}
