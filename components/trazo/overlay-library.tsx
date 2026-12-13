"use client";

import Image from "next/image";
import {
  memo,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
} from "react";
import { m, useReducedMotion } from "motion/react";
import type { StickerCategory, StickerDef, StickerMeta } from "trazo/core";
import {
  findStickerMeta,
  STICKER_CATEGORY_COUNTS,
  STICKER_COUNT,
  trazoCatalogMeta,
} from "trazo/meta";
import { Sticker } from "trazo/scribble";

import { Check, X } from "@/components/trazo/icons";
import {
  ArrowLeft,
  Bookmark,
  BookmarkFilled,
  ChevronDown,
  Download,
  ImageDown,
  Link,
  Palette,
  Pencil,
  Search,
} from "@/components/trazo/overlay-icons";
import {
  IconAction,
  Kbd,
  MiniPaletteBar,
  StarPromptTray,
  useStarPromptTray,
  type LibraryPosition,
  type SlotComponent,
} from "@/components/trazo/overlay-shared";
import { SavedCollectionToolbar } from "@/components/trazo/saved-collection-toolbar";
import {
  useTrazoActions,
  useTrazoCanvasState,
  useTrazoOverlayState,
  type CategoryFilter,
} from "@/components/trazo/trazo-experience";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { findCanvasPlacement } from "@/config/canvas";
import { getMessages } from "@/config/i18n/messages";
import { scoreStickerSearch } from "@/config/i18n/sticker-search";
import { getLocalizedStickerName } from "@/config/i18n/stickers";
import {
  findPaletteOption,
  MIX_GRADIENT,
  resolveDisplayColor,
  resolveStickerColor,
  type PaletteId,
} from "@/config/palette";
import type { StickerExportFormat } from "@/lib/sticker-export";
import {
  getLoadedSticker,
  loadCategories,
  useStickerLoaderVersion,
} from "@/lib/sticker-loader";
import { useCopy } from "@/lib/use-copy";
import { useLocale } from "@/lib/use-locale";
import { useModKey } from "@/lib/use-mod-key";
import {
  createCollectionUrl,
  setBookmarkPalette,
  toggleSavedSticker,
  useSavedStickers,
} from "@/lib/use-saved-stickers";
import { useSlidingIndicator } from "@/lib/use-sliding-indicator";
import { cn } from "@/lib/utils";

const SAVED_BOOKMARK_ICON_SRC = "/ui-icons/saved-bookmark.svg";
const bookmarkHeaderStickerClass =
  "size-[34px] shrink-0 select-none drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.08)] odd:-rotate-12 even:-translate-y-0.5 even:rotate-6 sm:size-[42px]";
const LISTBOX_ID = "trazo-sticker-listbox";
const INITIAL_LIBRARY_TILES = 24;

const CATEGORY_TABS: readonly { id: CategoryFilter; iconId: string }[] = [
  { id: "all", iconId: "solid-star" },
  { id: "winter", iconId: "snowflake" },
  { id: "retro-tech", iconId: "crt-monitor" },
  { id: "sports", iconId: "football" },
  { id: "music", iconId: "music-notes" },
  { id: "games", iconId: "game-coin" },
  { id: "ocean", iconId: "dolphin" },
  { id: "arrows", iconId: "loop-arrow-orange" },
  { id: "nature", iconId: "flower-red" },
  { id: "hearts", iconId: "heart-burst" },
  { id: "symbols", iconId: "lightning-bolt" },
  { id: "cats", iconId: "hugging-cats" },
  { id: "characters", iconId: "little-green-alien" },
  { id: "school", iconId: "yellow-pencil" },
  { id: "food", iconId: "pizza" },
] as const;

const CATEGORY_COUNTS: Readonly<Record<CategoryFilter, number>> = {
  all: STICKER_COUNT,
  ...STICKER_CATEGORY_COUNTS,
};

const optionId = (listboxId: string, id: string) => `${listboxId}-${id}`;
const preloadDetailChunk = () => { void import("@/components/trazo/overlay-detail").catch(console.error); };
const preloadSkillChunk = () => { void import("@/components/trazo/overlay-skill").catch(console.error); };

function loadVisibleStickerArt(ids: Iterable<string>) {
  const categories = new Set<StickerCategory>();
  for (const id of ids) {
    const category = findStickerMeta(id)?.category;
    if (category) categories.add(category);
  }
  if (categories.size > 0) void loadCategories(categories).catch(console.error);
}

// Lazy-loads the 36 KB keyboard-mash detector ONLY when a search actually hits 0 results.
let mashDetectorPromise: Promise<(query: string) => boolean> | null = null;
let cachedMashDetector: ((query: string) => boolean) | null = null;

function useKeyboardMashCheck(query: string, active: boolean): boolean {
  const [, setReady] = useState(false);

  useEffect(() => {
    if (!active || cachedMashDetector || query.trim().length < 3) return;
    let cancelled = false;
    mashDetectorPromise ??= import("@/config/i18n/keyboard-mash").then(
      (mod) => (cachedMashDetector = mod.isStickerSearchKeyboardMash),
    );
    void mashDetectorPromise.then(() => { if (!cancelled) setReady(true); });
    return () => { cancelled = true; };
  }, [active, query]);

  return active && cachedMashDetector ? cachedMashDetector(query) : false;
}

function TileBookmarkButton({ id, displayName, isSaved, isActive }: { id: string; displayName: string; isSaved: boolean; isActive: boolean }) {
  const t = getMessages(useLocale()).library.bookmarks;
  const label = isSaved ? t.remove(displayName) : t.save(displayName);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          tabIndex={isActive ? 0 : -1}
          onClick={(e) => { e.stopPropagation(); toggleSavedSticker(id); }}
          aria-label={label}
          aria-pressed={isSaved}
          className={cn(
            "absolute right-0.5 top-0.5 flex size-8 items-center justify-center rounded-full outline-none micro-transition hover:bg-background hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96]",
            isSaved ? "text-foreground" : "text-foreground/45",
            !isSaved && !isActive && "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
          )}
        >
          {isSaved ? <BookmarkFilled className="size-4" /> : <Bookmark className="size-4" />}
        </button>
      </TooltipTrigger>
      <TooltipContent><p>{label}</p></TooltipContent>
    </Tooltip>
  );
}

const LibraryTile = memo(function LibraryTile({
  listboxId, item, def, isActive, color, reduceMotion, onHover, onOpen, isSaved, showBookmark,
}: {
  listboxId: string; item: StickerMeta; def: StickerDef | undefined; isActive: boolean;
  color: string | undefined; reduceMotion: boolean | null;
  onHover: (id: string) => void; onOpen: (id: string) => void; isSaved: boolean; showBookmark: boolean;
}) {
  const displayName = getLocalizedStickerName(item, useLocale());
  const artClass = cn("transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]", isActive && !reduceMotion && "-rotate-6 scale-110");

  return (
    <div data-sticker-id={item.id} className="library-tile group relative [content-visibility:auto] [contain-intrinsic-size:auto_108px]">
      <div
        id={optionId(listboxId, item.id)}
        role="option"
        aria-selected={isActive}
        onPointerMove={(e) => { if (e.pointerType !== "touch") { onHover(item.id); preloadDetailChunk(); } }}
        onClick={() => onOpen(item.id)}
        className="relative flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl px-2 pb-2.5 pt-3.5"
      >
        {isActive ? <span aria-hidden className="absolute inset-0 rounded-2xl bg-muted/80 ring-1 ring-inset ring-foreground/[0.06]" /> : null}
        <span className="relative flex size-14 items-center justify-center">
          {color ? (
            def ? <Sticker def={def} size={48} color={color} className={artClass} /> : <span aria-hidden className="size-10 rounded-xl bg-muted/70" />
          ) : (
            <Image src={`/library/${item.id}/sticker.svg`} alt="" width={48} height={48} unoptimized loading="lazy" draggable={false} className={cn("size-12", artClass)} />
          )}
        </span>
        <span className={cn("relative w-full truncate text-center text-[11px] font-medium transition-colors duration-150", isActive ? "text-foreground" : "text-muted-foreground")}>
          {displayName}
        </span>
      </div>
      {showBookmark ? <TileBookmarkButton id={item.id} displayName={displayName} isSaved={isSaved} isActive={isActive} /> : null}
    </div>
  );
});

function PackStatusLabel({ status, format, progress, savedCollection, count, t }: {
  status: "idle" | "zipping" | "saved" | "error"; format: StickerExportFormat;
  progress: { completed: number; total: number }; savedCollection: boolean; count: number;
  t: ReturnType<typeof getMessages>["library"]["pack"];
}) {
  if (status === "zipping") {
    return (
      <>
        <span aria-hidden="true" className="size-3 shrink-0 animate-spin rounded-full border-[1.75px] border-current/25 border-t-current" />
        <span className="tabular-nums">{format === "png" && progress.total > 0 ? `${progress.completed}/${progress.total}` : t.zipping}</span>
      </>
    );
  }
  if (status === "saved") return <><Check className="size-3.5 shrink-0 text-success" /><span>{t.saved}</span></>;
  if (status === "error") return <><X className="size-3.5 shrink-0 text-destructive" /><span>{t.failed}</span></>;
  const PrimaryIcon = format === "svg" ? Download : ImageDown;
  return (
    <>
      <PrimaryIcon className="size-3.5 shrink-0" />
      <span>{savedCollection ? "SVG" : format === "svg" ? t.svgZipButton : t.pngZipButton}</span>
      {savedCollection ? null : <span className="font-mono text-[10px] tabular-nums text-muted-foreground">{count}</span>}
    </>
  );
}

function PackDownloadButton({
  stickers, activeCategory, searchQuery, paletteId, isMobile, onDownloaded, savedCollection = false,
}: {
  stickers: readonly StickerMeta[]; activeCategory: CategoryFilter; searchQuery: string;
  paletteId: PaletteId; isMobile: boolean; onDownloaded: (format: StickerExportFormat) => void; savedCollection?: boolean;
}) {
  const messages = getMessages(useLocale());
  const t = messages.library.pack;
  const [format, setFormat] = useState<StickerExportFormat>("svg");
  const [menuOpen, setMenuOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "zipping" | "saved" | "error">("idle");
  const [progress, setProgress] = useState({ completed: 0, total: 0 });
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => () => { if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current); }, []);

  const count = stickers.length;
  const isDisabled = count === 0 || status === "zipping";
  const hasSearch = searchQuery.trim().length > 0;
  const scopeSlug = savedCollection ? "saved" : hasSearch ? "selection" : activeCategory;
  const scopeLabel = savedCollection
    ? messages.library.bookmarks.count(count)
    : hasSearch ? t.matchesScope(count)
      : activeCategory === "all" ? t.allStickersScope(count)
        : t.categoryScope(messages.categories[activeCategory], count);
  const activePalette = findPaletteOption(paletteId);
  const tooltipLabel = count === 0 ? t.noMatchesTooltip : t.downloadTooltip(scopeLabel, format);
  const formatOptions: readonly { id: StickerExportFormat; label: string; description: string; icon: ComponentType<{ className?: string }> }[] = [
    { id: "svg", label: t.svgPackLabel, description: t.svgPackDescription, icon: Download },
    { id: "png", label: t.pngPackLabel, description: t.pngPackDescription, icon: ImageDown },
  ];

  async function runDownload(selectedFormat: StickerExportFormat) {
    if (isDisabled) return;
    setMenuOpen(false);
    setStatus("zipping");
    setProgress({ completed: 0, total: count });
    if (resetTimerRef.current !== null) { window.clearTimeout(resetTimerRef.current); resetTimerRef.current = null; }
    try {
      const [, { downloadStickerPackZip }] = await Promise.all([
        loadCategories(new Set(stickers.map((i) => i.category))),
        import("@/lib/sticker-export"),
      ]);
      const defs = stickers.map((s) => getLoadedSticker(s.id)).filter((d): d is StickerDef => Boolean(d));
      if (defs.length !== stickers.length) throw new Error("Stickers failed to load");
      await downloadStickerPackZip({
        stickers: defs, format: selectedFormat, color: resolveStickerColor(paletteId),
        paletteId, scope: scopeSlug, onProgress: (completed, total) => setProgress({ completed, total }),
      });
      setStatus("saved");
      onDownloaded(selectedFormat);
      resetTimerRef.current = window.setTimeout(() => { setStatus("idle"); resetTimerRef.current = null; }, 1800);
    } catch {
      setStatus("error");
      resetTimerRef.current = window.setTimeout(() => { setStatus("idle"); resetTimerRef.current = null; }, 2400);
    }
  }

  return (
    <Popover open={menuOpen} onOpenChange={setMenuOpen}>
      <div
        role="group"
        aria-label={t.groupAriaLabel}
        data-vaul-no-drag=""
        className={cn(
          "inline-flex shrink-0 items-center overflow-hidden rounded-full",
          savedCollection ? "h-8 bg-white text-xs text-black" : "bg-background text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-inset ring-foreground/[0.09]",
          !savedCollection && (isMobile ? "h-8 text-xs" : "-my-1 h-7 text-[11px]"),
        )}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              disabled={isDisabled}
              onClick={() => void runDownload(format)}
              aria-label={tooltipLabel}
              className={cn("inline-flex h-full items-center gap-1.5 pl-2.5 pr-2 font-medium outline-none micro-transition active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50", savedCollection ? "focus-visible:ring-black" : "hover:bg-muted/80 focus-visible:ring-ring")}
            >
              <PackStatusLabel status={status} format={format} progress={progress} savedCollection={savedCollection} count={count} t={t} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top"><p>{tooltipLabel}</p></TooltipContent>
        </Tooltip>
        {savedCollection ? null : (
          <>
            <span aria-hidden="true" className="h-3.5 w-px shrink-0 bg-foreground/12" />
            <PopoverTrigger asChild>
              <button type="button" disabled={isDisabled} aria-label={t.chooseFormatAriaLabel} aria-expanded={menuOpen} className="flex h-full items-center justify-center px-1.5 text-muted-foreground outline-none micro-transition hover:bg-muted/80 hover:text-foreground active:scale-[0.94] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50">
                <ChevronDown className={cn("size-3.5 transition-transform duration-150", menuOpen && "rotate-180")} />
              </button>
            </PopoverTrigger>
          </>
        )}
      </div>
      <PopoverContent side="top" align="end" sideOffset={8} data-vaul-no-drag="" className="z-[60] w-60 gap-1 rounded-2xl p-1.5">
        <div className="flex items-center justify-between gap-2 px-2 pb-1 pt-0.5 text-[11px] text-muted-foreground">
          <span className="truncate font-medium text-foreground/85">{scopeLabel}</span>
          <span className="inline-flex shrink-0 items-center gap-1.5">
            <span aria-hidden="true" style={activePalette.kind === "mix" ? { background: MIX_GRADIENT } : activePalette.kind === "swatch" ? { backgroundColor: activePalette.hex } : undefined} className={cn("block size-2.5 rounded-full ring-1 ring-inset ring-black/15", activePalette.kind === "ink" && "bg-[color:var(--scribble-ink)]")} />
            <span className="truncate">{activePalette.kind === "mix" ? t.originalColorLabel : messages.palettes[activePalette.id]}</span>
          </span>
        </div>
        <div role="menu" aria-label={t.menuAriaLabel} className="flex flex-col gap-0.5">
          {formatOptions.map((option) => {
            const Icon = option.icon;
            const isSelected = format === option.id;
            return (
              <button key={option.id} type="button" role="menuitemradio" aria-checked={isSelected} onClick={() => { setFormat(option.id); void runDownload(option.id); }} className={cn("flex w-full items-center justify-between gap-2 rounded-xl px-2 py-2 text-left outline-none micro-transition hover:bg-muted/85 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring", isSelected && "bg-muted/60")}>
                <span className="flex min-w-0 items-center gap-2">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-background text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-inset ring-foreground/[0.08]"><Icon className="size-3.5" /></span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-foreground">{option.label}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{option.description}</span>
                  </span>
                </span>
                {isSelected ? <Check className="size-3.5 shrink-0 text-foreground" /> : null}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function LibraryCategoryTabs({ activeCategory, tileColor, reduceMotion, onSelect, tabsRef, tabsInnerRef, tabIndicatorRef, registerTab }: {
  activeCategory: CategoryFilter; tileColor: string | undefined; reduceMotion: boolean | null;
  onSelect: (cat: CategoryFilter, button: HTMLButtonElement) => void;
  tabsRef: React.RefObject<HTMLDivElement | null>; tabsInnerRef: React.RefObject<HTMLDivElement | null>;
  tabIndicatorRef: React.RefObject<HTMLSpanElement | null>; registerTab: (key: string | number) => (el: HTMLElement | null) => void;
}) {
  const messages = getMessages(useLocale());
  return (
    <div
      ref={tabsRef}
      aria-label={messages.library.categoriesAriaLabel}
      role="group"
      data-vaul-no-drag=""
      onWheel={(e) => { if (e.currentTarget.scrollWidth > e.currentTarget.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) e.currentTarget.scrollLeft += e.deltaY; }}
      className="shrink-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div ref={tabsInnerRef} className="relative flex w-max items-center gap-1 px-2.5 py-2.5 sm:px-3.5">
        <span ref={tabIndicatorRef} aria-hidden style={{ opacity: 0 }} className="pointer-events-none absolute left-0 top-0 rounded-full bg-foreground" />
        {CATEGORY_TABS.map((tab) => {
          const isActive = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              ref={registerTab(tab.id)}
              type="button"
              data-category={tab.id}
              aria-pressed={isActive}
              onClick={(e) => {
                if (tileColor && tab.id !== "all") void loadCategories([tab.id]).catch(console.error);
                onSelect(tab.id, e.currentTarget);
              }}
              className={cn("group/tab relative inline-flex shrink-0 items-center gap-1.5 rounded-full py-1.5 pl-2 pr-2.5 text-xs font-medium outline-none micro-transition active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring", isActive ? "text-background" : "text-muted-foreground hover:text-foreground")}
            >
              <span className="relative flex size-[18px] shrink-0 items-center justify-center">
                <Image src={`/library/${tab.iconId}/sticker.svg`} alt="" width={18} height={18} unoptimized fetchPriority="low" draggable={false} className={cn("transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]", !reduceMotion && (isActive ? "-rotate-6 scale-110" : "group-hover/tab:-rotate-6 group-hover/tab:scale-110"))} />
              </span>
              <span className="relative">{messages.categories[tab.id]}</span>
              <span className={cn("relative font-mono text-[10px] leading-none", isActive ? "text-background/70" : "text-muted-foreground/70")}>{CATEGORY_COUNTS[tab.id]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LibraryEmptyState({ emptySaved, canBroadenSearch, isKeyboardMash, hasSaved, emptyTitle, emptyDescription, onBroaden, onReset, onBrowseSaved, onOpenSkill }: {
  emptySaved: boolean; canBroadenSearch: boolean; isKeyboardMash: boolean; hasSaved: boolean;
  emptyTitle: string; emptyDescription: string;
  onBroaden: () => void; onReset: () => void; onBrowseSaved: () => void; onOpenSkill: () => void;
}) {
  const locale = useLocale();
  const t = getMessages(locale).library;
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 pt-8 text-center", hasSaved ? "pb-24" : "pb-12")}>
      {!emptySaved && !canBroadenSearch ? (
        <Image src={`/library/${isKeyboardMash ? "zigzag-scribble" : "question-mark"}/sticker.svg`} alt="" width={40} height={40} unoptimized draggable={false} className="mb-2 size-10 -rotate-6 object-contain" />
      ) : null}
      <p className={cn("text-foreground", locale === "en" ? "font-hand text-[19px] font-semibold leading-tight tracking-[-0.015em]" : "text-base font-semibold")}>
        {emptyTitle}
      </p>
      {canBroadenSearch ? (
        <button type="button" onClick={onBroaden} className="group mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-sm px-1 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="underline decoration-foreground/35 underline-offset-4 group-hover:decoration-foreground">{t.searchAllCategories}</span>
          <span aria-hidden="true" className="text-muted-foreground">→</span>
        </button>
      ) : (
        <p className="mt-2 max-w-[34ch] text-balance text-xs text-muted-foreground">{emptyDescription}</p>
      )}
      {emptySaved ? (
        <button type="button" onClick={onBrowseSaved} className="mt-1 min-h-11 rounded-sm px-1 text-sm font-semibold text-foreground underline decoration-foreground/35 underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-2 focus-visible:ring-ring">
          {t.bookmarks.browse}
        </button>
      ) : isKeyboardMash ? null : (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 text-xs text-muted-foreground">
          <button type="button" onClick={onReset} className="min-h-8 rounded-sm px-0.5 font-medium underline decoration-foreground/30 underline-offset-2 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{t.resetFilters}</button>
          <span aria-hidden="true">·</span>
          <button type="button" onPointerEnter={preloadSkillChunk} onClick={onOpenSkill} className="min-h-8 rounded-sm px-0.5 font-medium underline decoration-foreground/30 underline-offset-2 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{t.drawWithSkill}</button>
        </div>
      )}
    </div>
  );
}

function LibrarySavedTray({ bookmarks, savedIds, savedStickers, bookmarkPaletteId, showPalette, setShowPalette, shareCopy, isMobile, reduceMotion, onShowBookmarks, onDownloaded }: {
  bookmarks: boolean; savedIds: readonly string[]; savedStickers: readonly StickerMeta[];
  bookmarkPaletteId: PaletteId; showPalette: boolean; setShowPalette: (v: boolean | ((p: boolean) => boolean)) => void;
  shareCopy: ReturnType<typeof useCopy>; isMobile: boolean; reduceMotion: boolean | null;
  onShowBookmarks: () => void; onDownloaded: (fmt: StickerExportFormat) => void;
}) {
  const messages = getMessages(useLocale());
  const t = messages.library.bookmarks;
  const shareLabel = shareCopy.status === "copied" ? t.linkCopied : shareCopy.status === "error" ? t.copyFailed : t.share;

  return (
    <SavedCollectionToolbar>
      {!showPalette ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" onClick={onShowBookmarks} className="inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium outline-none micro-transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white">
              <BookmarkFilled className="size-3 shrink-0 opacity-85" />
              <span className="whitespace-nowrap tabular-nums" aria-live="polite">{t.count(savedIds.length)}</span>
            </button>
          </TooltipTrigger>
          <TooltipContent><p>{t.title}</p></TooltipContent>
        </Tooltip>
      ) : null}
      {bookmarks ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" aria-label={messages.detail.previewPaletteAriaLabel} aria-expanded={showPalette} onClick={() => setShowPalette((o) => !o)} className="flex size-8 shrink-0 items-center justify-center rounded-full outline-none micro-transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white active:scale-[0.96] aria-expanded:bg-white/15">
              {showPalette ? <X className="size-3.5" /> : <Palette className="size-4" />}
            </button>
          </TooltipTrigger>
          <TooltipContent><p>{messages.detail.previewPaletteAriaLabel}</p></TooltipContent>
        </Tooltip>
      ) : null}
      {showPalette ? (
        <m.div initial={reduceMotion ? false : { opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reduceMotion ? 0 : 0.18 }}>
          <MiniPaletteBar paletteId={bookmarkPaletteId} onSelect={setBookmarkPalette} className="w-auto gap-0.5 bg-transparent p-0 pr-1 ring-0 [&_button]:size-6 [&_[data-ink]]:bg-linear-to-b [&_[data-ink]]:from-[#44423e] [&_[data-ink]]:to-[#161513] [&_[data-ink]]:ring-white/55 [&_[data-ink]]:shadow-[0_1px_2px_rgba(0,0,0,0.55)] max-[359px]:[&_button]:size-5.5" />
        </m.div>
      ) : (
        <>
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" onClick={() => void shareCopy.copy(createCollectionUrl(savedIds, bookmarkPaletteId))} aria-label={shareLabel} className="flex size-8 items-center justify-center rounded-full outline-none micro-transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white active:scale-[0.96]">
                {shareCopy.status === "copied" ? <Check className="size-3.5 text-success" /> : <Link className="size-3.5" />}
              </button>
            </TooltipTrigger>
            <TooltipContent><p>{shareLabel}</p></TooltipContent>
          </Tooltip>
          <PackDownloadButton stickers={savedStickers} activeCategory="all" searchQuery="" paletteId={bookmarkPaletteId} isMobile={isMobile} savedCollection onDownloaded={onDownloaded} />
        </>
      )}
    </SavedCollectionToolbar>
  );
}

function LibraryFooter({ isMobile, modKey, activeId, filteredStickers, activeCategory, searchQuery, paletteId, onOpenSkill, onDownloaded }: {
  isMobile: boolean; modKey: string; activeId: string | undefined;
  filteredStickers: readonly StickerMeta[]; activeCategory: CategoryFilter; searchQuery: string; paletteId: PaletteId;
  onOpenSkill: () => void; onDownloaded: (fmt: StickerExportFormat) => void;
}) {
  const t = getMessages(useLocale()).library;
  return (
    <div className={cn("flex shrink-0 items-center justify-between gap-3 text-muted-foreground", isMobile ? "px-1 pt-1.5 text-xs" : "px-3 pb-1 pt-2 text-[11px]")}>
      {isMobile ? null : (
        <div className="flex items-center gap-3.5">
          <span className="flex items-center gap-1.5"><span className="flex gap-0.5"><Kbd>←</Kbd><Kbd>↑</Kbd><Kbd>↓</Kbd><Kbd>→</Kbd></span>{t.hintMove}</span>
          <span className="flex items-center gap-1.5"><Kbd>↵</Kbd> {t.hintOpen}</span>
          {activeId && findCanvasPlacement(activeId) ? <span className="flex items-center gap-1.5"><Kbd>{modKey} ↵</Kbd> {t.hintLocate}</span> : null}
        </div>
      )}
      <div className={cn("flex items-center gap-2", isMobile && "flex-1 justify-between")}>
        <button type="button" onPointerEnter={preloadSkillChunk} onFocus={preloadSkillChunk} onClick={onOpenSkill} className={cn("group/skill inline-flex items-center gap-1.5 rounded-lg font-medium text-foreground/80 outline-none micro-transition hover:bg-background/85 hover:text-foreground active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring", isMobile ? "h-8 px-2" : "-my-1 h-7 px-2")}>
          <Pencil aria-hidden="true" className="size-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/skill:-rotate-12" />
          {t.agentSkillButton}
        </button>
        <PackDownloadButton stickers={filteredStickers} activeCategory={activeCategory} searchQuery={searchQuery} paletteId={paletteId} isMobile={isMobile} onDownloaded={onDownloaded} />
      </div>
    </div>
  );
}

export function LibraryPalette({
  Title,
  Description,
  isMobile,
  bookmarks,
  stars,
  position,
  onPositionChange,
}: {
  Title: SlotComponent;
  Description: SlotComponent;
  isMobile: boolean;
  bookmarks: boolean;
  stars: number | null;
  position: LibraryPosition;
  onPositionChange: (position: LibraryPosition) => void;
}) {
  const { paletteId: canvasPaletteId } = useTrazoCanvasState();
  const { activeCategory, searchQuery: librarySearchQuery, overlayOpen, overlayView } = useTrazoOverlayState();
  const gridActive = overlayOpen && overlayView === (bookmarks ? "bookmarks" : "grid");
  const {
    setActiveCategory, setSearchQuery, openBookmarks, openStickerDetail,
    openAgentSkill, backToGrid, locateOnCanvas, setOverlayOpen,
  } = useTrazoActions();

  const locale = useLocale();
  const messages = getMessages(locale);
  const t = messages.library;
  const reduceMotion = useReducedMotion();
  const loaderVersion = useStickerLoaderVersion();
  const { ids: savedIds, paletteId: bookmarkPaletteId, storageUnavailable } = useSavedStickers();
  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);
  const savedStickers = useMemo(() => trazoCatalogMeta.filter((item) => savedSet.has(item.id)), [savedSet]);
  const searchQuery = bookmarks ? "" : librarySearchQuery;
  const listboxId = bookmarks ? "trazo-bookmarks-listbox" : LISTBOX_ID;
  const shareCopy = useCopy();
  const paletteId = bookmarks ? bookmarkPaletteId : canvasPaletteId;
  const tileColor = resolveDisplayColor(paletteId);
  const modKey = useModKey();
  const gridRef = useRef<HTMLDivElement | null>(null);
  const tabsRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [hoveredId, setHoveredId] = useState(position.selectedId);
  const [showBookmarkPalette, setShowBookmarkPalette] = useState(false);
  const [gridPainted, setGridPainted] = useState(position.top > 0);
  const starTray = useStarPromptTray();
  const { containerRef: tabsInnerRef, indicatorRef: tabIndicatorRef, registerItem: registerTab } = useSlidingIndicator(bookmarks ? null : activeCategory, reduceMotion);

  useLayoutEffect(() => {
    if (gridRef.current) gridRef.current.scrollTop = position.top;
    if (tabsRef.current) tabsRef.current.scrollLeft = position.left;
  }, [position]);

  const openFromGrid = useCallback((id: string) => {
    onPositionChange({
      top: gridRef.current?.scrollTop ?? 0,
      left: tabsRef.current?.scrollLeft ?? 0,
      selectedId: id,
    });
    openStickerDetail(id);
  }, [onPositionChange, openStickerDetail]);

  useEffect(() => {
    let innerFrame: number | null = null;
    const outerFrame = window.requestAnimationFrame(() => {
      innerFrame = window.requestAnimationFrame(() => {
        startTransition(() => setGridPainted(true));
      });
    });
    return () => {
      window.cancelAnimationFrame(outerFrame);
      if (innerFrame !== null) window.cancelAnimationFrame(innerFrame);
    };
  }, []);

  useEffect(() => {
    if (!gridActive) return;
    const node = tabsRef.current;
    const inner = tabsInnerRef.current;
    if (!node || !inner) return;

    let prevMask = "";
    const update = () => {
      const left = node.scrollLeft > 2;
      const right = node.scrollLeft + node.clientWidth < node.scrollWidth - 2;
      const mask = left && right
        ? "linear-gradient(to right, transparent, black 24px, black calc(100% - 28px), transparent)"
        : left ? "linear-gradient(to right, transparent, black 24px)"
        : right ? "linear-gradient(to right, black calc(100% - 28px), transparent)"
        : "";
      if (mask === prevMask) return;
      prevMask = mask;
      node.style.maskImage = mask;
      node.style.webkitMaskImage = mask;
    };
    node.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(node);
    observer.observe(inner);
    return () => { node.removeEventListener("scroll", update); observer.disconnect(); };
  }, [gridActive, tabsInnerRef]);

  const { filteredStickers, canBroadenSearch } = useMemo(() => {
    if (bookmarks) return { filteredStickers: savedStickers, canBroadenSearch: false };
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        filteredStickers: activeCategory === "all" ? trazoCatalogMeta : trazoCatalogMeta.filter((i) => i.category === activeCategory),
        canBroadenSearch: false,
      };
    }
    const scored: { item: StickerMeta; score: number }[] = [];
    let hasOther = false;
    for (const item of trazoCatalogMeta) {
      const score = scoreStickerSearch(item, q);
      if (score === 0) continue;
      if (activeCategory === "all" || item.category === activeCategory) scored.push({ item, score });
      else hasOther = true;
    }
    scored.sort((a, b) => b.score - a.score);
    return {
      filteredStickers: scored.map((e) => e.item),
      canBroadenSearch: activeCategory !== "all" && scored.length === 0 && hasOther,
    };
  }, [activeCategory, bookmarks, searchQuery, savedStickers]);

  const hasResults = filteredStickers.length > 0;
  const emptySaved = bookmarks && savedIds.length === 0;
  const isKeyboardMash = useKeyboardMashCheck(searchQuery, !hasResults && !canBroadenSearch && !bookmarks);
  const emptyTitle = emptySaved
    ? t.bookmarks.emptyTitle
    : canBroadenSearch
      ? t.emptyCategoryTitle(messages.categories[activeCategory])
      : isKeyboardMash ? t.emptyKeyboardMashTitle : t.emptyTitle;
  const emptyDescription = emptySaved
    ? t.bookmarks.emptyDescription
    : isKeyboardMash ? t.emptyKeyboardMashDescription : t.emptyDescription;
  const emptyAnnouncement = canBroadenSearch
    ? `${emptyTitle}. ${t.searchAllCategories}.`
    : `${emptyTitle} ${emptyDescription}`;

  const renderedStickers = useMemo(
    () => (gridPainted ? filteredStickers : filteredStickers.slice(0, INITIAL_LIBRARY_TILES)),
    [filteredStickers, gridPainted],
  );

  // Only load JS sticker catalogs when recoloring is active (mix mode uses cached static SVGs!).
  const [nearbyTiles, setNearbyTiles] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => {
    if (!gridActive || !tileColor) return;
    const grid = gridRef.current;
    if (!grid) return;
    if (typeof IntersectionObserver === "undefined") {
      loadVisibleStickerArt(renderedStickers.map((item) => item.id));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      const visibleIds: string[] = [];
      for (const entry of entries) {
        const id = entry.target.getAttribute("data-sticker-id");
        if (id && entry.isIntersecting) visibleIds.push(id);
      }
      loadVisibleStickerArt(visibleIds);
      setNearbyTiles((prev) => {
        const next = new Set(prev);
        for (const entry of entries) {
          const id = entry.target.getAttribute("data-sticker-id");
          if (!id) continue;
          if (entry.isIntersecting) next.add(id);
          else next.delete(id);
        }
        return next;
      });
    }, { root: grid, rootMargin: "100px 0px" });
    for (const tile of grid.children) observer.observe(tile);
    return () => observer.disconnect();
  }, [gridActive, renderedStickers, tileColor]);

  void loaderVersion;

  const activeId = hoveredId && filteredStickers.some((item) => item.id === hoveredId)
    ? hoveredId
    : (filteredStickers[0]?.id ?? null);

  function handleStickerNavigation(event: KeyboardEvent<HTMLElement>) {
    if (event.target !== event.currentTarget || !activeId || event.nativeEvent.isComposing) return;
    const cols = gridRef.current ? getComputedStyle(gridRef.current).gridTemplateColumns.split(" ").length : 1;
    let delta = 0;
    if (event.key === "ArrowRight") delta = 1;
    else if (event.key === "ArrowLeft") delta = -1;
    else if (event.key === "ArrowDown") delta = cols;
    else if (event.key === "ArrowUp") delta = -cols;
    else if (event.key === "Enter") {
      event.preventDefault();
      if (event.metaKey || event.ctrlKey) locateOnCanvas(activeId);
      else openFromGrid(activeId);
      return;
    } else return;
    event.preventDefault();
    if (renderedStickers.length === 0) return;
    const cur = renderedStickers.findIndex((item) => item.id === activeId);
    const nextId = renderedStickers[Math.min(Math.max((cur === -1 ? 0 : cur) + delta, 0), renderedStickers.length - 1)].id;
    setHoveredId(nextId);
    document.getElementById(optionId(listboxId, nextId))?.scrollIntoView({ block: "nearest" });
  }

  function searchAcrossCategories() {
    setActiveCategory("all");
    setHoveredId(null);
    tabsRef.current?.scrollTo({ left: 0 });
    inputRef.current?.focus();
  }

  function showBookmarks() {
    if (bookmarks) { setHoveredId(null); gridRef.current?.scrollTo({ top: 0 }); }
    openBookmarks();
  }

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", isMobile && "h-full")}>
      {bookmarks ? (
        <div className="relative z-0 flex shrink-0 items-center gap-1 px-1.5 pb-1.5 pt-0.5 sm:px-2">
          <IconAction label={messages.detail.backToLibrary} onClick={backToGrid}><ArrowLeft className="size-4" /></IconAction>
          <div className="flex min-w-0 flex-1 items-center gap-2 px-1">
            <Title className="min-w-0 truncate text-base font-semibold tracking-tight text-foreground">{t.bookmarks.title}</Title>
            <div aria-hidden="true" className="pointer-events-none -my-2.5 ml-auto flex shrink-0 translate-y-3 items-end -space-x-3.5 pr-0.5 sm:translate-y-[14px] sm:-space-x-3">
              {emptySaved ? (
                <Image src={SAVED_BOOKMARK_ICON_SRC} alt="" width={42} height={42} unoptimized draggable={false} className={bookmarkHeaderStickerClass} />
              ) : savedIds.slice(-4).map((id) => (
                <Image key={id} src={`/library/${id}/sticker.svg`} alt="" width={42} height={42} unoptimized draggable={false} className={bookmarkHeaderStickerClass} />
              ))}
            </div>
          </div>
          <IconAction label={messages.detail.close} onClick={() => setOverlayOpen(false)}><X className="size-3.5" /></IconAction>
        </div>
      ) : (
        <>
          <Title className="sr-only">{t.srTitle}</Title>
          <div className="flex shrink-0 items-center gap-2 px-3 pb-1.5 pt-0.5 sm:gap-2.5 sm:px-3.5">
            <Search className="size-[18px] shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded={hasResults}
              aria-controls={hasResults ? listboxId : undefined}
              aria-activedescendant={activeId ? optionId(listboxId, activeId) : undefined}
              aria-autocomplete="list"
              aria-label={t.searchAriaLabel}
              autoComplete="off"
              spellCheck={false}
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setHoveredId(null); }}
              onKeyDown={handleStickerNavigation}
              placeholder={t.searchPlaceholder}
              className="h-10 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground/80 sm:h-11 sm:text-[15px]"
            />
            {searchQuery ? (
              <button type="button" onClick={() => { setSearchQuery(""); inputRef.current?.focus(); }} aria-label={t.clearSearchAriaLabel} className="flex size-8 items-center justify-center rounded-full text-muted-foreground micro-transition hover:bg-background/85 hover:text-foreground active:scale-90 sm:size-7">
                <X className="size-3.5" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={showBookmarks}
              aria-label={savedIds.length > 0 ? `${t.bookmarks.title} (${t.bookmarks.count(savedIds.length)})` : t.bookmarks.title}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium outline-none micro-transition active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring sm:h-7",
                savedIds.length > 0 ? "bg-background text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-inset ring-foreground/[0.08] hover:bg-background/90" : "text-muted-foreground hover:bg-background/85 hover:text-foreground",
              )}
            >
              {savedIds.length > 0 ? <BookmarkFilled className="size-3.5 shrink-0" /> : <Bookmark className="size-3.5 shrink-0" />}
              <span className="whitespace-nowrap">{t.bookmarks.title}</span>
              {savedIds.length > 0 ? <span className="font-mono text-[10.5px] leading-none tabular-nums text-muted-foreground">{savedIds.length}</span> : null}
            </button>
            <button type="button" onClick={() => setOverlayOpen(false)} aria-label={t.closeLibraryAriaLabel} className="group hidden rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring sm:block">
              <Kbd className="micro-transition group-hover:text-foreground">esc</Kbd>
            </button>
          </div>
        </>
      )}
      <Description className="sr-only">
        {bookmarks ? (emptySaved ? t.bookmarks.emptyDescription : t.bookmarks.count(savedIds.length)) : t.srDescription(STICKER_COUNT, modKey)}
      </Description>

      <div data-library-container="" className={cn("relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[16px] bg-background shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-inset ring-foreground/[0.07]", bookmarks && "z-10")}>
        {!bookmarks ? (
          <LibraryCategoryTabs
            activeCategory={activeCategory}
            tileColor={tileColor}
            reduceMotion={reduceMotion}
            tabsRef={tabsRef}
            tabsInnerRef={tabsInnerRef}
            tabIndicatorRef={tabIndicatorRef}
            registerTab={registerTab}
            onSelect={(cat, btn) => {
              setActiveCategory(cat);
              setHoveredId(null);
              gridRef.current?.scrollTo({ top: 0 });
              btn.scrollIntoView({ inline: "nearest", block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
            }}
          />
        ) : null}

        <p role="status" className="sr-only">{hasResults ? "" : emptyAnnouncement}</p>

        {!hasResults ? (
          <LibraryEmptyState
            emptySaved={emptySaved}
            canBroadenSearch={canBroadenSearch}
            isKeyboardMash={isKeyboardMash}
            hasSaved={savedIds.length > 0}
            emptyTitle={emptyTitle}
            emptyDescription={emptyDescription}
            onBroaden={searchAcrossCategories}
            onReset={() => { setSearchQuery(""); searchAcrossCategories(); }}
            onBrowseSaved={() => { setSearchQuery(""); setActiveCategory("all"); }}
            onOpenSkill={openAgentSkill}
          />
        ) : (
          <div
            ref={gridRef}
            id={listboxId}
            role="listbox"
            aria-label={t.stickersListboxAriaLabel}
            tabIndex={bookmarks ? 0 : undefined}
            aria-activedescendant={bookmarks && activeId ? optionId(listboxId, activeId) : undefined}
            onKeyDown={bookmarks ? handleStickerNavigation : undefined}
            className={cn(
              "palette-scroll grid grid-cols-3 content-start gap-1.5 overflow-y-auto overscroll-contain px-2.5 pb-4 [overflow-anchor:none] min-[420px]:grid-cols-4 sm:grid-cols-5 sm:gap-1 sm:px-3.5 sm:pb-3",
              isMobile ? "min-h-0 flex-1" : "min-h-0 max-h-[min(50dvh,400px)] flex-1",
              bookmarks && "pt-2.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:grid-cols-4",
              savedIds.length > 0 && "pb-20 sm:pb-20",
            )}
          >
            {renderedStickers.map((item, index) => {
              const isActive = item.id === activeId;
              const renderDef = Boolean(tileColor) && (index < INITIAL_LIBRARY_TILES || isActive || nearbyTiles.has(item.id) || typeof IntersectionObserver === "undefined");
              return (
                <LibraryTile
                  key={item.id}
                  listboxId={listboxId}
                  item={item}
                  def={renderDef ? getLoadedSticker(item.id) : undefined}
                  isActive={isActive}
                  color={tileColor}
                  reduceMotion={reduceMotion}
                  onHover={setHoveredId}
                  onOpen={openFromGrid}
                  isSaved={savedSet.has(item.id)}
                  showBookmark={!isMobile}
                />
              );
            })}
          </div>
        )}

        {savedIds.length > 0 ? (
          <LibrarySavedTray
            bookmarks={bookmarks}
            savedIds={savedIds}
            savedStickers={savedStickers}
            bookmarkPaletteId={bookmarkPaletteId}
            showPalette={showBookmarkPalette}
            setShowPalette={setShowBookmarkPalette}
            shareCopy={shareCopy}
            isMobile={isMobile}
            reduceMotion={reduceMotion}
            onShowBookmarks={showBookmarks}
            onDownloaded={(fmt) => starTray.reveal(fmt === "svg" ? "pack-svg" : "pack-png")}
          />
        ) : null}
      </div>

      {!bookmarks ? (
        <LibraryFooter
          isMobile={isMobile}
          modKey={modKey}
          activeId={activeId}
          filteredStickers={filteredStickers}
          activeCategory={activeCategory}
          searchQuery={searchQuery}
          paletteId={paletteId}
          onOpenSkill={openAgentSkill}
          onDownloaded={(fmt) => starTray.reveal(fmt === "svg" ? "pack-svg" : "pack-png")}
        />
      ) : null}

      {storageUnavailable || shareCopy.status === "error" ? (
        <p role="status" className="px-3 pt-1 text-xs text-destructive">
          {shareCopy.status === "error" ? t.bookmarks.copyFailed : t.bookmarks.storageUnavailable}
        </p>
      ) : null}

      <StarPromptTray tray={starTray} stars={stars} trayKey="library-star-tray" className="sm:px-3" />
    </div>
  );
}
