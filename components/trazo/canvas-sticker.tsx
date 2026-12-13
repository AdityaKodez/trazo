"use client";

import Image from "next/image";
import { memo, useRef, type CSSProperties, type FocusEvent, type PointerEvent } from "react";
import type { StickerDef } from "trazo/core";
import { findStickerMeta } from "trazo/meta";
import { Sticker } from "trazo/scribble";

import type { StickerOffset } from "@/components/trazo/trazo-experience";
import type { ResolvedCanvasStickerPlacement } from "@/config/canvas";
import { canvasPositionStyle, canvasStickerSizeStyle, mobileCanvasLayout } from "@/config/canvas-viewport";
import { getMessages } from "@/config/i18n/messages";
import { getLocalizedStickerName } from "@/config/i18n/stickers";
import { useLocale } from "@/lib/use-locale";
import { cn } from "@/lib/utils";

const NOTE_SIDE_CLASS = {
  top: "-top-5 left-1/2 -translate-x-1/2",
  bottom: "-bottom-5 left-1/2 -translate-x-1/2 sm:group-hover:opacity-0 sm:group-data-[located=true]:opacity-0",
  left: "right-full mr-2 top-1/2 -translate-y-1/2",
  right: "left-full ml-2 top-1/2 -translate-y-1/2",
} as const;

function resolveOuterZ(isPeeled: boolean, offset: StickerOffset | undefined) {
  if (isPeeled) return 60;
  return offset ? Math.min(40, 10 + offset.z) : undefined;
}

function resolveMotionClass(isShaking: boolean, isSettling: boolean, reduceMotion: boolean | null) {
  if (isShaking) return reduceMotion ? "canvas-sticker-pulse" : "canvas-sticker-shake";
  return isSettling && !reduceMotion ? "canvas-sticker-settle" : undefined;
}

const CanvasStickerLabels = memo(function CanvasStickerLabels({
  placement,
  labelId,
}: {
  placement: ResolvedCanvasStickerPlacement;
  labelId: string;
}) {
  const locale = useLocale();
  const t = getMessages(locale).canvas;
  const meta = findStickerMeta(placement.id);
  const displayName = meta ? getLocalizedStickerName(meta, locale) : placement.id;
  const marginNoteText = placement.marginNote ? (t.marginNotes[placement.id] ?? placement.marginNote) : undefined;

  return (
    <>
      <span id={labelId} className="sr-only">{t.inspectStickerAriaLabel(displayName)}</span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-6 left-1/2 z-20 hidden -translate-x-1/2 translate-y-1.5 scale-95 whitespace-nowrap rounded-full bg-foreground px-2.5 py-0.5 text-[11px] font-medium text-background opacity-0 shadow-sm transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:scale-100 group-focus-visible:opacity-100 group-data-[located=true]:translate-y-0 group-data-[located=true]:scale-100 group-data-[located=true]:opacity-100 group-data-[peeled=true]:opacity-0 sm:block"
      >
        {displayName}
      </span>
      {marginNoteText ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute hidden whitespace-nowrap leading-none text-muted-foreground/80 transition-[color,opacity] duration-150 group-data-[peeled=true]:opacity-0 group-data-[moved=true]:opacity-0 sm:block sm:group-hover:text-foreground",
            locale !== "en" ? "text-xs font-medium" : "font-hand text-[13.5px] font-medium",
            placement.noteSide && NOTE_SIDE_CLASS[placement.noteSide],
          )}
        >
          {marginNoteText}
        </span>
      ) : null}
    </>
  );
});

export interface CanvasStickerProps {
  placement: ResolvedCanvasStickerPlacement;
  def: StickerDef | undefined;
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
  onFocusSticker: (placement: ResolvedCanvasStickerPlacement, event: FocusEvent<HTMLButtonElement>) => void;
  onPointerDownSticker: (
    placement: ResolvedCanvasStickerPlacement,
    event: PointerEvent<HTMLButtonElement>,
    outerEl: HTMLDivElement | null,
    btnEl: HTMLButtonElement | null,
  ) => void;
  onClickSticker: (id: string) => void;
}

export const CanvasSticker = memo(function CanvasSticker({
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

  const ox = offset?.x ?? 0;
  const oy = offset?.y ?? 0;
  const mobileY = placement.mobileY === undefined ? undefined : (placement.mobileY + oy) * mobileCanvasLayout.y;
  const staggerDelayMs = Math.round(Math.min(420, (Math.hypot(placement.x, placement.y) / 1150) * 340 + (index % 5) * 16));
  const hoverTilt = placement.rotate + (placement.rotate >= 0 ? -8 : 8);
  const labelId = `canvas-sticker-label-${placement.id}`;
  const artClass = cn(
    "canvas-sticker-art pointer-events-none relative z-10 transition-[filter,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
    isPeeled
      ? "pointer-fine:drop-shadow-[0_18px_22px_rgba(24,23,21,0.22)]"
      : "pointer-fine:group-hover:drop-shadow-[0_10px_14px_rgba(0,0,0,0.14)]",
  );
  const enterClass = reduceMotion ? undefined : isInitialRing ? "canvas-sticker-enter" : "canvas-sticker-reveal";

  return (
    <div
      ref={outerRef}
      style={{ ...canvasPositionStyle(placement.x + ox, placement.y + oy, mobileY), zIndex: resolveOuterZ(isPeeled, offset) }}
      className={cn(
        "canvas-positioned absolute left-0 top-0 w-max",
        isPeeled && "will-change-transform",
        isResetting && !reduceMotion && "canvas-sticker-resetting",
      )}
    >
      <div
        style={isInitialRing ? ({ "--enter-delay": `${staggerDelayMs}ms` } as CSSProperties) : undefined}
        className={enterClass}
      >
        <div className={resolveMotionClass(isShaking, isSettling, reduceMotion)}>
          <button
            ref={btnRef}
            type="button"
            data-canvas-sticker-id={placement.id}
            data-located={isHighlighted ? "true" : undefined}
            data-peeled={isPeeled ? "true" : undefined}
            data-moved={offset ? "true" : undefined}
            aria-labelledby={labelId}
            onPointerDown={(e) => onPointerDownSticker(placement, e, outerRef.current, btnRef.current)}
            onFocus={(e) => onFocusSticker(placement, e)}
            onClick={() => onClickSticker(placement.id)}
            style={{ "--sticker-rot": `${placement.rotate}deg`, "--sticker-hover-rot": `${hoverTilt}deg` } as CSSProperties}
            className="canvas-sticker-btn group relative flex items-center justify-center rounded-full p-2 outline-none focus-visible:ring-2 focus-visible:ring-foreground/35 sm:p-3"
          >
            {isHighlighted ? (
              <svg viewBox="0 0 120 120" fill="none" aria-hidden="true" className="canvas-locate-sketch pointer-events-none absolute -inset-2 z-0 size-[calc(100%+1rem)] text-foreground/65">
                <path d="M72 11C99 14 113 38 110 66C107 95 83 112 54 110C24 108 8 86 10 57C12 28 34 10 64 10C76 10 86 13 93 18" pathLength={100} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : null}
            {def && stickerColor ? (
              <Sticker def={def} size={placement.size} style={canvasStickerSizeStyle(placement.size)} color={stickerColor} className={artClass} />
            ) : (
              <Image
                src={`/library/${placement.id}/sticker.svg`}
                alt=""
                aria-hidden="true"
                width={placement.size}
                height={placement.size}
                unoptimized
                priority={isInitialRing}
                draggable={false}
                style={canvasStickerSizeStyle(placement.size)}
                className={artClass}
              />
            )}
            <CanvasStickerLabels placement={placement} labelId={labelId} />
          </button>
        </div>
      </div>
    </div>
  );
});
