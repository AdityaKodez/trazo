"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { toSvgString, type StickerDef } from "trazo/core";
import { Sticker } from "trazo/scribble";

import {
  Check,
  JavaScriptLogo,
  ReactLogo,
  SvelteLogo,
  VueLogo,
  X,
} from "@/components/trazo/icons";
import { CopyCooldownFill, CopyStatusIcon } from "@/components/trazo/install-command";
import {
  ArrowLeft,
  Bookmark,
  BookmarkFilled,
  Code,
  Compass,
  Download,
  ImageDown,
  Moon,
  Palette,
  RotateCw,
  Ruler,
  Sun,
} from "@/components/trazo/overlay-icons";
import { overlayCardClass } from "@/components/trazo/overlay-layout";
import {
  IconAction,
  MiniPaletteBar,
  StarPromptTray,
  useStarPromptTray,
  type SlotComponent,
} from "@/components/trazo/overlay-shared";
import { RelatedStickersFan } from "@/components/trazo/related-stickers-fan";
import { RotationDial } from "@/components/trazo/rotation-dial";
import { SizeSlider } from "@/components/trazo/size-slider";
import {
  useTrazoActions,
  useTrazoCanvasState,
  useTrazoOverlayState,
} from "@/components/trazo/trazo-experience";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { findCanvasPlacement } from "@/config/canvas";
import { getMessages } from "@/config/i18n/messages";
import { getLocalizedStickerName } from "@/config/i18n/stickers";
import { findPaletteOption, resolveDisplayColor, resolveStickerColor, type PaletteId } from "@/config/palette";
import { recordSearchTaste, recordStickerTaste } from "@/lib/related-stickers";
import { preloadCopySound } from "@/lib/sound";
import { useCopy } from "@/lib/use-copy";
import { useLocale } from "@/lib/use-locale";
import { usePreviewTheme, writePreviewTheme } from "@/lib/use-preview-theme";
import { toggleSavedSticker, useSavedStickers } from "@/lib/use-saved-stickers";
import { useSlidingIndicator } from "@/lib/use-sliding-indicator";
import { cn } from "@/lib/utils";

const SIZE_STEPS = [16, 24, 32, 48, 64, 80, 96, 112, 128] as const;
type CodeTab = "react" | "vue" | "svelte" | "js";

const CODE_TABS = [
  { id: "react", icon: ReactLogo, label: "React" },
  { id: "vue", icon: VueLogo, label: "Vue" },
  { id: "svelte", icon: SvelteLogo, label: "Svelte" },
  { id: "js", icon: JavaScriptLogo, label: "JavaScript" },
] as const;

function nearestStep(value: number): number {
  let nearest: number = SIZE_STEPS[0];
  let minDiff = Math.abs(nearest - value);
  for (let i = 1; i < SIZE_STEPS.length; i++) {
    const diff = Math.abs(SIZE_STEPS[i] - value);
    if (diff < minDiff) { minDiff = diff; nearest = SIZE_STEPS[i]; }
  }
  return nearest;
}

function buildSnippet(
  codeTab: CodeTab,
  id: string,
  componentName: string,
  size: number,
  color: string | undefined,
  rotation: number,
): string {
  if (codeTab === "js") {
    const opts = [`  size: ${size},`];
    if (color) opts.push(`  color: "${color}",`);
    if (rotation !== 0) opts.push(`  rotate: ${rotation},`);
    return [
      `import { findSticker, toSvgString } from "trazo-stickers/svg";`,
      "",
      `const sticker = findSticker("${id}")!;`,
      "const svg = toSvgString(sticker, {",
      ...opts,
      "});",
    ].join("\n");
  }
  const isVue = codeTab === "vue";
  const props = [isVue ? `:size="${size}"` : `size={${size}}`];
  if (color) props.push(`color="${color}"`);
  if (rotation !== 0) props.push(isVue ? `:rotate="${rotation}"` : `rotate={${rotation}}`);
  const comp = props.length === 1
    ? `<${componentName} ${props[0]} />`
    : [`<${componentName}`, ...props.map((p) => `  ${p}`), "/>"].join("\n");
  const entry = codeTab === "react" ? "" : `/${codeTab}`;
  const imp = `import { ${componentName} } from "trazo-stickers${entry}";`;
  if (codeTab === "svelte") return ["<script>", `  ${imp}`, "</script>", "", comp].join("\n");
  if (isVue) return ["<script setup>", imp, "</script>", "", "<template>", ...comp.split("\n").map((l) => `  ${l}`), "</template>"].join("\n");
  return [imp, "", comp].join("\n");
}

function DetailRow({
  icon: Icon,
  label,
  meta,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  meta?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 py-1 sm:min-h-9 sm:flex-row sm:items-center sm:gap-3 sm:py-0">
      <div className="flex items-center justify-between sm:w-20 sm:shrink-0">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Icon className="size-3.5" />
          {label}
        </span>
        {meta ? <div className="sm:hidden">{meta}</div> : null}
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {children}
        {meta ? <div className="hidden shrink-0 sm:flex">{meta}</div> : null}
      </div>
    </div>
  );
}

function StickerDetailPreview({
  id,
  sticker,
  size,
  color,
  rotation,
}: {
  id: string;
  sticker: StickerDef | undefined;
  size: number;
  color: string | undefined;
  rotation: number;
}) {
  const t = getMessages(useLocale()).detail;
  const reduceMotion = useReducedMotion();
  const darkPreview = usePreviewTheme() === "dark";

  return (
    <div
      className={cn(
        "paper-dot-grid relative flex h-40 shrink-0 items-center justify-center rounded-xl bg-[color:var(--scribble-paper)] ring-1 ring-inset ring-foreground/8 transition-[background-color] duration-200 sm:h-48",
        darkPreview && "preview-dark",
      )}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={() => writePreviewTheme(darkPreview ? "light" : "dark")}
            aria-pressed={darkPreview}
            aria-label={darkPreview ? t.previewLightAriaLabel : t.previewDarkAriaLabel}
            className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-[color:var(--scribble-paper)] text-[color:var(--scribble-ink)] opacity-70 outline-none ring-1 ring-inset ring-foreground/10 micro-transition hover:opacity-100 active:scale-[0.92] focus-visible:ring-2 focus-visible:ring-ring"
          >
            {darkPreview ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </TooltipTrigger>
        <TooltipContent><p>{darkPreview ? t.lightBackgroundTooltip : t.darkBackgroundTooltip}</p></TooltipContent>
      </Tooltip>
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={id}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85, rotate: -8 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
          transition={{ type: "spring", duration: 0.35, bounce: 0.3 }}
        >
          {sticker ? (
            <Sticker
              def={sticker}
              size={size}
              color={color}
              rotate={rotation}
              className="drop-shadow-[0_6px_10px_rgba(0,0,0,0.08)] transition-[color] duration-200"
            />
          ) : !color ? (
            <Image
              src={`/library/${id}/sticker.svg`}
              alt=""
              width={size}
              height={size}
              unoptimized
              draggable={false}
              style={{ width: size, height: size, transform: rotation ? `rotate(${rotation}deg)` : undefined }}
              className="drop-shadow-[0_6px_10px_rgba(0,0,0,0.08)]"
            />
          ) : (
            <span aria-hidden style={{ width: size, height: size }} className="block animate-pulse rounded-2xl bg-muted/70" />
          )}
        </m.span>
      </AnimatePresence>
    </div>
  );
}

function DetailControls({
  size,
  rotation,
  paletteId,
  concreteColor,
  onSizeChange,
  onRotationChange,
  onPaletteChange,
}: {
  size: number;
  rotation: number;
  paletteId: PaletteId;
  concreteColor: string | undefined;
  onSizeChange: (v: number) => void;
  onRotationChange: (v: number) => void;
  onPaletteChange: (v: PaletteId) => void;
}) {
  const t = getMessages(useLocale()).detail;
  const hexCopy = useCopy();

  return (
    <div className="flex flex-col gap-2 px-0.5 sm:gap-1">
      <DetailRow icon={Ruler} label={t.sizeLabel} meta={<span className="w-11 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted-foreground">{size}px</span>}>
        <SizeSlider steps={SIZE_STEPS} value={size} onChange={onSizeChange} ariaLabel={t.sizeAriaLabel} formatValueText={t.pixelsValueText} />
      </DetailRow>
      <DetailRow
        icon={RotateCw}
        label={t.rotateLabel}
        meta={rotation !== 0 ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" onClick={() => onRotationChange(0)} aria-label={t.resetRotationAriaLabel} className="w-11 shrink-0 rounded-md px-1.5 py-0.5 text-right font-mono text-[11px] tabular-nums text-foreground outline-none micro-transition hover:bg-muted/80 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring">
                {rotation}°
              </button>
            </TooltipTrigger>
            <TooltipContent><p>{t.resetRotationTooltip}</p></TooltipContent>
          </Tooltip>
        ) : (
          <span className="w-11 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted-foreground">0°</span>
        )}
      >
        <RotationDial value={rotation} onChange={onRotationChange} ariaLabel={t.rotateAriaLabel} rotateCcwAriaLabel={t.rotateCcwAriaLabel} rotateCcwTooltip={t.rotateCcwTooltip} rotateCwAriaLabel={t.rotateCwAriaLabel} rotateCwTooltip={t.rotateCwTooltip} formatValueText={t.degreesValueText} />
      </DetailRow>
      <DetailRow
        icon={Palette}
        label={t.colorLabel}
        meta={concreteColor ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" onClick={() => void hexCopy.copy(concreteColor)} aria-label={t.copyHexAriaLabel(concreteColor)} className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground outline-none micro-transition hover:bg-muted/80 hover:text-foreground active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring">
                {hexCopy.status === "copied" ? <Check className="size-3 text-success" /> : null}
                {concreteColor}
              </button>
            </TooltipTrigger>
            <TooltipContent><p>{hexCopy.status === "copied" ? t.copiedTooltip : t.copyHexTooltip}</p></TooltipContent>
          </Tooltip>
        ) : (
          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{t.originalLabel}</span>
        )}
      >
        <div className="flex min-w-0 flex-1 items-center">
          <MiniPaletteBar paletteId={paletteId} onSelect={onPaletteChange} />
        </div>
      </DetailRow>
    </div>
  );
}

function DetailUsageSection({
  stickerId,
  componentName,
  selectedSticker,
  size,
  concreteColor,
  rotation,
  onExportSuccess,
}: {
  stickerId: string;
  componentName: string;
  selectedSticker: StickerDef | undefined;
  size: number;
  concreteColor: string | undefined;
  rotation: number;
  onExportSuccess: (kind: "svg-copied" | "svg" | "png" | "copied") => void;
}) {
  const t = getMessages(useLocale()).detail;
  const reduceMotion = useReducedMotion();
  const [codeTab, setCodeTab] = useState<CodeTab>("react");
  const codeCopy = useCopy({ sound: true });
  const svgCopy = useCopy({ sound: true });
  const { containerRef: codeTabsRef, indicatorRef: codeTabsIndicatorRef, registerItem: registerCodeTab } = useSlidingIndicator(codeTab, reduceMotion);

  const codeSnippet = useMemo(
    () => buildSnippet(codeTab, stickerId, componentName, size, concreteColor, rotation),
    [codeTab, concreteColor, rotation, size, stickerId, componentName],
  );
  const fileSuffix = rotation !== 0 ? `-${size}px-${rotation}deg` : `-${size}px`;

  async function handleCopySvg() {
    if (!selectedSticker || svgCopy.isCoolingDown) return;
    const svg = toSvgString(selectedSticker, { size, color: concreteColor, rotate: rotation, title: selectedSticker.name });
    if (await svgCopy.copy(svg)) { recordStickerTaste(selectedSticker.id, "export"); onExportSuccess("svg-copied"); }
  }

  async function handleDownloadSvg() {
    if (!selectedSticker) return;
    const { downloadBlob } = await import("@/lib/sticker-export");
    const svg = toSvgString(selectedSticker, { size, color: concreteColor, rotate: rotation, title: selectedSticker.name });
    downloadBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), `${selectedSticker.id}${fileSuffix}.svg`);
    recordStickerTaste(selectedSticker.id, "export");
    onExportSuccess("svg");
  }

  async function handleDownloadPng() {
    if (!selectedSticker) return;
    try {
      const { downloadBlob, rasterizeStickerPng } = await import("@/lib/sticker-export");
      const pngBlob = await rasterizeStickerPng(selectedSticker, { exportSize: size * 2, color: concreteColor, rotate: rotation });
      if (pngBlob) {
        downloadBlob(pngBlob, `${selectedSticker.id}${fileSuffix}.png`);
        recordStickerTaste(selectedSticker.id, "export");
        onExportSuccess("png");
      }
    } catch {}
  }

  async function handleCopyCode() {
    if (codeCopy.isCoolingDown) return;
    if (await codeCopy.copy(codeSnippet)) { recordStickerTaste(stickerId, "export"); onExportSuccess("copied"); }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-foreground">
          <Code className="size-4" />
          {t.usageLabel}
        </span>
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                disabled={!selectedSticker}
                onPointerEnter={preloadCopySound}
                onFocus={preloadCopySound}
                onClick={() => void handleCopySvg()}
                aria-disabled={svgCopy.isCoolingDown || undefined}
                aria-label={svgCopy.status === "copied" ? t.copiedSvgAriaLabel : t.copySvgAriaLabel}
                className={cn("relative inline-flex h-8 items-center gap-1.5 overflow-hidden rounded-full bg-muted px-2.5 text-xs font-medium outline-none micro-transition focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:px-3", svgCopy.isCoolingDown ? "cursor-default text-background" : "text-foreground hover:bg-foreground/[0.08] active:scale-[0.96]")}
              >
                <CopyCooldownFill active={svgCopy.isCoolingDown} triggerKey={svgCopy.copySeq} />
                <CopyStatusIcon status={svgCopy.status} triggerKey={svgCopy.copySeq} copiedClassName="text-background" className="z-10" />
                <span className="relative z-10 whitespace-nowrap">{t.copySvgButton}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent><p>{svgCopy.status === "copied" ? t.copiedTooltip : svgCopy.status === "error" ? t.copyFailedTooltip : t.copySvgAriaLabel}</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" disabled={!selectedSticker} onClick={() => void handleDownloadSvg()} aria-label={t.downloadSvgAriaLabel} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-muted px-2.5 text-xs font-medium text-foreground outline-none micro-transition hover:bg-foreground/[0.08] active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:px-3">
                <Download className="size-3.5" />SVG
              </button>
            </TooltipTrigger>
            <TooltipContent><p>{t.downloadSvgAriaLabel}</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" disabled={!selectedSticker} onClick={() => void handleDownloadPng()} aria-label={t.downloadPngAriaLabel} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-muted px-2.5 text-xs font-medium text-foreground outline-none micro-transition hover:bg-foreground/[0.08] active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:px-3">
                <ImageDown className="size-3.5" />PNG
              </button>
            </TooltipTrigger>
            <TooltipContent><p>{t.downloadPngAriaLabel}</p></TooltipContent>
          </Tooltip>
        </div>
      </div>
      <div className="rounded-2xl bg-muted/65 p-1 ring-1 ring-inset ring-foreground/[0.08]">
        <div className="flex items-center justify-between gap-2 px-1 pb-1 pt-0.5">
          <div ref={codeTabsRef} role="tablist" aria-label={t.codeFormatAriaLabel} className="relative flex items-center gap-0.5">
            <span ref={codeTabsIndicatorRef} aria-hidden style={{ opacity: 0 }} className="pointer-events-none absolute left-0 top-0 rounded-[9px] bg-background shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-inset ring-foreground/[0.08]" />
            {CODE_TABS.map((tab) => {
              const isActive = codeTab === tab.id;
              const Logo = tab.icon;
              return (
                <button
                  key={tab.id}
                  ref={registerCodeTab(tab.id)}
                  type="button"
                  role="tab"
                  aria-label={tab.label}
                  aria-selected={isActive}
                  onClick={() => setCodeTab(tab.id)}
                  className={cn("relative inline-flex h-7 items-center gap-1.5 rounded-[9px] px-2 text-xs font-medium outline-none micro-transition focus-visible:ring-2 focus-visible:ring-ring", isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
                >
                  <Logo className={cn("relative size-3.5 shrink-0 transition-colors duration-150", tab.id === "js" && "rounded-[2.5px]", isActive ? "text-foreground/80" : "text-muted-foreground/75")} />
                  {isActive ? <span className="relative">{tab.label}</span> : null}
                </button>
              );
            })}
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onPointerEnter={preloadCopySound}
                onFocus={preloadCopySound}
                onClick={() => void handleCopyCode()}
                aria-disabled={codeCopy.isCoolingDown || undefined}
                aria-label={codeCopy.status === "copied" ? t.copiedCodeAriaLabel : t.copyCodeAriaLabel}
                className={cn("relative inline-flex size-7 items-center justify-center overflow-hidden rounded-[9px] text-muted-foreground outline-none micro-transition focus-visible:ring-2 focus-visible:ring-ring", codeCopy.isCoolingDown ? "cursor-default bg-background/80 text-foreground" : "hover:bg-background/80 hover:text-foreground active:scale-[0.94]")}
              >
                <CopyCooldownFill active={codeCopy.isCoolingDown} triggerKey={codeCopy.copySeq} />
                <CopyStatusIcon status={codeCopy.status} triggerKey={codeCopy.copySeq} copiedClassName="text-background" className="z-10" />
              </button>
            </TooltipTrigger>
            <TooltipContent><p>{codeCopy.status === "copied" ? t.copiedTooltip : codeCopy.status === "error" ? t.copyFailedTooltip : t.copyTooltip}</p></TooltipContent>
          </Tooltip>
        </div>
        <div role="tabpanel" className="overflow-hidden rounded-[12px] bg-background shadow-[0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-inset ring-foreground/[0.07]">
          <pre data-vaul-no-drag="" className="palette-scroll overflow-x-auto px-3.5 py-3 font-mono text-[12px] leading-[1.65] text-foreground/90 sm:px-4 sm:py-3.5 sm:text-[12.5px]">
            <code>{codeSnippet}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}

export function StickerDetailView({ Title, Description, stars }: { Title: SlotComponent; Description: SlotComponent; stars: number | null }) {
  const { paletteId: canvasPaletteId } = useTrazoCanvasState();
  const { detailFromBookmarks, selectedStickerMeta, selectedSticker, searchQuery: librarySearchQuery, selectedSize, selectedRotation } = useTrazoOverlayState();
  const { setSelectedSize, setSelectedRotation, openStickerDetail, openBookmarks, backToGrid, locateOnCanvas, setOverlayOpen } = useTrazoActions();

  const searchQuery = detailFromBookmarks ? "" : librarySearchQuery;
  const [paletteOverrides, setPaletteOverrides] = useState<Partial<Record<string, PaletteId>>>({});
  const paletteId = paletteOverrides[selectedStickerMeta.id] ?? canvasPaletteId;
  const locale = useLocale();
  const messages = getMessages(locale);
  const t = messages.detail;
  const displayName = getLocalizedStickerName(selectedStickerMeta, locale);
  const reduceMotion = useReducedMotion();
  const { ids: savedIds, storageUnavailable } = useSavedStickers();
  const isSaved = savedIds.includes(selectedStickerMeta.id);
  const nameCopy = useCopy();
  const starTray = useStarPromptTray();

  useEffect(() => {
    recordStickerTaste(selectedStickerMeta.id, "view");
    if (searchQuery.trim().length >= 2) recordSearchTaste(searchQuery);
  }, [selectedStickerMeta.id, searchQuery]);

  const activePalette = findPaletteOption(paletteId);
  const activeSwatchHex = activePalette.kind === "swatch" ? activePalette.hex : undefined;
  const concreteColor = resolveStickerColor(paletteId);
  const displayColor = resolveDisplayColor(paletteId);
  const size = nearestStep(selectedSize);
  const rotation = Math.max(-180, Math.min(180, Math.round(selectedRotation)));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-1 px-1.5 pb-1.5 pt-0.5 sm:px-2">
        <IconAction label={detailFromBookmarks ? messages.library.bookmarks.back : t.backToLibrary} onClick={detailFromBookmarks ? openBookmarks : backToGrid}>
          <ArrowLeft className="size-4" />
        </IconAction>
        <div className="min-w-0 flex-1 px-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => void nameCopy.copy(displayName)}
                aria-label={t.copyNameAriaLabel(displayName)}
                className="group -ml-1.5 inline-flex max-w-full items-center gap-1.5 rounded-lg px-1.5 py-0.5 text-left outline-none micro-transition hover:bg-background/85 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Title className="truncate text-base font-semibold tracking-tight text-foreground">{displayName}</Title>
                {nameCopy.status === "copied" ? <Check className="size-3.5 shrink-0 text-success" /> : null}
              </button>
            </TooltipTrigger>
            <TooltipContent><p>{nameCopy.status === "copied" ? t.copiedTooltip : t.copyNameTooltip}</p></TooltipContent>
          </Tooltip>
        </div>
        <IconAction label={isSaved ? messages.library.bookmarks.remove(displayName) : messages.library.bookmarks.save(displayName)} pressed={isSaved} onClick={() => toggleSavedSticker(selectedStickerMeta.id)}>
          <AnimatePresence initial={false} mode="popLayout">
            <m.span
              key={isSaved ? "saved" : "unsaved"}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: isSaved ? -4 : 3, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: isSaved ? 3 : -3, scale: 0.9 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="flex items-center justify-center"
            >
              {isSaved ? <BookmarkFilled className="size-4" /> : <Bookmark className="size-4" />}
            </m.span>
          </AnimatePresence>
        </IconAction>
        {findCanvasPlacement(selectedStickerMeta.id) ? (
          <IconAction label={t.locateOnCanvas} onClick={() => { recordStickerTaste(selectedStickerMeta.id, "locate"); locateOnCanvas(selectedStickerMeta.id); }}>
            <Compass className="size-4" />
          </IconAction>
        ) : null}
        <IconAction label={t.close} onClick={() => setOverlayOpen(false)}><X className="size-3.5" /></IconAction>
      </div>
      <Description className="sr-only">{t.srDescription(displayName)}</Description>
      {storageUnavailable ? <p role="status" className="px-3 pb-2 text-xs text-destructive">{messages.library.bookmarks.storageUnavailable}</p> : null}

      <div className={overlayCardClass}>
        <StickerDetailPreview id={selectedStickerMeta.id} sticker={selectedSticker} size={size} color={displayColor} rotation={rotation} />
        <DetailControls
          size={size}
          rotation={rotation}
          paletteId={paletteId}
          concreteColor={concreteColor}
          onSizeChange={setSelectedSize}
          onRotationChange={setSelectedRotation}
          onPaletteChange={(nextId) => setPaletteOverrides((prev) => ({ ...prev, [selectedStickerMeta.id]: nextId }))}
        />
        <DetailUsageSection
          stickerId={selectedStickerMeta.id}
          componentName={selectedStickerMeta.componentName}
          selectedSticker={selectedSticker}
          size={size}
          concreteColor={concreteColor}
          rotation={rotation}
          onExportSuccess={(kind) => starTray.reveal(kind)}
        />
      </div>

      <RelatedStickersFan stickerId={selectedStickerMeta.id} displayColor={displayColor} activeColorHex={activeSwatchHex} searchQuery={searchQuery} onSelect={openStickerDetail} />
      <StarPromptTray tray={starTray} stars={stars} trayKey="detail-star-tray" className="sm:px-2.5" />
    </div>
  );
}
