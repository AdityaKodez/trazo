"use client";

import { animate, m, useMotionValue, useReducedMotion, useSpring, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import {
  memo, useCallback, useEffect, useMemo, useRef, useState,
  type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent, type RefObject, type WheelEvent,
} from "react";
import type { StickerCategory } from "trazo/core";

import { CanvasSticker } from "@/components/trazo/canvas-sticker";
import { CanvasTestimonialScribble } from "@/components/trazo/canvas-testimonials";
import { HomeView } from "@/components/trazo/home-view";
import { LOCATE_SHAKE_DELAY_MS, useTrazoActions, useTrazoCanvasState, type StickerOffset } from "@/components/trazo/trazo-experience";
import { CANVAS_SHOWCASE_CATEGORY, CANVAS_WORLD, canvasPlacements, canvasZones, clampCanvasStickerOffsetY, type ResolvedCanvasStickerPlacement } from "@/config/canvas";
import { canvasPositionStyle, getCanvasViewportLayout } from "@/config/canvas-viewport";
import { getMessages } from "@/config/i18n/messages";
import { getLocalizedStickerName } from "@/config/i18n/stickers";
import { resolveStickerColor } from "@/config/palette";
import {
  canvasTestimonials,
  type CanvasTestimonial,
} from "@/config/testimonials";
import {
  playStickerPeelSound,
  playStickerPlaceSound,
  unlockAudioContext,
} from "@/lib/sound";
import {
  getLoadedSticker,
  loadCategories,
  useStickerLoaderVersion,
} from "@/lib/sticker-loader";
import { findBackgroundOption } from "@/config/background";
import { syncCanvasBackground, useCanvasBackground } from "@/lib/use-canvas-background";
import { useLocale } from "@/lib/use-locale";
import { cn } from "@/lib/utils";

const DRAG_THRESHOLD_PX = 5;
const TOUCH_HOLD_MS = 220;
const TOUCH_PAN_CANCEL_PX = 8;
const KEYBOARD_PAN_STEP_PX = 120;
const CULL_BUCKET_PX = 120;
const IDLE_PREFETCH_TIMEOUT_MS = 2000;
const DEFAULT_CANVAS_MESSAGES = getMessages("en").canvas;
const FALLBACK_VIEWPORT_SIZE = { width: 1440, height: 900 };
const INITIAL_CANVAS_PLACEMENTS = canvasPlacements
  .map((placement, index) => ({ placement, index }))
  .filter(({ placement }) => placement.category === CANVAS_SHOWCASE_CATEGORY);
const PAPER_FOLLOW_SPRING = { stiffness: 340, damping: 32, mass: 0.48 } as const;
const PAPER_TILT_SPRING = { stiffness: 280, damping: 26, mass: 0.5 } as const;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const rubberBandClamp = (value: number, min: number, max: number, factor = 0.28) =>
  value < min ? min - (min - value) * factor : value > max ? max + (value - max) * factor : value;

interface PanDragState {
  active: boolean; moved: boolean; pointerId: number;
  startClientX: number; startClientY: number; startCamX: number; startCamY: number;
  lastClientX: number; lastClientY: number; lastTime: number; vx: number; vy: number;
}

function computeVisiblePlacements(opts: {
  measuredViewport: { width: number; height: number } | null;
  viewportSize: { width: number; height: number };
  cameraBucket: { cx: number; cy: number };
  isMobileViewport: boolean;
  isInteracted: boolean;
  posScaleX: number;
  posScaleY: number;
  locatedId: string | undefined;
  draggingStickerId: string | null;
  stickerOffsets: Record<string, StickerOffset>;
}) {
  if (!opts.measuredViewport) {
    return {
      visiblePlacements: INITIAL_CANVAS_PLACEMENTS,
      immediateCategories: [CANVAS_SHOWCASE_CATEGORY] as StickerCategory[],
      deferredCategories: [] as StickerCategory[],
    };
  }
  const viewCenterX = -opts.cameraBucket.cx;
  const viewCenterY = -opts.cameraBucket.cy;
  const renderBuf = opts.isMobileViewport ? 140 : 240;
  const prefetchBuf = opts.isMobileViewport ? 240 : 440;
  const hw = opts.viewportSize.width / 2;
  const hh = opts.viewportSize.height / 2;

  const visible: { placement: ResolvedCanvasStickerPlacement; index: number }[] = [];
  const immediate = new Set<StickerCategory>();
  const deferred = new Set<StickerCategory>();

  for (let index = 0; index < canvasPlacements.length; index++) {
    const placement = canvasPlacements[index];
    const offset = opts.stickerOffsets[placement.id];
    const px = (placement.x + (offset?.x ?? 0)) * opts.posScaleX;
    const worldY = opts.isMobileViewport ? (placement.mobileY ?? placement.y) : placement.y;
    const py = (worldY + (offset?.y ?? 0)) * opts.posScaleY;
    const dx = Math.abs(px - viewCenterX);
    const dy = Math.abs(py - viewCenterY);
    const pinned = opts.locatedId === placement.id || opts.draggingStickerId === placement.id;
    const inRender = pinned || (dx <= hw + renderBuf && dy <= hh + renderBuf);

    if (pinned || (dx <= hw + 48 && dy <= hh + 48) || (opts.isInteracted && inRender)) immediate.add(placement.category);
    else if (dx <= hw + prefetchBuf && dy <= hh + prefetchBuf) deferred.add(placement.category);
    if (inRender) visible.push({ placement, index });
  }
  for (const cat of immediate) deferred.delete(cat);
  return { visiblePlacements: visible, immediateCategories: [...immediate], deferredCategories: [...deferred] };
}

function useCanvasStickerDrag({
  viewportRef,
  dragStateRef,
  stickerOffsetsRef,
  suppressNextClickRef,
  isMobileViewport,
  posScaleX,
  posScaleY,
  reduceMotion,
  rawTilt,
  rawScale,
  setIsDragging,
  stopCameraAnimations,
  setStickerOffset,
}: {
  viewportRef: RefObject<HTMLDivElement | null>;
  dragStateRef: RefObject<PanDragState | null>;
  stickerOffsetsRef: RefObject<Record<string, StickerOffset>>;
  suppressNextClickRef: RefObject<boolean>;
  isMobileViewport: boolean;
  posScaleX: number;
  posScaleY: number;
  reduceMotion: boolean | null;
  rawTilt: MotionValue<number>;
  rawScale: MotionValue<number>;
  setIsDragging: (v: boolean) => void;
  stopCameraAnimations: () => void;
  setStickerOffset: (id: string, x: number, y: number) => void;
}) {
  const [draggingStickerId, setDraggingStickerId] = useState<string | null>(null);
  const [settlingSticker, setSettlingSticker] = useState<{ id: string; seq: number } | null>(null);
  const settleSeqRef = useRef(0);
  const stickerDragRef = useRef<{ holdTimer: number | null; cleanupListeners: (() => void) | null } | null>(null);

  useEffect(() => () => {
    const active = stickerDragRef.current;
    if (!active) return;
    if (active.holdTimer !== null) window.clearTimeout(active.holdTimer);
    active.cleanupListeners?.();
    stickerDragRef.current = null;
  }, []);

  const handleStickerPointerDown = useCallback((
    placement: ResolvedCanvasStickerPlacement,
    event: PointerEvent<HTMLButtonElement>,
    outerEl: HTMLDivElement | null,
    btnEl: HTMLButtonElement | null,
  ) => {
    if (event.button !== 0 || stickerDragRef.current) return;
    const isTouch = event.pointerType === "touch";
    if (!isTouch) { event.stopPropagation(); unlockAudioContext(); }
    const existing = stickerOffsetsRef.current[placement.id];
    const startOffsetX = existing?.x ?? 0;
    const startOffsetY = existing?.y ?? 0;
    const worldY = isMobileViewport ? (placement.mobileY ?? placement.y) : placement.y;

    const state = {
      id: placement.id, pointerId: event.pointerId, isTouch, peeled: false,
      startClientX: event.clientX, startClientY: event.clientY, lastClientX: event.clientX, lastTime: event.timeStamp, vx: 0,
      startOffsetX, startOffsetY, currentOffsetX: startOffsetX, currentOffsetY: startOffsetY,
      holdTimer: null as number | null, paintFrame: null as number | null, cleanupListeners: null as (() => void) | null,
    };

    const activatePeel = () => {
      if (state.peeled || stickerDragRef.current !== state) return;
      state.peeled = true;
      stopCameraAnimations();
      if (dragStateRef.current?.pointerId === state.pointerId) {
        dragStateRef.current = null;
        setIsDragging(false);
        rawTilt.set(0);
        rawScale.set(1);
        if (viewportRef.current?.hasPointerCapture(state.pointerId)) viewportRef.current.releasePointerCapture(state.pointerId);
      }
      setDraggingStickerId(state.id);
      playStickerPeelSound();
      if (state.isTouch && typeof navigator !== "undefined" && "vibrate" in navigator) {
        try { navigator.vibrate(12); } catch {}
      }
    };

    const paintPosition = () => {
      state.paintFrame = null;
      outerEl?.style.setProperty("--canvas-drag-position", `${Math.round((placement.x + state.currentOffsetX) * posScaleX)}px, ${Math.round((worldY + state.currentOffsetY) * posScaleY)}px`);
      if (btnEl && !reduceMotion) btnEl.style.setProperty("--sticker-drag-rot", `${(placement.rotate + clamp(state.vx * 0.012, -10, 10)).toFixed(1)}deg`);
    };

    const cleanup = () => {
      if (state.holdTimer !== null) { window.clearTimeout(state.holdTimer); state.holdTimer = null; }
      if (state.paintFrame !== null) { window.cancelAnimationFrame(state.paintFrame); state.paintFrame = null; }
      window.removeEventListener("pointermove", onWindowMove);
      window.removeEventListener("pointerup", onWindowEnd);
      window.removeEventListener("pointercancel", onWindowEnd);
      if (stickerDragRef.current === state) stickerDragRef.current = null;
    };

    const onWindowMove = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== state.pointerId) return;
      const dx = e.clientX - state.startClientX;
      const dy = e.clientY - state.startClientY;
      if (!state.peeled) {
        const dist = Math.hypot(dx, dy);
        if (state.isTouch) { if (dist >= TOUCH_PAN_CANCEL_PX) cleanup(); return; }
        if (dist < DRAG_THRESHOLD_PX) return;
        activatePeel();
      }
      const dt = Math.max(1, e.timeStamp - state.lastTime);
      state.vx = state.vx * 0.65 + (((e.clientX - state.lastClientX) / dt) * 1000) * 0.35;
      state.lastClientX = e.clientX;
      state.lastTime = e.timeStamp;
      state.currentOffsetX = clamp(placement.x + state.startOffsetX + dx / posScaleX, -CANVAS_WORLD.halfWidth, CANVAS_WORLD.halfWidth) - placement.x;
      state.currentOffsetY = clampCanvasStickerOffsetY(placement, state.startOffsetY + dy / posScaleY);
      if (state.paintFrame === null) state.paintFrame = window.requestAnimationFrame(paintPosition);
    };

    const onWindowEnd = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== state.pointerId) return;
      cleanup();
      if (!state.peeled) return;
      outerEl?.style.removeProperty("--canvas-drag-position");
      btnEl?.style.removeProperty("--sticker-drag-rot");
      setDraggingStickerId(null);
      if (e.type === "pointercancel") return;
      suppressNextClickRef.current = true;
      window.setTimeout(() => { suppressNextClickRef.current = false; }, 160);
      setStickerOffset(state.id, state.currentOffsetX, state.currentOffsetY);
      playStickerPlaceSound();
      const seq = ++settleSeqRef.current;
      setSettlingSticker({ id: state.id, seq });
      window.setTimeout(() => setSettlingSticker((c) => (c?.seq === seq ? null : c)), 260);
    };

    state.cleanupListeners = cleanup;
    stickerDragRef.current = state;
    window.addEventListener("pointermove", onWindowMove);
    window.addEventListener("pointerup", onWindowEnd);
    window.addEventListener("pointercancel", onWindowEnd);
    if (isTouch) state.holdTimer = window.setTimeout(activatePeel, TOUCH_HOLD_MS);
  }, [
    dragStateRef, isMobileViewport, posScaleX, posScaleY, rawScale, rawTilt,
    reduceMotion, setIsDragging, setStickerOffset, stickerOffsetsRef,
    stopCameraAnimations, suppressNextClickRef, viewportRef,
  ]);

  return { draggingStickerId, settlingSticker, handleStickerPointerDown };
}

const CanvasRegionA11ySync = memo(function CanvasRegionA11ySync({ viewportRef }: { viewportRef: RefObject<HTMLDivElement | null> }) {
  const locale = useLocale();
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const t = getMessages(locale).canvas;
    el.setAttribute("aria-label", t.regionAriaLabel);
    el.setAttribute("aria-roledescription", t.roleDescription);
  }, [locale, viewportRef]);
  return null;
});

const CanvasZoneLabel = memo(function CanvasZoneLabel({ zoneId }: { zoneId: StickerCategory }) {
  const locale = useLocale();
  return (
    <span className={cn("tracking-[0.01em] text-muted-foreground/70", locale !== "en" ? "text-xs font-medium sm:text-sm" : "font-hand text-base font-medium sm:text-lg")}>
      {getMessages(locale).canvas.zoneLabels[zoneId]}
    </span>
  );
});

/**
 * Leaf component for localized per-sticker accessible label, hover pill, and
 * handwritten margin note so switching locale never busts memo(CanvasSticker).
 */
const CanvasStickerLabels = memo(function CanvasStickerLabels({
  def,
  placement,
  labelId,
}: {
  def: StickerDef;
  placement: ResolvedCanvasStickerPlacement;
  labelId: string;
}) {
  const locale = useLocale();
  const t = getMessages(locale).canvas;
  const isCjk = locale !== "en";
  const displayName = getLocalizedStickerName(def, locale);
  const inspectAriaLabel = t.inspectStickerAriaLabel(displayName);
  const marginNoteText = placement.marginNote
    ? (t.marginNotes[placement.id] ?? placement.marginNote)
    : undefined;

  return (
    <>
      <span id={labelId} className="sr-only">
        {inspectAriaLabel}
      </span>

      {/* Origin-aware springy hover / focus / locate name pill (hidden while peeled) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-6 left-1/2 z-20 hidden -translate-x-1/2 translate-y-1.5 scale-95 whitespace-nowrap rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] font-medium text-zinc-50 opacity-0 shadow-sm ring-1 ring-white/10 transition-all duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:scale-100 group-focus-visible:opacity-100 group-data-[located=true]:translate-y-0 group-data-[located=true]:scale-100 group-data-[located=true]:opacity-100 group-data-[peeled=true]:opacity-0 sm:block"
      >
        {displayName}
      </span>

      {/* Handwritten margin note on key stickers (hidden while peeled or moved) */}
      {marginNoteText ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute hidden whitespace-nowrap leading-none text-muted-foreground/80 transition-[color,opacity] duration-150 group-data-[peeled=true]:opacity-0 group-data-[moved=true]:opacity-0 sm:block sm:group-hover:text-foreground",
            isCjk ? "text-xs font-medium" : "font-hand text-[13.5px] font-medium",
            placement.noteSide === "top" &&
              "-top-5 left-1/2 -translate-x-1/2",
            placement.noteSide === "bottom" &&
              "-bottom-5 left-1/2 -translate-x-1/2 sm:group-hover:opacity-0 sm:group-data-[located=true]:opacity-0",
            placement.noteSide === "left" &&
              "right-full mr-2 top-1/2 -translate-y-1/2",
            placement.noteSide === "right" &&
              "left-full ml-2 top-1/2 -translate-y-1/2",
          )}
        >
          {marginNoteText}
        </span>
      ) : null}
    </>
  );
});

interface CanvasStickerProps {
  placement: ResolvedCanvasStickerPlacement;
  def: StickerDef;
  index: number;
  isInitialRing: boolean;
  color: string | undefined;
  offset: StickerOffset | undefined;
  isShaking: boolean;
  isHighlighted: boolean;
  isPeeled: boolean;
  isSettling: boolean;
  isResetting: boolean;
  reduceMotion: boolean | null;
  onFocusSticker: (
    placement: ResolvedCanvasStickerPlacement,
    event: FocusEvent<HTMLButtonElement>,
  ) => void;
  onPointerDownSticker: (
    placement: ResolvedCanvasStickerPlacement,
    event: PointerEvent<HTMLButtonElement>,
    outerEl: HTMLDivElement | null,
    btnEl: HTMLButtonElement | null,
  ) => void;
  onClickSticker: (id: string) => void;
}

const CanvasSticker = memo(function CanvasSticker({
  placement,
  def,
  index,
  isInitialRing,
  color: stickerColor,
  offset,
  isShaking,
  isHighlighted,
  isPeeled,
  isSettling,
  isResetting,
  reduceMotion,
  onFocusSticker,
  onPointerDownSticker,
  onClickSticker,
}: CanvasStickerProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const worldX = placement.x + (offset?.x ?? 0);
  const worldY = placement.y + (offset?.y ?? 0);
  const mobileY =
    placement.mobileY === undefined
      ? undefined
      : (placement.mobileY + (offset?.y ?? 0)) * mobileCanvasLayout.y;
  const radialDist = Math.hypot(placement.x, placement.y);
  const staggerDelayMs = Math.round(
    Math.min(420, (radialDist / 1150) * 340 + (index % 5) * 16),
  );
  const hoverTilt = placement.rotate + (placement.rotate >= 0 ? -8 : 8);
  const labelId = `canvas-sticker-label-${placement.id}`;
  const isMoved = Boolean(offset);

  const buttonStyle = {
    "--sticker-rot": `${placement.rotate}deg`,
    "--sticker-hover-rot": `${hoverTilt}deg`,
  } as CSSProperties;

  const enterStyle = isInitialRing
    ? ({ "--enter-delay": `${staggerDelayMs}ms` } as CSSProperties)
    : undefined;

  const wrapperZIndex = isPeeled ? 60 : offset ? Math.min(40, 10 + offset.z) : undefined;

  return (
    <div
      ref={outerRef}
      style={{
        ...canvasPositionStyle(worldX, worldY, mobileY),
        zIndex: wrapperZIndex,
      }}
      className={cn(
        "canvas-positioned absolute left-0 top-0 w-max",
        isPeeled && "will-change-transform",
        isResetting && !reduceMotion && "canvas-sticker-resetting",
      )}
    >
      {/* Outer wrapper owns the one-time CSS pop entrance (initial ring) or subtle pan reveal */}
      <div
        style={enterStyle}
        className={
          reduceMotion
            ? undefined
            : isInitialRing
              ? "canvas-sticker-enter"
              : "canvas-sticker-reveal"
        }
      >
        {/* Middle wrapper owns transient locate-on-canvas wiggle or drop-settle pop */}
        <div
          className={
            isShaking
              ? reduceMotion
                ? "canvas-sticker-pulse"
                : "canvas-sticker-shake"
              : isSettling && !reduceMotion
                ? "canvas-sticker-settle"
                : undefined
          }
        >
          {/* Inner button owns zero-latency GPU-composited hover, press, and peel-lift physics */}
          <button
            ref={btnRef}
            type="button"
            data-canvas-sticker-id={def.id}
            data-located={isHighlighted ? "true" : undefined}
            data-peeled={isPeeled ? "true" : undefined}
            data-moved={isMoved ? "true" : undefined}
            aria-labelledby={labelId}
            onPointerDown={(event) =>
              onPointerDownSticker(placement, event, outerRef.current, btnRef.current)
            }
            onFocus={(event) => onFocusSticker(placement, event)}
            onClick={() => onClickSticker(def.id)}
            style={buttonStyle}
            className="canvas-sticker-btn group relative flex items-center justify-center rounded-full p-2 outline-none focus-visible:ring-2 focus-visible:ring-foreground/35 sm:p-3"
          >
            {isHighlighted ? (
              <svg
                viewBox="0 0 120 120"
                fill="none"
                aria-hidden="true"
                className="canvas-locate-sketch pointer-events-none absolute -inset-2 z-0 size-[calc(100%+1rem)] text-foreground/65"
              >
                <path
                  d="M72 11C99 14 113 38 110 66C107 95 83 112 54 110C24 108 8 86 10 57C12 28 34 10 64 10C76 10 86 13 93 18"
                  pathLength={100}
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : null}
            <Sticker
              def={def}
              size={placement.size}
              style={canvasStickerSizeStyle(placement.size)}
              color={stickerColor}
              className={cn(
                "canvas-sticker-art pointer-events-none relative z-10 transition-[filter,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
                isPeeled
                  ? "pointer-fine:drop-shadow-[0_18px_22px_rgba(24,23,21,0.22)]"
                  : "pointer-fine:group-hover:drop-shadow-[0_10px_14px_rgba(0,0,0,0.14)]",
              )}
            />
            <CanvasStickerLabels
              def={def}
              placement={placement}
              labelId={labelId}
            />
          </button>
        </div>
      </div>
    </div>
  );
});

export function TrazoCanvas({ npmDownloads }: { npmDownloads: number | null }) {
  const { openStickerDetail, setStickerOffset } = useTrazoActions();
  const {
    paletteId,
    cameraTarget,
    locatedSticker,
    stickerOffsets,
    isResettingStickers,
  } = useTrazoCanvasState();
  const storedBackgroundId = useCanvasBackground();
  const [backgroundMounted, setBackgroundMounted] = useState(false);
  useEffect(() => {
    setBackgroundMounted(true);
  }, []);
  const backgroundId = backgroundMounted ? storedBackgroundId : "default";
  const background = findBackgroundOption(backgroundId);

  useEffect(() => {
    if (backgroundMounted) {
      syncCanvasBackground();
    }
  }, [backgroundMounted, backgroundId]);
  const reduceMotion = useReducedMotion();
  const loaderVersion = useStickerLoaderVersion();

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [measuredViewport, setMeasuredViewport] = useState<{ width: number; height: number } | null>(null);
  const viewportSize = measuredViewport ?? FALLBACK_VIEWPORT_SIZE;
  const [cameraBucket, setCameraBucket] = useState({ cx: 0, cy: 0 });
  const [hasInteracted, setHasInteracted] = useState(false);
  const isInteracted = hasInteracted || cameraTarget.seq > 0;
  const [isDragging, setIsDragging] = useState(false);
  const [shakingSticker, setShakingSticker] = useState<{ id: string; seq: number } | null>(null);
  const [highlightedSticker, setHighlightedSticker] = useState<{ id: string; seq: number } | null>(null);

  const focusedLocateSeqRef = useRef(0);
  const suppressFocusGlideRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const stickerOffsetsRef = useRef(stickerOffsets);
  useEffect(() => { stickerOffsetsRef.current = stickerOffsets; }, [stickerOffsets]);

  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const springX = useSpring(targetX, PAPER_FOLLOW_SPRING);
  const springY = useSpring(targetY, PAPER_FOLLOW_SPRING);
  const cameraX = reduceMotion ? targetX : springX;
  const cameraY = reduceMotion ? targetY : springY;
  const rawTilt = useMotionValue(0);
  const rawScale = useMotionValue(1);
  const paperTilt = useSpring(rawTilt, PAPER_TILT_SPRING);
  const paperScale = useSpring(rawScale, PAPER_TILT_SPRING);

  const activeAnimX = useRef<AnimationPlaybackControls | null>(null);
  const activeAnimY = useRef<AnimationPlaybackControls | null>(null);
  const dragStateRef = useRef<PanDragState | null>(null);
  const markInteracted = useCallback(() => setHasInteracted((prev) => prev || true), []);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);
      if (width && height) setMeasuredViewport((prev) => (prev?.width === width && prev.height === height ? prev : { width, height }));
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const syncBucket = () => {
      const cx = Math.round(cameraX.get() / CULL_BUCKET_PX) * CULL_BUCKET_PX;
      const cy = Math.round(cameraY.get() / CULL_BUCKET_PX) * CULL_BUCKET_PX;
      setCameraBucket((prev) => (prev.cx === cx && prev.cy === cy ? prev : { cx, cy }));
    };
    const uX = cameraX.on("change", syncBucket);
    const uY = cameraY.on("change", syncBucket);
    return () => { uX(); uY(); };
  }, [cameraX, cameraY]);

  const stickerColor = resolveDisplayColor(paletteId);
  const isMobileViewport = viewportSize.width < 640;
  const { x: posScaleX, y: posScaleY } = getCanvasViewportLayout(viewportSize.width);

  const stopCameraAnimations = useCallback(() => {
    activeAnimX.current?.stop(); activeAnimY.current?.stop();
    activeAnimX.current = null; activeAnimY.current = null;
  }, []);

  const stickerDrag = useCanvasStickerDrag({
    viewportRef, dragStateRef, stickerOffsetsRef, suppressNextClickRef,
    isMobileViewport, posScaleX, posScaleY, reduceMotion, rawTilt, rawScale,
    setIsDragging, stopCameraAnimations, setStickerOffset,
  });

  const { visiblePlacements, immediateCategories, deferredCategories } = useMemo(
    () => computeVisiblePlacements({
      measuredViewport, viewportSize, cameraBucket, isMobileViewport, isInteracted,
      posScaleX, posScaleY, locatedId: locatedSticker?.id, draggingStickerId: stickerDrag.draggingStickerId, stickerOffsets,
    }),
    [measuredViewport, viewportSize, cameraBucket, isMobileViewport, isInteracted, posScaleX, posScaleY, locatedSticker?.id, stickerDrag.draggingStickerId, stickerOffsets],
  );

  useEffect(() => {
    if (stickerColor && immediateCategories.length > 0) void loadCategories(immediateCategories).catch(console.error);
  }, [stickerColor, immediateCategories]);

  useEffect(() => {
    if (!stickerColor || deferredCategories.length === 0) return;
    if (isInteracted) { void loadCategories(deferredCategories).catch(console.error); return; }
    if (isMobileViewport) return;
    const trigger = () => { void loadCategories(deferredCategories).catch(console.error); };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(trigger, { timeout: IDLE_PREFETCH_TIMEOUT_MS });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(trigger, IDLE_PREFETCH_TIMEOUT_MS);
    return () => window.clearTimeout(id);
  }, [stickerColor, isMobileViewport, isInteracted, deferredCategories]);

  const getPanBounds = useCallback(() => ({
    maxX: Math.max(isMobileViewport ? 280 : 420, (CANVAS_WORLD.width * posScaleX - viewportSize.width) / 2 + (isMobileViewport ? 90 : 120)),
    maxY: Math.max(isMobileViewport ? 260 : 360, (CANVAS_WORLD.height * posScaleY - viewportSize.height) / 2 + (isMobileViewport ? 110 : 120)),
  }), [isMobileViewport, posScaleX, posScaleY, viewportSize.height, viewportSize.width]);

  const glideCameraTo = useCallback((nextX: number, nextY: number) => {
    stopCameraAnimations();
    const { maxX, maxY } = getPanBounds();
    const cx = clamp(nextX, -maxX, maxX);
    const cy = clamp(nextY, -maxY, maxY);
    if (reduceMotion) { targetX.set(cx); targetY.set(cy); return; }
    const spring = { type: "spring", stiffness: 200, damping: 28, mass: 0.75 } as const;
    activeAnimX.current = animate(targetX, cx, spring);
    activeAnimY.current = animate(targetY, cy, spring);
  }, [getPanBounds, reduceMotion, stopCameraAnimations, targetX, targetY]);

  useEffect(() => {
    if (cameraTarget.seq === 0) return;
    const y = isMobileViewport ? (cameraTarget.mobileY ?? cameraTarget.y) : cameraTarget.y;
    glideCameraTo(cameraTarget.x * posScaleX, y * posScaleY);
  }, [cameraTarget, glideCameraTo, isMobileViewport, posScaleX, posScaleY]);

  useEffect(() => {
    if (!locatedSticker) return;
    const delay = reduceMotion ? 0 : LOCATE_SHAKE_DELAY_MS;
    const t1 = window.setTimeout(() => { setShakingSticker(locatedSticker); setHighlightedSticker(locatedSticker); }, delay);
    const t2 = window.setTimeout(() => setShakingSticker((c) => (c?.seq === locatedSticker.seq ? null : c)), delay + (reduceMotion ? 320 : 620));
    const t3 = window.setTimeout(() => setHighlightedSticker((c) => (c?.seq === locatedSticker.seq ? null : c)), delay + (reduceMotion ? 900 : 1450));
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); window.clearTimeout(t3); };
  }, [locatedSticker, reduceMotion]);

  useEffect(() => {
    if (!locatedSticker || focusedLocateSeqRef.current === locatedSticker.seq) return;
    let cancelled = false; let rafId: number | null = null; let attempts = 0;
    const tryFocus = () => {
      if (cancelled) return;
      const target = viewportRef.current?.querySelector<HTMLButtonElement>(`button[data-canvas-sticker-id="${locatedSticker.id}"]`);
      if (target) {
        suppressFocusGlideRef.current = true; target.focus({ preventScroll: true }); suppressFocusGlideRef.current = false;
        if (document.activeElement === target) { focusedLocateSeqRef.current = locatedSticker.seq; return; }
      }
      if (attempts++ < 24) rafId = window.requestAnimationFrame(tryFocus);
    };
    tryFocus();
    return () => { cancelled = true; if (rafId !== null) window.cancelAnimationFrame(rafId); };
  }, [locatedSticker, loaderVersion]);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || (event.target as HTMLElement | null)?.closest("[data-no-pan]")) return;
    stopCameraAnimations();
    dragStateRef.current = {
      active: true, moved: false, pointerId: event.pointerId,
      startClientX: event.clientX, startClientY: event.clientY, startCamX: targetX.get(), startCamY: targetY.get(),
      lastClientX: event.clientX, lastClientY: event.clientY, lastTime: event.timeStamp, vx: 0, vy: 0,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const s = dragStateRef.current;
    if (!s?.active || s.pointerId !== event.pointerId) return;
    const dx = event.clientX - s.startClientX;
    const dy = event.clientY - s.startClientY;
    if (!s.moved) {
      if (Math.hypot(dx, dy) < (event.pointerType === "touch" ? TOUCH_PAN_CANCEL_PX : DRAG_THRESHOLD_PX)) return;
      s.moved = true; markInteracted(); setIsDragging(true);
      if (!reduceMotion) rawScale.set(0.986);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const dt = Math.max(1, event.timeStamp - s.lastTime);
    s.vx = s.vx * 0.62 + (((event.clientX - s.lastClientX) / dt) * 1000) * 0.38;
    s.vy = s.vy * 0.62 + (((event.clientY - s.lastClientY) / dt) * 1000) * 0.38;
    s.lastClientX = event.clientX; s.lastClientY = event.clientY; s.lastTime = event.timeStamp;
    const { maxX, maxY } = getPanBounds();
    targetX.set(rubberBandClamp(s.startCamX + dx, -maxX, maxX));
    targetY.set(rubberBandClamp(s.startCamY + dy, -maxY, maxY));
    if (!reduceMotion) rawTilt.set(clamp(s.vx * 0.00085, -1.15, 1.15));
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    const s = dragStateRef.current;
    if (!s || s.pointerId !== event.pointerId) return;
    dragStateRef.current = null; rawTilt.set(0); rawScale.set(1);
    if (!s.moved) return;
    setIsDragging(false);
    suppressNextClickRef.current = true;
    window.setTimeout(() => { suppressNextClickRef.current = false; }, 150);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    const { maxX, maxY } = getPanBounds();
    const hasMomentum = !reduceMotion && Math.hypot(s.vx, s.vy) > 45;
    activeAnimX.current = animate(targetX, clamp(targetX.get() + (hasMomentum ? s.vx * 0.28 : 0), -maxX, maxX), { type: "spring", stiffness: 170, damping: 26, velocity: hasMomentum ? s.vx : 0 });
    activeAnimY.current = animate(targetY, clamp(targetY.get() + (hasMomentum ? s.vy * 0.28 : 0), -maxY, maxY), { type: "spring", stiffness: 170, damping: 26, velocity: hasMomentum ? s.vy : 0 });
  }

  function handleWheel(event: WheelEvent<HTMLDivElement>) {
    markInteracted(); stopCameraAnimations();
    const { maxX, maxY } = getPanBounds();
    targetX.set(clamp(targetX.get() - (event.shiftKey ? event.deltaY : event.deltaX), -maxX, maxX));
    targetY.set(clamp(targetY.get() - (event.shiftKey ? 0 : event.deltaY), -maxY, maxY));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Home") { event.preventDefault(); markInteracted(); glideCameraTo(0, 0); return; }
    const step = event.shiftKey ? KEYBOARD_PAN_STEP_PX * 3 : KEYBOARD_PAN_STEP_PX;
    const dirs: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const delta = dirs[event.key];
    if (!delta) return;
    event.preventDefault(); markInteracted(); stopCameraAnimations();
    const { maxX, maxY } = getPanBounds();
    targetX.set(clamp(targetX.get() + delta[0], -maxX, maxX));
    targetY.set(clamp(targetY.get() + delta[1], -maxY, maxY));
  }

  const glideIfOffscreen = useCallback((scaledX: number, scaledY: number) => {
    if (Math.abs(scaledX + targetX.get()) > viewportSize.width * 0.36 || Math.abs(scaledY + targetY.get()) > viewportSize.height * 0.34) {
      glideCameraTo(-scaledX, -scaledY);
    }
  }, [glideCameraTo, targetX, targetY, viewportSize.height, viewportSize.width]);

  const handleStickerFocus = useCallback((placement: ResolvedCanvasStickerPlacement, event: FocusEvent<HTMLButtonElement>) => {
    if (viewportRef.current) { viewportRef.current.scrollLeft = 0; viewportRef.current.scrollTop = 0; }
    if (suppressFocusGlideRef.current || !event.currentTarget.matches(":focus-visible")) return;
    const offset = stickerOffsetsRef.current[placement.id];
    const worldY = isMobileViewport ? (placement.mobileY ?? placement.y) : placement.y;
    glideIfOffscreen((placement.x + (offset?.x ?? 0)) * posScaleX, (worldY + (offset?.y ?? 0)) * posScaleY);
  }, [glideIfOffscreen, isMobileViewport, posScaleX, posScaleY]);

  const handleStickerClick = useCallback((id: string) => { if (!suppressNextClickRef.current) openStickerDetail(id); }, [openStickerDetail]);
  const handleTestimonialFocus = useCallback((item: CanvasTestimonial, event: FocusEvent<HTMLAnchorElement>) => {
    if (viewportRef.current) { viewportRef.current.scrollLeft = 0; viewportRef.current.scrollTop = 0; }
    if (suppressFocusGlideRef.current || !event.currentTarget.matches(":focus-visible")) return;
    glideIfOffscreen(item.x * posScaleX, isMobileViewport && item.mobileY !== undefined ? item.mobileY : item.y * posScaleY);
  }, [glideIfOffscreen, isMobileViewport, posScaleX, posScaleY]);
  const handleTestimonialClick = useCallback((event: MouseEvent<HTMLAnchorElement>) => { if (suppressNextClickRef.current) event.preventDefault(); }, []);

  void loaderVersion;

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onWheel={handleWheel}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-roledescription={DEFAULT_CANVAS_MESSAGES.roleDescription ?? "canvas"}
      aria-label={DEFAULT_CANVAS_MESSAGES.regionAriaLabel}
      onScroll={(event) => {
        event.currentTarget.scrollLeft = 0;
        event.currentTarget.scrollTop = 0;
      }}
      className={cn(
        "relative h-dvh w-screen overflow-hidden select-none touch-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        backgroundId === "default" ? "winter-canvas bg-background" : "bg-transparent",
        isDragging ? "cursor-grabbing" : "cursor-grab",
      )}
      style={
        backgroundId === "default"
          ? undefined
          : {
              backgroundColor: background.color,
              ...(background.dark
                ? {
                    ["--background" as string]: "#1c1c1a",
                    ["--foreground" as string]: "#f4f4f5",
                    ["--muted-foreground" as string]: "#a5a29c",
                    ["--scribble-ink" as string]: "#f4f4f5",
                    color: "#f4f4f5",
                  }
                : {
                    ["--background" as string]: background.color,
                    ["--foreground" as string]: "#181715",
                    ["--muted-foreground" as string]: "#686662",
                    ["--scribble-ink" as string]: "#181715",
                    color: "#181715",
                  }),
            }
      }
    >
      <CanvasRegionA11ySync viewportRef={viewportRef} />

      {/* World plane centered at viewport midpoint with spring follow + subtle tactile drag scale & tilt */}
      <m.div
        style={{
          x: cameraX,
          y: cameraY,
          scale: reduceMotion ? 1 : paperScale,
          rotate: reduceMotion ? 0 : paperTilt,
        }}
        className="absolute left-1/2 top-1/2 size-0 will-change-transform"
      >
        {/* Seamless borderless dot-grid surface extending well beyond pan limits */}
        <div
          aria-hidden
          style={{
            width: 5600,
            height: 4000,
            left: -2800,
            top: -2000,
            opacity: backgroundId === "default" ? 1 : background.dark ? 0.22 : 0.45,
          }}
          className="paper-dot-grid pointer-events-none absolute"
        />

        {/* The hero starts with the responsive offset before hydration. */}
        <div
          className="absolute left-0 top-[-22px] w-max -translate-x-1/2 -translate-y-1/2 sm:top-[-10px] md:top-0"
        >
          <HomeView npmDownloads={npmDownloads} />
        </div>
        {canvasZones.map((zone) => (
          <div key={zone.id} aria-hidden style={canvasPositionStyle(zone.x, zone.y)} className="canvas-positioned pointer-events-none absolute left-0 top-0 w-max whitespace-nowrap text-center">
            <CanvasZoneLabel zoneId={zone.id} />
          </div>
        ))}
        {canvasTestimonials.map((item, index) => (
          <CanvasTestimonialScribble key={item.id} item={item} index={index} activeColor={stickerColor} reduceMotion={reduceMotion} onFocusItem={handleTestimonialFocus} onClickItem={handleTestimonialClick} />
        ))}
        {visiblePlacements.map(({ placement, index }) => (
          <CanvasSticker
            key={placement.id}
            placement={placement}
            def={stickerColor ? getLoadedSticker(placement.id) : undefined}
            index={index}
            isInitialRing={placement.category === CANVAS_SHOWCASE_CATEGORY}
            color={stickerColor}
            offset={stickerOffsets[placement.id]}
            isShaking={shakingSticker !== null && locatedSticker !== null && shakingSticker.seq === locatedSticker.seq && shakingSticker.id === placement.id}
            isHighlighted={highlightedSticker !== null && locatedSticker !== null && highlightedSticker.seq === locatedSticker.seq && highlightedSticker.id === placement.id}
            isPeeled={stickerDrag.draggingStickerId === placement.id}
            isSettling={stickerDrag.settlingSticker?.id === placement.id}
            isResetting={isResettingStickers}
            reduceMotion={reduceMotion}
            onFocusSticker={handleStickerFocus}
            onPointerDownSticker={stickerDrag.handleStickerPointerDown}
            onClickSticker={handleStickerClick}
          />
        ))}
      </m.div>
    </div>
  );
}
