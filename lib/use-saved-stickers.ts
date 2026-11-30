"use client";

import { useSyncExternalStore } from "react";
import { findStickerMeta } from "trazo/meta";
import { paletteOptions, type PaletteId } from "@/config/palette";

const STORAGE_KEY = "trazo:saved-stickers:v1";
const PALETTE_STORAGE_KEY = "trazo:bookmark-palette";
export const BOOKMARKS_PATH = "/library/bookmarks";
type SavedSnapshot = { ids: readonly string[]; paletteId: PaletteId; storageUnavailable: boolean };
const EMPTY_SNAPSHOT: SavedSnapshot = { ids: [], paletteId: "mix", storageUnavailable: false };

let cache: SavedSnapshot | null = null;
const listeners = new Set<() => void>();

function validIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string =>
    typeof id === "string" && findStickerMeta(id) !== undefined,
  ))];
}

function readPaletteId(value: string | null) {
  return paletteOptions.find((option) => option.id === value)?.id;
}

function readSaved(): SavedSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return {
      ids: raw ? validIds(JSON.parse(raw)) : EMPTY_SNAPSHOT.ids,
      paletteId: readPaletteId(window.localStorage.getItem(PALETTE_STORAGE_KEY)) ?? EMPTY_SNAPSHOT.paletteId,
      storageUnavailable: false,
    };
  } catch {
    return { ...(cache ?? EMPTY_SNAPSHOT), storageUnavailable: true };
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
  if (event.key !== null && event.key !== STORAGE_KEY && event.key !== PALETTE_STORAGE_KEY) return;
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

function writeSavedPreference(key: string, value: string, next: SavedSnapshot) {
  let storageUnavailable = false;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    storageUnavailable = true;
  }
  cache = { ...next, storageUnavailable };
  emit();
}

function writeSaved(ids: readonly string[]) {
  writeSavedPreference(STORAGE_KEY, JSON.stringify(ids), { ...getSnapshot(), ids });
}

export function setBookmarkPalette(paletteId: PaletteId) {
  writeSavedPreference(PALETTE_STORAGE_KEY, paletteId, { ...getSnapshot(), paletteId });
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
  const paletteId = readPaletteId(params.get("palette"));
  return { ids: validIds(collection.split(",")), paletteId };
}

/** Local bookmarks shared by the library and other browser tabs. */
export function useSavedStickers(): SavedSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_SNAPSHOT);
}
