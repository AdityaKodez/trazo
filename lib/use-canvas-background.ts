"use client";

import { useSyncExternalStore } from "react";

import {
  BACKGROUND_STORAGE_KEY,
  backgroundOptions,
  isBackgroundId,
  type BackgroundId,
} from "@/config/background";

const listeners = new Set<() => void>();
let cache: BackgroundId | null = null;

function readBackground(): BackgroundId {
  if (typeof window === "undefined") return "default";
  try {
    const stored = window.localStorage.getItem(BACKGROUND_STORAGE_KEY);
    return isBackgroundId(stored) ? stored : "default";
  } catch {
    return "default";
  }
}

function getSnapshot(): BackgroundId {
  if (cache === null) cache = readBackground();
  return cache;
}

function getServerSnapshot(): BackgroundId {
  return "default";
}

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== BACKGROUND_STORAGE_KEY) return;
    cache = null;
    listeners.forEach((listener) => listener());
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

function applyBackgroundAttr(id: BackgroundId) {
  if (typeof document === "undefined") return;
  const option = backgroundOptions.find((item) => item.id === id) ?? backgroundOptions[0];
  if (id === "default") {
    delete document.documentElement.dataset.canvasBg;
    delete document.documentElement.dataset.canvasDark;
  } else {
    document.documentElement.dataset.canvasBg = id;
    if (option.dark) {
      document.documentElement.dataset.canvasDark = "true";
    } else {
      delete document.documentElement.dataset.canvasDark;
    }
  }
}

export function setCanvasBackground(id: BackgroundId) {
  cache = id;
  applyBackgroundAttr(id);
  try {
    window.localStorage.setItem(BACKGROUND_STORAGE_KEY, id);
  } catch {
  }
  listeners.forEach((listener) => listener());
}

export function syncCanvasBackground() {
  applyBackgroundAttr(getSnapshot());
}

export function useCanvasBackground(): BackgroundId {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
