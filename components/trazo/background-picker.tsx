"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { m, useReducedMotion } from "motion/react";

import {
  CHROME_LIGHT_BUTTON,
  CHROME_POPOVER_SURFACE,
} from "@/components/trazo/chrome-surfaces";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { backgroundOptions, findBackgroundOption, type BackgroundId } from "@/config/background";
import { getMessages } from "@/config/i18n/messages";
import { setCanvasBackground, useCanvasBackground } from "@/lib/use-canvas-background";
import { useLocale } from "@/lib/use-locale";
import { cn } from "@/lib/utils";

const enterSpring = { type: "spring", stiffness: 520, damping: 34, mass: 0.6 } as const;

export function BackgroundPicker() {
  const storedBackgroundId = useCanvasBackground();
  const locale = useLocale();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(() =>
    Math.max(0, backgroundOptions.findIndex((item) => item.id === "default")),
  );
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduceMotion = useReducedMotion();
  const backgroundId = mounted ? storedBackgroundId : "default";
  const t = getMessages(locale);
  const active = findBackgroundOption(backgroundId);
  const activeLabel = t.background[active.id as BackgroundId];

  useEffect(() => {
    setMounted(true);
  }, []);

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      const selectedIndex = backgroundOptions.findIndex((item) => item.id === backgroundId);
      setFocusedIndex(selectedIndex >= 0 ? selectedIndex : 0);
    }
    setOpen(nextOpen);
  }

  function selectBackground(index: number, closePopover: boolean) {
    const option = backgroundOptions[index];
    setFocusedIndex(index);
    setCanvasBackground(option.id);
    if (closePopover) {
      setOpen(false);
    }
  }

  function handleListKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const activeEl = document.activeElement;
    const focusedDomIndex = optionRefs.current.findIndex((el) => el === activeEl);
    const current =
      focusedDomIndex >= 0
        ? focusedDomIndex
        : Math.max(0, backgroundOptions.findIndex((item) => item.id === backgroundId));
    let nextIndex: number;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (current + 1) % backgroundOptions.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (current - 1 + backgroundOptions.length) % backgroundOptions.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = backgroundOptions.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    selectBackground(nextIndex, false);
    optionRefs.current[nextIndex]?.focus();
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={t.topBar.backgroundOptionAriaLabel(activeLabel)}
              className={cn(
                CHROME_LIGHT_BUTTON,
                "pointer-events-auto flex size-10 items-center justify-center text-foreground sm:size-11",
              )}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[18px]" aria-hidden="true">
                <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
                <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.5-.7 1.5-1.5 0-.4-.1-.7-.4-1-.3-.3-.4-.6-.4-1 0-.8.7-1.5 1.5-1.5H16c3.3 0 6-2.7 6-6 0-5-4.5-9-10-9Z" />
              </svg>
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          <p>{t.topBar.backgroundTooltip}</p>
        </TooltipContent>
      </Tooltip>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={10}
        data-no-pan=""
        className={cn(
          CHROME_POPOVER_SURFACE,
          "w-[220px] gap-2 rounded-[20px] p-2.5",
        )}
      >
        <div className="px-1 pt-0.5 text-xs font-medium text-foreground">
          {t.topBar.backgroundMenuAriaLabel}
        </div>
        <div
          role="radiogroup"
          aria-label={t.topBar.backgroundMenuAriaLabel}
          onKeyDown={handleListKeyDown}
          className="grid grid-cols-4 gap-1.5"
        >
          {backgroundOptions.map((option, index) => {
            const isSelected = option.id === backgroundId;
            const label = t.background[option.id];
            return (
              <button
                key={option.id}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={label}
                title={label}
                tabIndex={index === focusedIndex ? 0 : -1}
                onFocus={() => setFocusedIndex(index)}
                onClick={() => selectBackground(index, true)}
                className="relative flex aspect-square items-center justify-center rounded-full outline-none micro-transition hover:scale-105 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring"
              >
                {isSelected ? (
                  <m.span
                    aria-hidden
                    layoutId="background-swatch-selection"
                    transition={reduceMotion ? { duration: 0 } : enterSpring}
                    className="absolute inset-0 rounded-full ring-2 ring-foreground ring-offset-2 ring-offset-popover"
                  />
                ) : null}
                <span
                  aria-hidden
                  style={{ backgroundColor: option.color }}
                  className={cn(
                    "block size-7 rounded-full shadow-[inset_0_1px_2px_rgba(255,255,255,0.35),inset_0_-1px_2px_rgba(0,0,0,0.12),0_1px_2px_rgba(0,0,0,0.12)] ring-1 ring-inset ring-black/10",
                    option.id === "dark" && "ring-white/15",
                    option.id === "default" && "bg-[linear-gradient(135deg,#eef6fc_0%,#ffffff_100%)]",
                  )}
                />
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
