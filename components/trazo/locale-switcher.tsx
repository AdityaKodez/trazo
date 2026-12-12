"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useReducedMotion } from "motion/react";

import {
  CHROME_DARK_PILL_ACTIVE,
  CHROME_LIGHT_BUTTON,
  CHROME_LIGHT_SURFACE,
  CHROME_POPOVER_SURFACE,
  CHROME_RECESSED_CHANNEL,
} from "@/components/trazo/chrome-surfaces";
import { Check, Languages } from "@/components/trazo/icons";
import { useIsMobile } from "@/components/trazo/overlay-layout";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getMessages } from "@/config/i18n/messages";
import {
  findLocaleOption,
  LOCALE_OPTIONS,
  preloadLocale,
  useLocale,
  useUrgentLocale,
  writeLocale,
  type Locale,
} from "@/lib/use-locale";
import { useSlidingIndicator } from "@/lib/use-sliding-indicator";
import { cn } from "@/lib/utils";

function preloadOtherLocales(activeLocale: Locale) {
  for (const option of LOCALE_OPTIONS) {
    if (option.id !== activeLocale) void preloadLocale(option.id);
  }
}

function nextIndexForKey(key: string, current: number, length: number): number | null {
  if (key === "ArrowRight" || key === "ArrowDown") return (current + 1) % length;
  if (key === "ArrowLeft" || key === "ArrowUp") return (current - 1 + length) % length;
  if (key === "Home") return 0;
  if (key === "End") return length - 1;
  return null;
}

function MobileLocaleSwitcher({ className }: { className?: string }) {
  const locale = useUrgentLocale();
  const committedLocale = useLocale();
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(() =>
    Math.max(0, LOCALE_OPTIONS.findIndex((item) => item.id === locale)),
  );
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pendingFrameRef = useRef<number | null>(null);
  const t = getMessages(committedLocale).topBar;
  const activeOption = findLocaleOption(locale);

  useEffect(() => () => {
    if (pendingFrameRef.current !== null) window.cancelAnimationFrame(pendingFrameRef.current);
  }, []);

  function pick(next: Locale) {
    setOpen(false);
    if (next === locale) return;
    void preloadLocale(next);
    if (pendingFrameRef.current !== null) window.cancelAnimationFrame(pendingFrameRef.current);
    pendingFrameRef.current = window.requestAnimationFrame(() => {
      pendingFrameRef.current = null;
      writeLocale(next);
    });
  }

  function handleListKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const domIdx = optionRefs.current.findIndex((el) => el === document.activeElement);
    const current = domIdx >= 0 ? domIdx : Math.max(0, LOCALE_OPTIONS.findIndex((i) => i.id === locale));
    const nextIdx = nextIndexForKey(event.key, current, LOCALE_OPTIONS.length);
    if (nextIdx === null) return;
    event.preventDefault();
    setFocusedIndex(nextIdx);
    void preloadLocale(LOCALE_OPTIONS[nextIdx].id);
    optionRefs.current[nextIdx]?.focus();
  }

  return (
    <div className={cn("pointer-events-auto flex items-center sm:hidden", className)} data-no-pan="">
      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          if (nextOpen) {
            preloadOtherLocales(locale);
            setFocusedIndex(Math.max(0, LOCALE_OPTIONS.findIndex((i) => i.id === locale)));
          }
          setOpen(nextOpen);
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            onPointerEnter={() => preloadOtherLocales(locale)}
            onFocus={() => preloadOtherLocales(locale)}
            aria-label={`${t.languageMenuAriaLabel} (${activeOption.nativeLabel})`}
            className={cn(
              CHROME_LIGHT_BUTTON,
              "flex h-10 min-w-[5rem] items-center justify-center gap-1.5 px-3 text-xs font-medium text-foreground data-[state=open]:translate-y-[0.5px]",
            )}
          >
            <Languages className="size-3.5 shrink-0 text-muted-foreground" />
            <span lang={activeOption.id} className="inline-block min-w-[2.5em] whitespace-nowrap text-center leading-none">
              {activeOption.shortLabel}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent side="bottom" align="end" sideOffset={10} collisionPadding={12} data-no-pan="" className={cn(CHROME_POPOVER_SURFACE, "w-[172px] max-w-[calc(100vw-1.5rem)] gap-1 rounded-[20px] p-1.5")}>
          <div role="radiogroup" aria-label={t.languageMenuAriaLabel} onKeyDown={handleListKeyDown} className="flex flex-col gap-0.5">
            {LOCALE_OPTIONS.map((option, index) => {
              const isSelected = option.id === locale;
              return (
                <button
                  key={option.id}
                  ref={(node) => { optionRefs.current[index] = node; }}
                  type="button"
                  role="radio"
                  lang={option.id}
                  aria-checked={isSelected}
                  tabIndex={index === focusedIndex ? 0 : -1}
                  onPointerEnter={() => void preloadLocale(option.id)}
                  onFocus={() => { setFocusedIndex(index); void preloadLocale(option.id); }}
                  onClick={() => pick(option.id)}
                  className={cn(
                    "flex min-h-[38px] w-full items-center justify-between gap-2 rounded-[14px] px-3 py-2 text-left text-[13px] font-medium outline-none transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
                    isSelected ? "bg-foreground text-background shadow-2xs" : "text-foreground/85 hover:bg-foreground/[0.05] hover:text-foreground",
                  )}
                >
                  <span className="truncate">{option.nativeLabel}</span>
                  {isSelected ? <Check className="size-3.5 shrink-0 text-background" /> : null}
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function DesktopLocaleSwitcher({ className }: { className?: string }) {
  const locale = useUrgentLocale();
  const committedLocale = useLocale();
  const reduceMotion = useReducedMotion();
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [openTooltipId, setOpenTooltipId] = useState<Locale | null>(null);
  const t = getMessages(committedLocale).topBar;
  const { containerRef, indicatorRef, registerItem } = useSlidingIndicator(locale, reduceMotion);

  function select(next: Locale, focusIndex?: number) {
    setOpenTooltipId(null);
    writeLocale(next);
    if (focusIndex !== undefined) buttonRefs.current[focusIndex]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const nextIdx = nextIndexForKey(event.key, LOCALE_OPTIONS.findIndex((i) => i.id === locale), LOCALE_OPTIONS.length);
    if (nextIdx === null) return;
    event.preventDefault();
    select(LOCALE_OPTIONS[nextIdx].id, nextIdx);
  }

  return (
    <div data-no-pan="" className={cn(CHROME_LIGHT_SURFACE, "pointer-events-auto hidden h-11 items-center p-1 sm:flex", className)}>
      <div
        ref={containerRef}
        role="radiogroup"
        aria-label={t.languageMenuAriaLabel}
        onKeyDown={handleKeyDown}
        className={cn(CHROME_RECESSED_CHANNEL, "relative flex h-full items-center gap-0.5 p-[2px]")}
      >
        <span
          ref={indicatorRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className={cn("pointer-events-none absolute left-0 top-0 rounded-full", CHROME_DARK_PILL_ACTIVE)}
        />
        {LOCALE_OPTIONS.map((option, index) => {
          const isSelected = option.id === locale;
          const bindItem = registerItem(option.id);
          return (
            <Tooltip
              key={option.id}
              delayDuration={300}
              open={!isSelected && openTooltipId === option.id}
              onOpenChange={(nextOpen) => {
                setOpenTooltipId((prev) => (nextOpen && !isSelected ? option.id : prev === option.id ? null : prev));
              }}
            >
              <TooltipTrigger asChild>
                <button
                  ref={(node) => {
                    buttonRefs.current[index] = node;
                    bindItem(node);
                  }}
                  type="button"
                  role="radio"
                  lang={option.id}
                  aria-checked={isSelected}
                  aria-label={option.nativeLabel}
                  tabIndex={isSelected ? 0 : -1}
                  onPointerEnter={() => void preloadLocale(option.id)}
                  onFocus={() => void preloadLocale(option.id)}
                  onClick={() => select(option.id)}
                  className={cn(
                    "relative flex h-8 min-w-[50px] items-center justify-center rounded-full px-2.5 text-xs font-medium outline-none transition-colors duration-200 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected ? "text-background" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="relative z-10 whitespace-nowrap leading-none">{option.shortLabel}</span>
                </button>
              </TooltipTrigger>
              {!isSelected ? (
                <TooltipContent side="bottom" align="center"><p>{option.nativeLabel}</p></TooltipContent>
              ) : null}
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}

export function LocaleSwitcher({ className }: { className?: string }) {
  return useIsMobile() ? <MobileLocaleSwitcher className={className} /> : <DesktopLocaleSwitcher className={className} />;
}
