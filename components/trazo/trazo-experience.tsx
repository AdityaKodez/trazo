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

import { CANVAS_WORLD, clampCanvasStickerOffsetY, findCanvasPlacement } from "@/config/canvas";
import type { PaletteId } from "@/config/palette";
import { playLocateShakeSound, playStickerResetSound } from "@/lib/sound";
import { loadStickerById, useStickerDef } from "@/lib/sticker-loader";
import { addSavedStickers, BOOKMARKS_PATH, readSharedCollection, setBookmarkPalette } from "@/lib/use-saved-stickers";

export const LOCATE_SHAKE_DELAY_MS = 180;
const STICKER_OFFSETS_STORAGE_KEY = "trazo:sticker-offsets:v1";
const AGENT_SKILL_PATH = "/library/skill";
const LIBRARY_PATH = "/library";
const CATEGORY_PARAM = "category";
const DEFAULT_STICKER_ID = "snowman";

export interface StickerOffset {
  x: number;
  y: number;
  z: number;
}

type StickerOffsetMap = Record<string, StickerOffset>;

const clampWorld = (value: number, limit: number) => Math.min(Math.max(value, -limit), limit);

function readStoredStickerOffsets(): StickerOffsetMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STICKER_OFFSETS_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const result: StickerOffsetMap = {};
    for (const [id, entry] of Object.entries(parsed)) {
      if (!entry || typeof entry !== "object") continue;
      const placement = findCanvasPlacement(id);
      const c = entry as Partial<StickerOffset>;
      if (!placement || typeof c.x !== "number" || !Number.isFinite(c.x) || typeof c.y !== "number" || !Number.isFinite(c.y)) continue;
      const cx = clampWorld(placement.x + c.x, CANVAS_WORLD.halfWidth) - placement.x;
      const cy = clampCanvasStickerOffsetY(placement, c.y);
      if (Math.hypot(cx, cy) < 2) continue;
      result[id] = {
        x: Math.round(cx),
        y: Math.round(cy),
        z: typeof c.z === "number" && Number.isFinite(c.z) && c.z > 0 ? Math.round(c.z) : 1,
      };
    }
    return result;
  } catch {
    return {};
  }
}

const EMPTY_OFFSETS: StickerOffsetMap = {};
const offsetListeners = new Set<() => void>();
let cachedOffsets: StickerOffsetMap | null = null;
let nextStickerZ = 1;

function getStickerOffsetsSnapshot(): StickerOffsetMap {
  if (typeof window === "undefined") return EMPTY_OFFSETS;
  if (cachedOffsets === null) {
    const stored = readStoredStickerOffsets();
    let maxZ = 0;
    for (const entry of Object.values(stored)) if (entry.z > maxZ) maxZ = entry.z;
    nextStickerZ = maxZ + 1;
    cachedOffsets = Object.keys(stored).length === 0 ? EMPTY_OFFSETS : stored;
  }
  return cachedOffsets;
}

const getServerOffsetsSnapshot = (): StickerOffsetMap => EMPTY_OFFSETS;
const subscribeOffsets = (listener: () => void) => {
  offsetListeners.add(listener);
  return () => { offsetListeners.delete(listener); };
};

function commitStickerOffsets(next: StickerOffsetMap): void {
  const empty = Object.keys(next).length === 0;
  cachedOffsets = empty ? EMPTY_OFFSETS : next;
  if (typeof window !== "undefined") {
    try {
      if (empty) window.localStorage.removeItem(STICKER_OFFSETS_STORAGE_KEY);
      else window.localStorage.setItem(STICKER_OFFSETS_STORAGE_KEY, JSON.stringify(cachedOffsets));
    } catch {}
  }
  for (const listener of offsetListeners) listener();
}

export type OverlayView = "grid" | "detail" | "skill" | "bookmarks";
export type CategoryFilter = "all" | StickerCategory;

interface OverlayState {
  open: boolean;
  view: OverlayView;
  stickerId: string;
}

const getBookmarkDetailOrigin = () => window.history.state?.trazoFromBookmarks === true;

function getLibraryCategory(): CategoryFilter {
  const cat: unknown =
    window.location.pathname === LIBRARY_PATH
      ? new URLSearchParams(window.location.search).get(CATEGORY_PARAM)
      : window.history.state?.trazoLibraryCategory;
  return typeof cat === "string" && Object.hasOwn(STICKER_CATEGORY_COUNTS, cat)
    ? (cat as StickerCategory)
    : "all";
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
  if (segments[0] !== "library") return closed;
  if (segments.length === 1) return { open: true, view: "grid", stickerId: DEFAULT_STICKER_ID };
  if (segments.length === 2) {
    if (pathname === BOOKMARKS_PATH) return { open: true, view: "bookmarks", stickerId: DEFAULT_STICKER_ID };
    if (segments[1] === "skill") return { open: true, view: "skill", stickerId: DEFAULT_STICKER_ID };
    try {
      const sticker = findStickerMeta(decodeURIComponent(segments[1]));
      if (sticker) return { open: true, view: "detail", stickerId: sticker.id };
    } catch {
      return closed;
    }
  }
  return closed;
}

interface CameraGlideTarget { x: number; y: number; mobileY?: number; seq: number }
interface LocateTarget { id: string; seq: number }

interface TrazoActionsValue {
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

interface TrazoCanvasStateValue {
  paletteId: PaletteId;
  cameraTarget: CameraGlideTarget;
  locatedSticker: LocateTarget | null;
  stickerOffsets: StickerOffsetMap;
  movedStickerCount: number;
  isResettingStickers: boolean;
}

interface TrazoOverlayStateValue {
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

const TrazoActionsContext = createContext<TrazoActionsValue | null>(null);
const TrazoCanvasStateContext = createContext<TrazoCanvasStateValue | null>(null);
const TrazoOverlayStateContext = createContext<TrazoOverlayStateValue | null>(null);

export function TrazoProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [paletteId, setPaletteId] = useState<PaletteId>("mix");
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [overlay, setOverlay] = useState<OverlayState>(() => parseOverlayRoute(pathname));
  const overlayRef = useRef(overlay);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    const next = parseOverlayRoute(pathname);
    const merged: OverlayState = next.open ? next : { ...overlay, open: false };
    if (merged.open !== overlay.open || merged.view !== overlay.view || merged.stickerId !== overlay.stickerId) {
      setOverlay(merged);
    }
  }

  useEffect(() => {
    overlayRef.current = overlay;
  }, [overlay]);

  useEffect(() => {
    window.dispatchEvent(new Event("trazo:routechange"));
  }, [pathname]);
  const activeCategory = useSyncExternalStore<CategoryFilter>(subscribeToOverlayHistory, getLibraryCategory, () => "all");
  const detailFromBookmarks = useSyncExternalStore(subscribeToOverlayHistory, getBookmarkDetailOrigin, () => false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSize, setSelectedSize] = useState(48);
  const [selectedRotation, setSelectedRotation] = useState(0);
  const [locatedSticker, setLocatedSticker] = useState<LocateTarget | null>(null);
  const stickerOffsets = useSyncExternalStore(subscribeOffsets, getStickerOffsetsSnapshot, getServerOffsetsSnapshot);
  const [isResettingStickers, setIsResettingStickers] = useState(false);
  const resetTimerRef = useRef<number | null>(null);
  const seqRef = useRef(0);
  const [cameraTarget, setCameraTarget] = useState<CameraGlideTarget>({ x: 0, y: 0, seq: 0 });

  useEffect(() => () => {
    if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
  }, []);

  const selectedStickerMeta = useMemo(
    () => findStickerMeta(overlay.stickerId) ?? trazoCatalogMeta[0],
    [overlay.stickerId],
  );
  const selectedSticker = useStickerDef(overlay.open && overlay.view === "detail" ? selectedStickerMeta.id : null);

  const applyOverlay = useCallback((
    next: OverlayState,
    path: string,
    { replace = false, fromBookmarks = false }: { replace?: boolean; fromBookmarks?: boolean } = {},
  ) => {
    overlayRef.current = next;
    setOverlay(next);
    const currentPath = window.location.pathname + window.location.search + window.location.hash;
    const historyState = { trazoFromBookmarks: fromBookmarks, trazoLibraryCategory: getLibraryCategory() };
    if (replace) window.history.replaceState(historyState, "", path);
    else if (currentPath !== path) window.history.pushState(historyState, "", path);
    else return;
    window.dispatchEvent(new Event("trazo:routechange"));
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const next = parseOverlayRoute(window.location.pathname);
      const merged: OverlayState = next.open ? next : { ...overlayRef.current, open: false };
      overlayRef.current = merged;
      setOverlay(merged);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    const importCollection = () => {
      const p = window.location.pathname;
      if (p !== LIBRARY_PATH && p !== BOOKMARKS_PATH) return;
      const collection = readSharedCollection(window.location.hash);
      if (!collection?.ids.length) return;
      addSavedStickers(collection.ids);
      if (collection.paletteId) setBookmarkPalette(collection.paletteId);
      const url = new URL(BOOKMARKS_PATH + window.location.search, window.location.origin);
      url.searchParams.delete(CATEGORY_PARAM);
      applyOverlay({ ...overlayRef.current, open: true, view: "bookmarks" }, url.pathname + url.search, { replace: true });
    };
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
    if (category === "all") url.searchParams.delete(CATEGORY_PARAM);
    else url.searchParams.set(CATEGORY_PARAM, category);
    applyOverlay({ ...overlayRef.current, open: true, view: "grid" }, url.pathname + url.search + url.hash);
  }, [applyOverlay]);

  const openLibraryGrid = useCallback(() => setActiveCategory(getLibraryCategory()), [setActiveCategory]);
  const openBookmarks = useCallback(() => applyOverlay({ ...overlayRef.current, open: true, view: "bookmarks" }, BOOKMARKS_PATH), [applyOverlay]);
  const openAgentSkill = useCallback(() => applyOverlay({ ...overlayRef.current, open: true, view: "skill" }, AGENT_SKILL_PATH), [applyOverlay]);

  const setOverlayOpen = useCallback((open: boolean) => {
    if (open) { if (!overlayRef.current.open) openLibraryGrid(); }
    else closeOverlay();
  }, [closeOverlay, openLibraryGrid]);

  const openStickerDetail = useCallback((id: string) => {
    void loadStickerById(id);
    const cur = overlayRef.current;
    const fromBookmarks = cur.open && (cur.view === "bookmarks" || (cur.view === "detail" && getBookmarkDetailOrigin()));
    applyOverlay({ open: true, view: "detail", stickerId: id }, `/library/${encodeURIComponent(id)}`, { fromBookmarks });
  }, [applyOverlay]);

  const locateOnCanvas = useCallback((id: string) => {
    const placement = findCanvasPlacement(id);
    if (!placement) return;
    const offset = getStickerOffsetsSnapshot()[id];
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    closeOverlay();
    seqRef.current += 1;
    setLocatedSticker({ id, seq: seqRef.current });
    setCameraTarget({
      x: -(placement.x + (offset?.x ?? 0)),
      y: -(placement.y + (offset?.y ?? 0)),
      mobileY: placement.mobileY === undefined ? undefined : -(placement.mobileY + (offset?.y ?? 0)),
      seq: seqRef.current,
    });
    playLocateShakeSound(reduced ? 0 : LOCATE_SHAKE_DELAY_MS);
  }, [closeOverlay]);

  const centerCanvas = useCallback(() => {
    seqRef.current += 1;
    setCameraTarget({ x: 0, y: 0, seq: seqRef.current });
  }, []);

  const setStickerOffset = useCallback((id: string, x: number, y: number) => {
    const placement = findCanvasPlacement(id);
    if (!placement) return;
    const cx = Math.round(clampWorld(placement.x + x, CANVAS_WORLD.halfWidth) - placement.x);
    const cy = Math.round(clampCanvasStickerOffsetY(placement, y));
    const current = getStickerOffsetsSnapshot();
    if (Math.hypot(cx, cy) < 2) {
      if (!(id in current)) return;
      const next = { ...current };
      delete next[id];
      commitStickerOffsets(next);
      return;
    }
    commitStickerOffsets({ ...current, [id]: { x: cx, y: cy, z: nextStickerZ++ } });
  }, []);

  const resetStickerOffsets = useCallback(() => {
    if (Object.keys(getStickerOffsetsSnapshot()).length === 0) return;
    playStickerResetSound();
    setIsResettingStickers(true);
    commitStickerOffsets({});
    if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => {
      setIsResettingStickers(false);
      resetTimerRef.current = null;
    }, 520);
  }, []);

  const movedStickerCount = useMemo(() => Object.keys(stickerOffsets).length, [stickerOffsets]);

  const actionsValue = useMemo<TrazoActionsValue>(() => ({
    setPaletteId, setOverlayOpen, setActiveCategory, setSearchQuery, setSelectedSize,
    setSelectedRotation, openLibraryGrid, openBookmarks, openStickerDetail, openAgentSkill,
    backToGrid: openLibraryGrid, locateOnCanvas, centerCanvas, setStickerOffset, resetStickerOffsets,
  }), [setOverlayOpen, setActiveCategory, openLibraryGrid, openBookmarks, openStickerDetail, openAgentSkill, locateOnCanvas, centerCanvas, setStickerOffset, resetStickerOffsets]);

  const canvasStateValue = useMemo<TrazoCanvasStateValue>(() => ({
    paletteId, cameraTarget, locatedSticker, stickerOffsets, movedStickerCount, isResettingStickers,
  }), [paletteId, cameraTarget, locatedSticker, stickerOffsets, movedStickerCount, isResettingStickers]);

  const overlayStateValue = useMemo<TrazoOverlayStateValue>(() => ({
    overlayOpen: overlay.open, overlayView: overlay.view, detailFromBookmarks,
    selectedStickerMeta, selectedSticker, activeCategory, searchQuery, selectedSize, selectedRotation,
  }), [overlay.open, overlay.view, detailFromBookmarks, selectedStickerMeta, selectedSticker, activeCategory, searchQuery, selectedSize, selectedRotation]);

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
  if (!ctx) throw new Error("useTrazoActions must be used inside TrazoProvider");
  return ctx;
}

export function useTrazoCanvasState(): TrazoCanvasStateValue {
  const ctx = useContext(TrazoCanvasStateContext);
  if (!ctx) throw new Error("useTrazoCanvasState must be used inside TrazoProvider");
  return ctx;
}

export function useTrazoOverlayState(): TrazoOverlayStateValue {
  const ctx = useContext(TrazoOverlayStateContext);
  if (!ctx) throw new Error("useTrazoOverlayState must be used inside TrazoProvider");
  return ctx;
}
