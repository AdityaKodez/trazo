"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { StickerCategory, StickerDef, StickerMeta } from "trazo/core";
import { findStickerMeta, STICKER_CATEGORY_COUNTS, trazoCatalogMeta } from "trazo/meta";
import {
  CANVAS_WORLD,
  clampCanvasStickerOffsetY,
  findCanvasPlacement,
} from "@/config/canvas";
import { type PaletteId } from "@/config/palette";
import { playLocateShakeSound, playStickerResetSound } from "@/lib/sound";
import { addSavedStickers, BOOKMARKS_PATH, readSharedCollection, setBookmarkPalette } from "@/lib/use-saved-stickers";
import {
  loadStickerById,
  useStickerDef,
} from "@/lib/sticker-loader";

export const LOCATE_SHAKE_DELAY_MS = 180;
const STICKER_OFFSETS_STORAGE_KEY = "trazo:sticker-offsets:v1";

export interface StickerOffset {
  x: number;
  y: number;
  z: number;
}

export type StickerOffsetMap = Record<string, StickerOffset>;

function clampWorldCoord(value: number, limit: number): number {
  return Math.min(Math.max(value, -limit), limit);
}

function readStoredStickerOffsets(): StickerOffsetMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STICKER_OFFSETS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const result: StickerOffsetMap = {};
    for (const [id, entry] of Object.entries(parsed)) {
      if (!entry || typeof entry !== "object") continue;
      const placement = findCanvasPlacement(id);
      if (!placement) continue;
      const candidate = entry as Partial<StickerOffset>;
      if (
        typeof candidate.x !== "number" ||
        !Number.isFinite(candidate.x) ||
        typeof candidate.y !== "number" ||
        !Number.isFinite(candidate.y)
      ) {
        continue;
      }
      const clampedX =
        clampWorldCoord(placement.x + candidate.x, CANVAS_WORLD.halfWidth) -
        placement.x;
      const clampedY = clampCanvasStickerOffsetY(placement, candidate.y);
      if (Math.hypot(clampedX, clampedY) < 2) continue;
      const z =
        typeof candidate.z === "number" && Number.isFinite(candidate.z) && candidate.z > 0
          ? Math.round(candidate.z)
          : 1;
      result[id] = {
        x: Math.round(clampedX),
        y: Math.round(clampedY),
        z,
      };
    }
    return result;
  } catch {
    return {};
  }
}

function writeStoredStickerOffsets(offsets: StickerOffsetMap): void {
  if (typeof window === "undefined") return;
  try {
    if (Object.keys(offsets).length === 0) {
      window.localStorage.removeItem(STICKER_OFFSETS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        STICKER_OFFSETS_STORAGE_KEY,
        JSON.stringify(offsets),
      );
    }
  } catch {
    // Ignore quota/private-mode storage errors
  }
}

const EMPTY_STICKER_OFFSETS: StickerOffsetMap = {};
const stickerOffsetListeners = new Set<() => void>();
let cachedStickerOffsets: StickerOffsetMap | null = null;
let nextStickerZ = 1;

function getStickerOffsetsSnapshot(): StickerOffsetMap {
  if (typeof window === "undefined") return EMPTY_STICKER_OFFSETS;
  if (cachedStickerOffsets === null) {
    const stored = readStoredStickerOffsets();
    let maxZ = 0;
    for (const entry of Object.values(stored)) {
      if (entry.z > maxZ) maxZ = entry.z;
    }
    nextStickerZ = maxZ + 1;
    cachedStickerOffsets =
      Object.keys(stored).length === 0 ? EMPTY_STICKER_OFFSETS : stored;
  }
  return cachedStickerOffsets;
}

function getServerStickerOffsetsSnapshot(): StickerOffsetMap {
  return EMPTY_STICKER_OFFSETS;
}

function subscribeStickerOffsets(listener: () => void): () => void {
  stickerOffsetListeners.add(listener);
  return () => {
    stickerOffsetListeners.delete(listener);
  };
}

function commitStickerOffsets(next: StickerOffsetMap): void {
  cachedStickerOffsets =
    Object.keys(next).length === 0 ? EMPTY_STICKER_OFFSETS : next;
  writeStoredStickerOffsets(cachedStickerOffsets);
  for (const listener of stickerOffsetListeners) {
    listener();
  }
}

export type OverlayView = "grid" | "detail" | "skill" | "bookmarks";
export type CategoryFilter = "all" | StickerCategory;

export const AGENT_SKILL_PATH = "/library/skill";
const LIBRARY_PATH = "/library";
const CATEGORY_PARAM = "category";

interface OverlayState {
  open: boolean;
  view: OverlayView;
  stickerId: string;
}

const DEFAULT_STICKER_ID = "seahorse";

function getBookmarkDetailOrigin() {
  return window.history.state?.trazoFromBookmarks === true;
}

function getLibraryCategory(): CategoryFilter {
  const category: unknown = window.location.pathname === LIBRARY_PATH
    ? new URLSearchParams(window.location.search).get(CATEGORY_PARAM)
    : window.history.state?.trazoLibraryCategory;
  if (typeof category === "string" && Object.hasOwn(STICKER_CATEGORY_COUNTS, category)) {
    return category as StickerCategory;
  }
  return "all";
}

function subscribeToOverlayHistory(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener("trazo:routechange", listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener("trazo:routechange", listener);
  };
}

function parseOverlayRoute(pathname: string): OverlayState {
  const closed: OverlayState = { open: false, view: "grid", stickerId: DEFAULT_STICKER_ID };
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] !== "library") {
    return closed;
  }

  if (segments.length === 1) {
    return { open: true, view: "grid", stickerId: DEFAULT_STICKER_ID };
  }

  if (segments.length === 2) {
    if (pathname === BOOKMARKS_PATH) {
      return { open: true, view: "bookmarks", stickerId: DEFAULT_STICKER_ID };
    }
    if (segments[1] === "skill") {
      return { open: true, view: "skill", stickerId: DEFAULT_STICKER_ID };
    }

    let rawId = segments[1];
    try {
      rawId = decodeURIComponent(rawId);
    } catch {
      return closed;
    }

    const sticker = findStickerMeta(rawId);
    if (sticker) {
      return { open: true, view: "detail", stickerId: sticker.id };
    }
  }

  return closed;
}

export interface CameraGlideTarget {
  x: number;
  y: number;
  mobileY?: number;
  seq: number;
}

export interface LocateTarget {
  id: string;
  seq: number;
}

export interface TrazoActionsValue {
  setPaletteId: (id: PaletteId) => void;
  setOverlayOpen: (open: boolean) => void;
  setActiveCategory: (category: CategoryFilter) => void;
  setSearchQuery: (query: string) => void;
  setSelectedSize: (size: number) => void;
  setSelectedRotation: (rotation: number) => void;
  openLibraryGrid: () => void;
  openBookmarks: () => void;
  openStickerDetail: (id: string) => void;
  openAgentSkill: () => void;
  backToGrid: () => void;
  locateOnCanvas: (id: string) => void;
  centerCanvas: () => void;
  setStickerOffset: (id: string, x: number, y: number) => void;
  resetStickerOffsets: () => void;
}

export interface TrazoCanvasStateValue {
  paletteId: PaletteId;
  cameraTarget: CameraGlideTarget;
  locatedSticker: LocateTarget | null;
  stickerOffsets: StickerOffsetMap;
  movedStickerCount: number;
  isResettingStickers: boolean;
}

export interface TrazoOverlayStateValue {
  overlayOpen: boolean;
  overlayView: OverlayView;
  detailFromBookmarks: boolean;
  selectedStickerMeta: StickerMeta;
  selectedSticker: StickerDef | undefined;
  activeCategory: CategoryFilter;
  searchQuery: string;
  selectedSize: number;
  selectedRotation: number;
}

export type TrazoContextValue = TrazoActionsValue &
  TrazoCanvasStateValue &
  TrazoOverlayStateValue;

const TrazoActionsContext = createContext<TrazoActionsValue | null>(null);
const TrazoCanvasStateContext = createContext<TrazoCanvasStateValue | null>(null);
const TrazoOverlayStateContext = createContext<TrazoOverlayStateValue | null>(null);

export function TrazoProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const [paletteId, setPaletteId] = useState<PaletteId>("mix");
  const [overlay, setOverlay] = useState<OverlayState>(() => parseOverlayRoute(pathname));
  const overlayRef = useRef(overlay);
  const activeCategory = useSyncExternalStore<CategoryFilter>(
    subscribeToOverlayHistory,
    getLibraryCategory,
    () => "all",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSize, setSelectedSize] = useState<number>(48);
  const [selectedRotation, setSelectedRotation] = useState<number>(0);
  const [locatedSticker, setLocatedSticker] = useState<LocateTarget | null>(null);
  const stickerOffsets = useSyncExternalStore(
    subscribeStickerOffsets,
    getStickerOffsetsSnapshot,
    getServerStickerOffsetsSnapshot,
  );
  const [isResettingStickers, setIsResettingStickers] = useState(false);
  const resetTimerRef = useRef<number | null>(null);
  const seqRef = useRef(0);
  const [cameraTarget, setCameraTarget] = useState<CameraGlideTarget>({
    x: 0,
    y: 0,
    seq: 0,
  });

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const overlayOpen = overlay.open;
  const overlayView = overlay.view;
  const detailFromBookmarks = useSyncExternalStore(subscribeToOverlayHistory, getBookmarkDetailOrigin, () => false);

  const selectedStickerMeta = useMemo(
    () => findStickerMeta(overlay.stickerId) ?? trazoCatalogMeta[0],
    [overlay.stickerId],
  );
  const selectedSticker = useStickerDef(selectedStickerMeta.id);

  const applyOverlay = useCallback((
    next: OverlayState,
    path: string,
    { replace = false, fromBookmarks = false }: { replace?: boolean; fromBookmarks?: boolean } = {},
  ) => {
    overlayRef.current = next;
    setOverlay(next);
    const currentPath = window.location.pathname + window.location.search + window.location.hash;
    // Remember the tab while visiting a sticker or another overlay view.
    const historyState = { trazoFromBookmarks: fromBookmarks, trazoLibraryCategory: getLibraryCategory() };
    if (replace) {
      window.history.replaceState(historyState, "", path);
    } else if (currentPath !== path) {
      window.history.pushState(historyState, "", path);
    } else return;
    window.dispatchEvent(new Event("trazo:routechange"));
  }, []);

  useEffect(() => {
    function handlePopState() {
      const next = parseOverlayRoute(window.location.pathname);
      const current = overlayRef.current;
      const merged: OverlayState = next.open ? next : { ...current, open: false };
      overlayRef.current = merged;
      setOverlay(merged);
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    function importCollection() {
      const pathname = window.location.pathname;
      if (pathname !== LIBRARY_PATH && pathname !== BOOKMARKS_PATH) return;
      const collection = readSharedCollection(window.location.hash);
      if (!collection || collection.ids.length === 0) return;
      addSavedStickers(collection.ids);
      if (collection.paletteId) setBookmarkPalette(collection.paletteId);
      // Consume the import so refresh/back cannot restore a bookmark the user removes.
      const url = new URL(BOOKMARKS_PATH + window.location.search, window.location.origin);
      url.searchParams.delete(CATEGORY_PARAM);
      applyOverlay({ ...overlayRef.current, open: true, view: "bookmarks" }, url.pathname + url.search, { replace: true });
    }
    importCollection();
    window.addEventListener("hashchange", importCollection);
    window.addEventListener("popstate", importCollection);
    return () => {
      window.removeEventListener("hashchange", importCollection);
      window.removeEventListener("popstate", importCollection);
    };
  }, [applyOverlay]);

  const closeOverlay = useCallback(() => {
    applyOverlay({ ...overlayRef.current, open: false }, "/");
  }, [applyOverlay]);

  const setActiveCategory = useCallback((category: CategoryFilter) => {
    const currentUrl = new URL(window.location.href);
    const url = currentUrl.pathname === LIBRARY_PATH ? currentUrl : new URL(LIBRARY_PATH, currentUrl);
    if (category === "all") {
      url.searchParams.delete(CATEGORY_PARAM);
    } else {
      url.searchParams.set(CATEGORY_PARAM, category);
    }
    applyOverlay({ ...overlayRef.current, open: true, view: "grid" }, url.pathname + url.search + url.hash);
  }, [applyOverlay]);

  const openLibraryGrid = useCallback(() => {
    setActiveCategory(getLibraryCategory());
  }, [setActiveCategory]);

  const openBookmarks = useCallback(() => {
    applyOverlay({ ...overlayRef.current, open: true, view: "bookmarks" }, BOOKMARKS_PATH);
  }, [applyOverlay]);

  const setOverlayOpen = useCallback(
    (open: boolean) => {
      if (open) {
        if (!overlayRef.current.open) openLibraryGrid();
      } else {
        closeOverlay();
      }
    },
    [closeOverlay, openLibraryGrid],
  );

  const openStickerDetail = useCallback(
    (id: string) => {
      void loadStickerById(id);
      const current = overlayRef.current;
      const fromBookmarks = current.open && (
        current.view === "bookmarks" || (current.view === "detail" && getBookmarkDetailOrigin())
      );
      applyOverlay(
        { open: true, view: "detail", stickerId: id },
        `/library/${encodeURIComponent(id)}`,
        { fromBookmarks },
      );
    },
    [applyOverlay],
  );

  const backToGrid = openLibraryGrid;

  const openAgentSkill = useCallback(() => {
    applyOverlay({ ...overlayRef.current, open: true, view: "skill" }, AGENT_SKILL_PATH);
  }, [applyOverlay]);

  const locateOnCanvas = useCallback(
    (id: string) => {
      const placement = findCanvasPlacement(id);
      if (!placement) return;

      void loadStickerById(id);
      const offset = getStickerOffsetsSnapshot()[id];
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      closeOverlay();
      seqRef.current += 1;
      setLocatedSticker({ id, seq: seqRef.current });
      setCameraTarget({
        x: -(placement.x + (offset?.x ?? 0)),
        y: -(placement.y + (offset?.y ?? 0)),
        mobileY:
          placement.mobileY === undefined
            ? undefined
            : -(placement.mobileY + (offset?.y ?? 0)),
        seq: seqRef.current,
      });
      playLocateShakeSound(prefersReducedMotion ? 0 : LOCATE_SHAKE_DELAY_MS);
    },
    [closeOverlay],
  );

  const centerCanvas = useCallback(() => {
    closeOverlay();
    setLocatedSticker(null);
    seqRef.current += 1;
    setCameraTarget({
      x: 0,
      y: 0,
      seq: seqRef.current,
    });
  }, [closeOverlay]);

  const setStickerOffset = useCallback((id: string, x: number, y: number) => {
    const placement = findCanvasPlacement(id);
    if (!placement) return;
    const clampedX = Math.round(
      clampWorldCoord(placement.x + x, CANVAS_WORLD.halfWidth) - placement.x,
    );
    const clampedY = Math.round(clampCanvasStickerOffsetY(placement, y));

    const prev = getStickerOffsetsSnapshot();
    if (Math.hypot(clampedX, clampedY) < 2) {
      if (!(id in prev)) return;
      const next = { ...prev };
      delete next[id];
      commitStickerOffsets(next);
      return;
    }

    const z = nextStickerZ++;
    commitStickerOffsets({
      ...prev,
      [id]: { x: clampedX, y: clampedY, z },
    });
  }, []);

  const resetStickerOffsets = useCallback(() => {
    const prev = getStickerOffsetsSnapshot();
    if (Object.keys(prev).length === 0) return;
    nextStickerZ = 1;
    setIsResettingStickers(true);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      resetTimerRef.current = null;
      setIsResettingStickers(false);
    }, 520);
    commitStickerOffsets(EMPTY_STICKER_OFFSETS);
    playStickerResetSound();
  }, []);

  const movedStickerCount = useMemo(
    () => Object.keys(stickerOffsets).length,
    [stickerOffsets],
  );

  const actionsValue = useMemo<TrazoActionsValue>(
    () => ({
      setPaletteId,
      setOverlayOpen,
      setActiveCategory,
      setSearchQuery,
      setSelectedSize,
      setSelectedRotation,
      openLibraryGrid,
      openBookmarks,
      openStickerDetail,
      openAgentSkill,
      backToGrid,
      locateOnCanvas,
      centerCanvas,
      setStickerOffset,
      resetStickerOffsets,
    }),
    [
      setOverlayOpen,
      setActiveCategory,
      openLibraryGrid,
      openBookmarks,
      openStickerDetail,
      openAgentSkill,
      backToGrid,
      locateOnCanvas,
      centerCanvas,
      setStickerOffset,
      resetStickerOffsets,
    ],
  );

  const canvasStateValue = useMemo<TrazoCanvasStateValue>(
    () => ({
      paletteId,
      cameraTarget,
      locatedSticker,
      stickerOffsets,
      movedStickerCount,
      isResettingStickers,
    }),
    [
      paletteId,
      cameraTarget,
      locatedSticker,
      stickerOffsets,
      movedStickerCount,
      isResettingStickers,
    ],
  );

  const overlayStateValue = useMemo<TrazoOverlayStateValue>(
    () => ({
      overlayOpen,
      overlayView,
      detailFromBookmarks,
      selectedStickerMeta,
      selectedSticker,
      activeCategory,
      searchQuery,
      selectedSize,
      selectedRotation,
    }),
    [
      overlayOpen,
      overlayView,
      detailFromBookmarks,
      selectedStickerMeta,
      selectedSticker,
      activeCategory,
      searchQuery,
      selectedSize,
      selectedRotation,
    ],
  );

  return (
    <TrazoActionsContext.Provider value={actionsValue}>
      <TrazoCanvasStateContext.Provider value={canvasStateValue}>
        <TrazoOverlayStateContext.Provider value={overlayStateValue}>
          {children}
        </TrazoOverlayStateContext.Provider>
      </TrazoCanvasStateContext.Provider>
    </TrazoActionsContext.Provider>
  );
}

export function useTrazoActions(): TrazoActionsValue {
  const ctx = useContext(TrazoActionsContext);
  if (!ctx) {
    throw new Error("useTrazoActions must be used inside TrazoProvider");
  }
  return ctx;
}

export function useTrazoCanvasState(): TrazoCanvasStateValue {
  const ctx = useContext(TrazoCanvasStateContext);
  if (!ctx) {
    throw new Error("useTrazoCanvasState must be used inside TrazoProvider");
  }
  return ctx;
}

export function useTrazoOverlayState(): TrazoOverlayStateValue {
  const ctx = useContext(TrazoOverlayStateContext);
  if (!ctx) {
    throw new Error("useTrazoOverlayState must be used inside TrazoProvider");
  }
  return ctx;
}

export function useTrazo(): TrazoContextValue {
  const actions = useTrazoActions();
  const canvasState = useTrazoCanvasState();
  const overlayState = useTrazoOverlayState();
  return useMemo(
    () => ({
      ...actions,
      ...canvasState,
      ...overlayState,
    }),
    [actions, canvasState, overlayState],
  );
}
