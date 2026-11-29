"use client";

import { memo, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { trazoCatalogMeta } from "trazo/meta";

import { CHROME_LIGHT_BUTTON } from "@/components/trazo/chrome-surfaces";
import {
  useTrazoActions,
  useTrazoCanvasState,
} from "@/components/trazo/trazo-experience";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getMessages } from "@/config/i18n/messages";
import { resolveStickerColor } from "@/config/palette";
import { playDiceRollSound } from "@/lib/sound";
import { loadStickerById } from "@/lib/sticker-loader";
import { useLocale } from "@/lib/use-locale";
import { cn } from "@/lib/utils";

import styles from "./surprise-dice-button.module.css";

type DieFace = 1 | 2 | 3 | 4 | 5 | 6;

const ROLL_DURATION_MS = 500;
const LANDING_PAUSE_MS = 80;
const REDUCED_OPEN_DELAY_MS = 140;
const RECENT_HISTORY_LIMIT = 12;

const RESTING_POSES = [
  { x: 0, y: 0 },
  { x: 0, y: 90 },
  { x: 0, y: 180 },
  { x: 0, y: -90 },
  { x: 90, y: 0 },
  { x: -90, y: 0 },
] as const;

const PIP_COORDS: Readonly<Record<DieFace, readonly (readonly [number, number])[]>> = {
  1: [[12, 12]],
  2: [
    [8.25, 8.25],
    [15.75, 15.75],
  ],
  3: [
    [8.25, 8.25],
    [12, 12],
    [15.75, 15.75],
  ],
  4: [
    [8.25, 8.25],
    [15.75, 8.25],
    [8.25, 15.75],
    [15.75, 15.75],
  ],
  5: [
    [8.25, 8.25],
    [15.75, 8.25],
    [12, 12],
    [8.25, 15.75],
    [15.75, 15.75],
  ],
  6: [
    [8.25, 7.85],
    [15.75, 7.85],
    [8.25, 12],
    [15.75, 12],
    [8.25, 16.15],
    [15.75, 16.15],
  ],
};

// Opposite faces add up to seven. The face colors are painted into the die.
const DIE_FACES = [
  { value: 5, side: styles.front, paint: "#f6a28e", highlight: "#ffd5b8", shade: "#e5796d" },
  { value: 2, side: styles.back, paint: "#f5ae89", highlight: "#ffdbb7", shade: "#e58464" },
  { value: 3, side: styles.right, paint: "#e78377", highlight: "#f5a68d", shade: "#c85e58" },
  { value: 4, side: styles.left, paint: "#f3a08d", highlight: "#ffd0b0", shade: "#da7468" },
  { value: 1, side: styles.top, paint: "#ffd4ab", highlight: "#fff1d2", shade: "#f0a98b" },
  { value: 6, side: styles.bottom, paint: "#dc776b", highlight: "#f3ab93", shade: "#bb564e" },
] as const;

interface RollSpark {
  id: string;
  tx: number;
  ty: number;
  rotate: number;
  size: number;
  fallbackColor: string;
}

const ROLL_SPARKS: readonly RollSpark[] = [
  { id: "left", tx: -14, ty: -16, rotate: -22, size: 9, fallbackColor: "#f38376" },
  { id: "top", tx: 1, ty: -21, rotate: 14, size: 10, fallbackColor: "#eab308" },
  { id: "right", tx: 14, ty: -14, rotate: 26, size: 8.5, fallbackColor: "#38bdf8" },
];

function pickRandomStickerId(recentIds: readonly string[]): string {
  const recentSet = new Set(recentIds);
  const pool = trazoCatalogMeta.filter((item) => !recentSet.has(item.id));
  const candidates = pool.length > 0 ? pool : trazoCatalogMeta;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  return chosen?.id ?? trazoCatalogMeta[0].id;
}

function DieFaceArt({ value, side, paint, highlight, shade }: (typeof DIE_FACES)[number]) {
  return (
    <svg viewBox="0 0 24 24" className={cn(styles.face, side)}>
      <path
        className={styles.outline}
        d="M3 0 11 .1 20.7 0Q24 .1 24 3.3L23.9 11 24 21Q23.8 24 20.5 24L12 23.9 3.5 24Q0 23.9 0 20.6L.1 13 0 3.5Q.1 .3 3 0Z"
      />
      <path
        fill={paint}
        d="M4 1.25 11 1.55 20.2 1.2Q22.7 1.4 22.7 4L22.45 11.3 22.8 20Q22.6 22.45 20.1 22.7L12.3 22.45 4 22.75Q1.55 22.6 1.3 20.15L1.6 13.2 1.25 4.1Q1.4 1.75 4 1.25Z"
      />
      <path
        fill={highlight}
        d="M1.85 4.7 2.35 3.15 4.1 2.15 7.8 2.35 10.2 1.95 16.7 2.1 17.7 3.1 14 4.2 11.8 3.85 8.9 4.8 5.6 4.7 3.55 7.25 2 6.75Z"
      />
      <path
        fill={shade}
        d="M22 7.2 22.45 12.4 22.75 19.95Q22.55 22.45 20.1 22.7L12.3 22.45 4.5 22.7 3.6 21.45 8.7 20.5 12.7 21 17.7 19.7 20.25 17.75 20.45 13.6Z"
      />
      {PIP_COORDS[value].map(([x, y]) => (
        <path
          key={`${x}-${y}`}
          transform={`translate(${x} ${y})${value === 1 ? " scale(1.38)" : ""}`}
          fill="#713839"
          d="M-.14-1.76C.92-1.83 1.74-.99 1.77-.17 1.8.86.88 1.68-.05 1.78-1 1.84-1.76 1.05-1.82.1-1.88-.87-1.05-1.7-.14-1.76Z"
        />
      ))}
    </svg>
  );
}

function SparkGlyph({ color, size }: { color: string; size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12.2 2.4c.7 4.4 2.1 7.1 8.8 9.2-6.5 1.8-8.1 4.4-9 9.8-.9-5.3-2.5-7.9-9-9.5 6.4-1.9 8.2-4.6 9.2-9.5Z"
        fill={color}
      />
    </svg>
  );
}

export const SurpriseDiceButton = memo(function SurpriseDiceButton({
  onPreload,
}: {
  onPreload: () => void;
}) {
  const { paletteId } = useTrazoCanvasState();
  const { openStickerDetail } = useTrazoActions();
  const locale = useLocale();
  const reduceMotion = useReducedMotion();
  const t = getMessages(locale).dock;
  const activeColor = resolveStickerColor(paletteId);

  const [roll, setRoll] = useState({ from: 0, to: 0 });
  const [isRolling, setIsRolling] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);

  const openTimerRef = useRef<number | null>(null);
  const recentIdsRef = useRef<string[]>([]);

  const clearOpenTimer = useCallback(() => {
    if (openTimerRef.current === null) return;
    window.clearTimeout(openTimerRef.current);
    openTimerRef.current = null;
  }, []);

  const cancelPendingRoll = useCallback(() => {
    clearOpenTimer();
    setIsRolling(false);
  }, [clearOpenTimer]);

  useEffect(() => clearOpenTimer, [clearOpenTimer]);

  useEffect(() => {
    if (!isRolling) return;
    window.addEventListener("trazo:routechange", cancelPendingRoll);
    window.addEventListener("popstate", cancelPendingRoll);
    return () => {
      window.removeEventListener("trazo:routechange", cancelPendingRoll);
      window.removeEventListener("popstate", cancelPendingRoll);
    };
  }, [isRolling, cancelPendingRoll]);

  const handleRoll = useCallback(() => {
    if (openTimerRef.current !== null) return;

    const pickedId = pickRandomStickerId(recentIdsRef.current);
    recentIdsRef.current = [
      pickedId,
      ...recentIdsRef.current.slice(0, RECENT_HISTORY_LIMIT - 1),
    ];

    // Warm the overlay chunk and target sticker category during the dice tumble
    onPreload();
    void loadStickerById(pickedId).catch(console.error);
    playDiceRollSound();

    setTooltipOpen(false);
    setIsRolling(true);
    const step = 1 + Math.floor(Math.random() * (RESTING_POSES.length - 1));
    setRoll(({ to }) => ({ from: to, to: (to + step) % RESTING_POSES.length }));

    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      setIsRolling(false);
      openStickerDetail(pickedId);
    }, reduceMotion ? REDUCED_OPEN_DELAY_MS : ROLL_DURATION_MS + LANDING_PAUSE_MS);
  }, [onPreload, openStickerDetail, reduceMotion]);

  const start = RESTING_POSES[roll.from];
  const end = RESTING_POSES[roll.to];
  const shortestYaw = ((end.y - start.y + 540) % 360) - 180;
  const dieStyle = {
    "--die-roll-duration": `${ROLL_DURATION_MS}ms`,
    "--die-reduced-duration": `${REDUCED_OPEN_DELAY_MS}ms`,
    "--die-start-x": `${start.x}deg`,
    "--die-start-y": `${start.y}deg`,
    "--die-end-x": `${end.x}deg`,
    "--die-end-y": `${start.y + shortestYaw}deg`,
  } as CSSProperties;

  return (
    <Tooltip
      open={isRolling ? false : tooltipOpen}
      onOpenChange={(nextOpen) => {
        if (!isRolling) setTooltipOpen(nextOpen);
      }}
    >
      <TooltipTrigger asChild>
        <button
          type="button"
          onPointerDown={onPreload}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") onPreload();
          }}
          onFocus={onPreload}
          onClick={handleRoll}
          aria-label={t.surpriseMeAriaLabel}
          aria-busy={isRolling || undefined}
          aria-disabled={isRolling || undefined}
          data-rolling={isRolling ? "true" : undefined}
          className={cn(
            CHROME_LIGHT_BUTTON,
            "group relative flex size-12 items-center justify-center overflow-visible text-foreground sm:size-[52px]",
          )}
        >
          {/* Tiny crayon sparkles that pop as the die lands */}
          <AnimatePresence>
            {isRolling && !reduceMotion ? (
              <span
                key="sparks"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-visible"
              >
                {ROLL_SPARKS.map((spark, index) => (
                  <m.span
                    key={spark.id}
                    initial={{ opacity: 0, x: 0, y: 0, scale: 0.35, rotate: 0 }}
                    animate={{
                      opacity: [0, 1, 0.9, 0],
                      x: [0, spark.tx * 0.65, spark.tx],
                      y: [0, spark.ty * 0.7, spark.ty],
                      scale: [0.35, 1.1, 0.6],
                      rotate: [0, spark.rotate * 0.6, spark.rotate],
                    }}
                    transition={{
                      duration: 0.23,
                      delay: 0.29 + index * 0.02,
                      times: [0, 0.35, 0.72, 1],
                      ease: [0.23, 1, 0.32, 1],
                    }}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                  >
                    <SparkGlyph
                      color={activeColor ?? spark.fallbackColor}
                      size={spark.size}
                    />
                  </m.span>
                ))}
              </span>
            ) : null}
          </AnimatePresence>

          {/* Subtle contact shadow that reacts to the die's jump height */}
          {isRolling && !reduceMotion ? (
            <m.span
              aria-hidden="true"
              initial={{ opacity: 0, scaleX: 0.9 }}
              animate={{
                opacity: [0.22, 0.1, 0.28, 0.14, 0.22, 0],
                scaleX: [0.95, 0.52, 1.05, 0.72, 0.96, 0.85],
              }}
              transition={{
                duration: ROLL_DURATION_MS / 1000,
                times: [0, 0.22, 0.48, 0.7, 0.86, 1],
                ease: "easeOut",
              }}
              className="pointer-events-none absolute bottom-[10px] h-[3.5px] w-4 rounded-full bg-foreground/30 blur-[1.25px] sm:bottom-[11px]"
            />
          ) : null}

          <span
            aria-hidden="true"
            className={cn(styles.scene, isRolling && styles.rolling)}
            style={dieStyle}
          >
            <span className={styles.angle}>
              <span className={styles.cube}>
                {DIE_FACES.map((face) => <DieFaceArt key={face.value} {...face} />)}
              </span>
            </span>
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent>
        <p>{t.surpriseMeTooltip}</p>
      </TooltipContent>
    </Tooltip>
  );
});
