"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";

import { GitHubLogo, X } from "@/components/trazo/icons";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getMessages } from "@/config/i18n/messages";
import Image from "next/image";
import {
  MIX_GRADIENT,
  paletteOptions,
  type PaletteId,
  type PaletteOption,
} from "@/config/palette";
import { siteConfig } from "@/config/site";
import { useLocale } from "@/lib/use-locale";
import { useSlidingIndicator } from "@/lib/use-sliding-indicator";
import {
  dismissStarPrompt,
  markStarPromptStarred,
  useStarPromptStatus,
} from "@/lib/use-star-prompt";
import { cn, formatStarCount } from "@/lib/utils";

export type SlotComponent =
  | ComponentType<{ className?: string; children: ReactNode }>
  | "h2"
  | "p";

export type LibraryPosition = { top: number; left: number; selectedId: string | null };

export type StarPromptVerbKey =
  | "svg"
  | "svg-copied"
  | "png"
  | "copied"
  | "pack-svg"
  | "pack-png";

const flipSpring = { type: "spring", stiffness: 420, damping: 24, mass: 0.55 } as const;

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-background px-1.5 font-sans text-[10px] font-medium text-muted-foreground shadow-[0_1px_0_rgba(0,0,0,0.06)] ring-1 ring-inset ring-foreground/10",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

export function IconAction({
  label,
  onClick,
  children,
  pressed,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  pressed?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          aria-pressed={pressed}
          className={cn(
            "relative flex size-8 items-center justify-center rounded-full text-muted-foreground outline-none micro-transition hover:bg-background/85 hover:text-foreground hover:shadow-[0_1px_2px_rgba(0,0,0,0.06)] active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring",
            pressed &&
              "bg-background text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(24,23,21,0.12)] ring-1 ring-inset ring-foreground/[0.08]",
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent><p>{label}</p></TooltipContent>
    </Tooltip>
  );
}

export function MiniPaletteBar({
  paletteId,
  onSelect,
  className,
}: {
  paletteId: PaletteId;
  onSelect: (id: PaletteId) => void;
  className?: string;
}) {
  const locale = useLocale();
  const messages = getMessages(locale);
  const reduceMotion = useReducedMotion();
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { containerRef, indicatorRef, registerItem } = useSlidingIndicator(paletteId, reduceMotion);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = paletteOptions.findIndex((item) => item.id === paletteId);
    let next: number;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = current + 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = current - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = paletteOptions.length - 1;
    else return;
    event.preventDefault();
    const index = (next + paletteOptions.length) % paletteOptions.length;
    onSelect(paletteOptions[index].id);
    buttonRefs.current[index]?.focus();
  }

  return (
    <div
      ref={containerRef}
      role="radiogroup"
      aria-label={messages.detail.previewPaletteAriaLabel}
      onKeyDown={handleKeyDown}
      data-vaul-no-drag=""
      className={cn(
        "relative inline-flex w-full items-center justify-between gap-0.5 rounded-full bg-muted/50 p-1 ring-1 ring-inset ring-foreground/[0.08] sm:w-fit sm:justify-start",
        className,
      )}
    >
      <span
        ref={indicatorRef}
        aria-hidden
        style={{ opacity: 0 }}
        className="pointer-events-none absolute left-0 top-0 rounded-full bg-background shadow-[0_1px_2px_rgba(0,0,0,0.08)] ring-[1.5px] ring-foreground/80"
      />
      {paletteOptions.map((option: PaletteOption, index) => {
        const isSelected = paletteId === option.id;
        const label = messages.palettes[option.id];
        const bindItem = registerItem(option.id);
        return (
          <button
            key={option.id}
            ref={(node) => {
              buttonRefs.current[index] = node;
              bindItem(node);
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            aria-label={label}
            title={label}
            onClick={() => onSelect(option.id)}
            className="relative flex size-7 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-6"
          >
            <span
              aria-hidden
              data-ink={option.kind === "ink" ? "" : undefined}
              style={
                option.kind === "mix"
                  ? { background: MIX_GRADIENT }
                  : option.kind === "swatch"
                    ? { backgroundColor: option.hex }
                    : undefined
              }
              className={cn(
                "relative block size-4 rounded-full ring-1 ring-inset ring-black/15 transition-transform duration-150 hover:scale-110 sm:size-3.5",
                option.kind === "ink" && "bg-[color:var(--scribble-ink)]",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

function resolveStarPromptVerb(
  key: StarPromptVerbKey | null,
  messages: ReturnType<typeof getMessages>,
): string | null {
  switch (key) {
    case "svg": return messages.detail.svgSavedVerb;
    case "svg-copied": return messages.detail.svgCopiedVerb;
    case "png": return messages.detail.pngSavedVerb;
    case "copied": return messages.detail.copiedVerb;
    case "pack-svg": return messages.library.pack.packSavedVerb("svg");
    case "pack-png": return messages.library.pack.packSavedVerb("png");
    default: return null;
  }
}

export function useStarPromptTray() {
  const status = useStarPromptStatus();
  const [verbKey, setVerbKey] = useState<StarPromptVerbKey | null>(null);
  const [seq, setSeq] = useState(0);
  const [justStarred, setJustStarred] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  return {
    show: (status === "pending" && verbKey !== null) || justStarred,
    verbKey,
    seq,
    justStarred,
    reveal(key: StarPromptVerbKey) {
      if (status !== "pending") return;
      setVerbKey(key);
      setSeq((s) => s + 1);
    },
    onStar() {
      markStarPromptStarred();
      setJustStarred(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setJustStarred(false);
        setVerbKey(null);
        timerRef.current = null;
      }, 1500);
    },
    onDismiss() {
      dismissStarPrompt();
      setVerbKey(null);
    },
  };
}

function StarTrayButton({ stars, onClick }: { stars: number | null; onClick: () => void }) {
  const locale = useLocale();
  const messages = getMessages(locale);
  const reduceMotion = useReducedMotion();
  const [flipped, setFlipped] = useState(false);

  return (
    <a
      href={siteConfig.github}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      onPointerEnter={() => setFlipped(true)}
      onPointerLeave={() => setFlipped(false)}
      onFocus={() => setFlipped(true)}
      onBlur={() => setFlipped(false)}
      aria-label={messages.topBar.starAriaLabel(stars)}
      className={cn(
        "group inline-flex h-7 items-center gap-1.5 rounded-full bg-background pl-2 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-inset ring-foreground/[0.09] outline-none micro-transition hover:ring-foreground/20 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring",
        stars !== null ? "pr-1" : "pr-2.5",
      )}
    >
      <span aria-hidden className="relative flex size-[18px] shrink-0 items-center justify-center [perspective:260px]">
        {reduceMotion ? (
          flipped ? (
            <Image src="/library/starfish/sticker.svg" alt="" width={18} height={18} unoptimized draggable={false} className="size-[18px] -rotate-6" />
          ) : (
            <GitHubLogo className="size-3.5 text-foreground" />
          )
        ) : (
          <m.span
            animate={{ rotateY: flipped ? 180 : 0, scale: flipped ? 1.1 : 1 }}
            transition={flipSpring}
            className="relative flex size-full items-center justify-center [transform-style:preserve-3d]"
          >
            <span className="absolute inset-0 flex items-center justify-center [backface-visibility:hidden]">
              <GitHubLogo className="size-3.5 text-foreground" />
            </span>
            <span className="absolute inset-0 flex items-center justify-center [backface-visibility:hidden] [transform:rotateY(180deg)]">
              <Image src="/library/starfish/sticker.svg" alt="" width={18} height={18} unoptimized draggable={false} className="size-[18px] -rotate-6" />
            </span>
          </m.span>
        )}
      </span>
      <span>{messages.library.starPrompt.starButton}</span>
      {stars !== null ? (
        <span className="inline-flex h-5 items-center rounded-full bg-muted px-1.5 font-mono text-[11px] tabular-nums text-muted-foreground transition-colors duration-150 group-hover:text-foreground">
          {formatStarCount(stars, locale)}
        </span>
      ) : null}
    </a>
  );
}

export function StarPromptTray({
  tray,
  stars,
  trayKey,
  className,
}: {
  tray: ReturnType<typeof useStarPromptTray>;
  stars: number | null;
  trayKey: string;
  className?: string;
}) {
  const locale = useLocale();
  const messages = getMessages(locale);
  const copy = messages.library.starPrompt;
  const reduceMotion = useReducedMotion();
  const verb = resolveStarPromptVerb(tray.verbKey, messages);

  return (
    <AnimatePresence initial={false}>
      {tray.show ? (
        <m.div
          key={trayKey}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="shrink-0 overflow-hidden"
        >
          <div
            role="status"
            aria-live="polite"
            className={cn("mt-1 flex items-center justify-between gap-2 border-t border-foreground/[0.07] px-2 pb-0.5 pt-2", className)}
          >
            <div className="flex min-w-0 items-center gap-2">
              <m.span
                key={tray.seq}
                aria-hidden
                initial={reduceMotion ? false : { rotate: -6, scale: 0.88 }}
                animate={reduceMotion ? { rotate: -6, scale: 1 } : { rotate: [-6, -18, 10, -10, -6], scale: [0.9, 1.12, 1.08, 1.02, 1] }}
                transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                className="flex size-5 shrink-0 items-center justify-center"
              >
                <Image src="/library/starfish/sticker.svg" alt="" width={20} height={20} unoptimized draggable={false} className="size-5" />
              </m.span>
              <span className="truncate text-xs text-muted-foreground">
                {tray.justStarred ? (
                  <span className="font-medium text-foreground">{copy.thanks}</span>
                ) : (
                  <>
                    <span className="font-medium text-foreground">{verb}</span>{" "}
                    <span>{copy.enjoying}</span>
                  </>
                )}
              </span>
            </div>
            {!tray.justStarred ? (
              <div className="flex shrink-0 items-center gap-1">
                <StarTrayButton stars={stars} onClick={tray.onStar} />
                <button
                  type="button"
                  onClick={tray.onDismiss}
                  aria-label={copy.dismissAriaLabel}
                  className="flex size-7 items-center justify-center rounded-full text-muted-foreground outline-none micro-transition hover:bg-background/85 hover:text-foreground active:scale-[0.92] focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-3" />
                </button>
              </div>
            ) : null}
          </div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
