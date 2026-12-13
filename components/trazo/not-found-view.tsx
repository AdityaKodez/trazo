"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { findStickerMeta, STICKER_COUNT } from "trazo/meta";

import { GitHubLogo } from "@/components/trazo/icons";
import { LocaleSwitcher } from "@/components/trazo/locale-switcher";
import { ArrowLeft, RotateCw } from "@/components/trazo/overlay-icons";
import { TrazoMark } from "@/components/trazo/trazo-logo";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getMessages } from "@/config/i18n/messages";
import { getLocalizedStickerName } from "@/config/i18n/stickers";
import { findPaletteOption } from "@/config/palette";
import { siteConfig } from "@/config/site";
import { playLocateShakeSound } from "@/lib/sound";
import { useLocale } from "@/lib/use-locale";
import { cn } from "@/lib/utils";

const easeOutQuart = [0.23, 1, 0.32, 1] as const;
const copyEase = [0.22, 1, 0.36, 1] as const;
const enterSpring = { type: "spring", stiffness: 380, damping: 30 } as const;
const flipSpring = { type: "spring", stiffness: 420, damping: 24, mass: 0.55 } as const;
const stickerSpring = { type: "spring", stiffness: 520, damping: 20, mass: 0.48 } as const;
const PILL_CLASS = "pointer-events-auto flex items-center rounded-[18px] bg-popover/95 p-1 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_12px_30px_-10px_rgba(0,0,0,0.14)] ring-1 ring-foreground/[0.07] backdrop-blur-sm sm:rounded-[20px]";
const MIX_PALETTE = findPaletteOption("mix");
const ZERO_STICKER_IDS = ["flapjack-octopus", "baby-squid", "daisy-cat", "little-green-alien", "starfish", "heart-cat", "pearl-clam", "puffy-cloud"] as const;
const SHAKE_KEYFRAMES = { rotate: [0, -14, 14, -10, 9, -5, 3, 0], y: [0, -5, -7, -5, -3, -1, 0, 0], scale: [1, 1.12, 1.11, 1.09, 1.05, 1.02, 1, 1] };
const SHAKE_TRANSITION = { duration: 0.55, ease: "easeOut" as const };

interface OrbitItem {
  id: string;
  rotate: number;
  delay: number;
  sizeClass: string;
  positionClass: string;
  note?: string;
  notePositionClass?: string;
}

const ORBIT_STICKERS: readonly OrbitItem[] = [
  { id: "question-mark", rotate: -12, delay: 0.08, sizeClass: "size-[58px] md:size-[78px] lg:size-[88px]", positionClass: "left-[6%] top-[13%] md:left-1/2 md:top-1/2 md:-translate-x-[310px] md:-translate-y-[215px] lg:-translate-x-[385px] lg:-translate-y-[215px]", note: "wrong turn?", notePositionClass: "-top-5 left-1/2 -translate-x-1/2" },
  { id: "puffy-cloud", rotate: 7, delay: 0.12, sizeClass: "size-[60px] md:size-[80px] lg:size-[90px]", positionClass: "right-[6%] top-[12%] md:left-1/2 md:right-auto md:top-1/2 md:translate-x-[230px] md:-translate-y-[215px] lg:translate-x-[295px] lg:-translate-y-[215px]" },
  { id: "sea-bubble", rotate: -8, delay: 0.16, sizeClass: "size-[54px] md:size-[72px] lg:size-[82px]", positionClass: "bottom-[11%] left-[7%] md:bottom-auto md:left-1/2 md:top-1/2 md:-translate-x-[295px] md:translate-y-[145px] lg:-translate-x-[375px] lg:translate-y-[140px]" },
  { id: "curly-arrow", rotate: -9, delay: 0.2, sizeClass: "size-[56px] md:size-[76px] lg:size-[86px]", positionClass: "bottom-[11%] right-[7%] md:bottom-auto md:left-1/2 md:right-auto md:top-1/2 md:translate-x-[220px] md:translate-y-[145px] lg:translate-x-[290px] lg:translate-y-[140px]", note: "canvas is that way", notePositionClass: "-bottom-5 left-1/2 -translate-x-1/2" },
  { id: "baby-squid", rotate: -7, delay: 0.14, sizeClass: "size-[82px] lg:size-[98px]", positionClass: "hidden md:block md:left-1/2 md:top-1/2 md:-translate-x-[355px] md:-translate-y-[42px] lg:-translate-x-[455px] lg:-translate-y-[52px]" },
  { id: "bowtie-cat", rotate: 6, delay: 0.18, sizeClass: "size-[82px] lg:size-[98px]", positionClass: "hidden md:block md:left-1/2 md:top-1/2 md:translate-x-[272px] md:-translate-y-[38px] lg:translate-x-[355px] lg:-translate-y-[48px]" },
  { id: "spiral", rotate: -14, delay: 0.24, sizeClass: "size-[72px]", positionClass: "hidden lg:block lg:left-1/2 lg:top-1/2 lg:-translate-x-[255px] lg:-translate-y-[265px]" },
  { id: "sparkle-four", rotate: 11, delay: 0.26, sizeClass: "size-[68px]", positionClass: "hidden lg:block lg:left-1/2 lg:top-1/2 lg:translate-x-[190px] lg:-translate-y-[260px]" },
  { id: "seahorse", rotate: -6, delay: 0.28, sizeClass: "size-[96px]", positionClass: "hidden xl:block xl:left-1/2 xl:top-1/2 xl:-translate-x-[580px] xl:-translate-y-[165px]" },
  { id: "sun-burst", rotate: 8, delay: 0.3, sizeClass: "size-[84px]", positionClass: "hidden xl:block xl:left-1/2 xl:top-1/2 xl:translate-x-[475px] xl:-translate-y-[170px]" },
  { id: "flower-red", rotate: -8, delay: 0.32, sizeClass: "size-[82px]", positionClass: "hidden xl:block xl:left-1/2 xl:top-1/2 xl:-translate-x-[555px] xl:translate-y-[95px]" },
  { id: "dolphin", rotate: 7, delay: 0.34, sizeClass: "size-[104px]", positionClass: "hidden xl:block xl:left-1/2 xl:top-1/2 xl:translate-x-[470px] xl:translate-y-[90px]" },
] as const;

function GitHubPillLink({ ariaLabel, tooltip }: { ariaLabel: string; tooltip: string }) {
  const reduceMotion = useReducedMotion();
  const [flipped, setFlipped] = useState(false);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <a
          href={siteConfig.github}
          target="_blank"
          rel="noopener noreferrer"
          onPointerEnter={() => setFlipped(true)}
          onPointerLeave={() => setFlipped(false)}
          onFocus={() => setFlipped(true)}
          onBlur={() => setFlipped(false)}
          aria-label={ariaLabel}
          className="group flex h-8 items-center gap-1.5 rounded-[14px] px-2.5 text-xs font-medium text-foreground outline-none micro-transition hover:bg-muted active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:gap-2 sm:px-3"
        >
          <span aria-hidden className="relative flex size-[22px] shrink-0 items-center justify-center [perspective:260px]">
            <m.span
              animate={{ rotateY: flipped ? 180 : 0, scale: flipped && !reduceMotion ? 1.12 : 1 }}
              transition={reduceMotion ? { duration: 0 } : flipSpring}
              className="relative flex size-full items-center justify-center [transform-style:preserve-3d]"
            >
              <span className="absolute inset-0 flex items-center justify-center [backface-visibility:hidden]">
                <GitHubLogo className="size-[17px] text-foreground" />
              </span>
              <span className="absolute inset-0 flex items-center justify-center [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <Image src="/library/starfish/sticker.svg" alt="" width={22} height={22} unoptimized draggable={false} className="size-[22px] -rotate-6" />
              </span>
            </m.span>
          </span>
          <span className="text-muted-foreground transition-colors group-hover:text-foreground">GitHub</span>
        </a>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="end"><p>{tooltip}</p></TooltipContent>
    </Tooltip>
  );
}

function NotFoundHeader({ reduceMotion }: { reduceMotion: boolean | null }) {
  const locale = useLocale();
  const t = getMessages(locale).notFound;
  const headerInitial = reduceMotion ? false : { opacity: 0, y: -12, scale: 0.96 };

  return (
    <header className="pointer-events-none fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-30 flex items-center justify-between gap-2 sm:inset-x-4 sm:top-[max(1rem,env(safe-area-inset-top))]">
      <m.div initial={headerInitial} animate={{ opacity: 1, y: 0, scale: 1 }} transition={reduceMotion ? { duration: 0 } : { ...enterSpring, delay: 0.08 }} className={PILL_CLASS}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link href="/" aria-label={t.backToCanvasAriaLabel} className="group flex h-8 items-center gap-0.5 rounded-[14px] pl-1 pr-2.5 outline-none micro-transition hover:bg-muted active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:pl-1 sm:pr-3">
              <TrazoMark option={MIX_PALETTE} className="size-7 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-rotate-6 group-hover:scale-105 sm:size-8" />
              <span className="font-hand text-[19px] font-bold leading-none tracking-[-0.02em] text-foreground sm:text-[20px]">trazo</span>
            </Link>
          </TooltipTrigger>
          <TooltipContent side="bottom" align="start"><p>{t.backToCanvasTooltip}</p></TooltipContent>
        </Tooltip>
      </m.div>
      <m.div initial={headerInitial} animate={{ opacity: 1, y: 0, scale: 1 }} transition={reduceMotion ? { duration: 0 } : { ...enterSpring, delay: 0.14 }} className="flex items-center gap-1.5 sm:gap-2">
        <LocaleSwitcher />
        <div className={PILL_CLASS}>
          <GitHubPillLink ariaLabel={t.githubAriaLabel} tooltip={t.githubTooltip} />
        </div>
      </m.div>
    </header>
  );
}

function OrbitSticker({ item, displayName, wiggleAriaLabel, noteText, isCjk, shuffleSeq, onPoke }: { item: OrbitItem; displayName: string; wiggleAriaLabel: string; noteText?: string; isCjk: boolean; shuffleSeq: number; onPoke: () => void }) {
  const reduceMotion = useReducedMotion();
  const [wiggleSeq, setWiggleSeq] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const hoverTilt = item.rotate + (item.rotate >= 0 ? -8 : 8);

  useEffect(() => {
    if (shuffleSeq === 0 && wiggleSeq === 0) return;
    const startDelay = shuffleSeq > 0 && wiggleSeq === 0 ? Math.round(item.delay * 240) : 0;
    const startTimer = window.setTimeout(() => setIsShaking(true), startDelay);
    const stopTimer = window.setTimeout(() => setIsShaking(false), startDelay + 560);
    return () => { window.clearTimeout(startTimer); window.clearTimeout(stopTimer); };
  }, [item.delay, shuffleSeq, wiggleSeq]);

  return (
    <div className={cn("pointer-events-auto absolute", item.positionClass)}>
      <m.div initial={reduceMotion ? false : { opacity: 0, scale: 0.72, y: 12, rotate: -8 }} animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }} transition={{ type: "spring", duration: 0.44, bounce: 0.34, delay: item.delay }}>
        <m.div animate={isShaking && !reduceMotion ? SHAKE_KEYFRAMES : { rotate: 0, y: 0, scale: 1 }} transition={isShaking && !reduceMotion ? SHAKE_TRANSITION : { duration: 0.16, ease: "easeOut" }}>
          <m.button
            type="button"
            onClick={() => { onPoke(); setWiggleSeq((s) => s + 1); }}
            aria-label={wiggleAriaLabel}
            initial={false}
            animate={{ rotate: item.rotate, scale: 1, y: 0 }}
            whileHover={reduceMotion ? undefined : { scale: 1.16, rotate: hoverTilt, y: -7 }}
            whileTap={reduceMotion ? undefined : { scale: 0.92, rotate: item.rotate, y: -1 }}
            transition={stickerSpring}
            className="group relative flex items-center justify-center rounded-3xl p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-2"
          >
            <Image src={`/library/${item.id}/sticker.svg`} alt="" aria-hidden="true" width={104} height={104} unoptimized draggable={false} className={cn("pointer-events-none relative z-10 drop-shadow-[0_2px_3px_rgba(0,0,0,0.04)] transition-[filter] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] sm:group-hover:drop-shadow-[0_10px_14px_rgba(0,0,0,0.14)]", item.sizeClass)} />
            <span aria-hidden="true" className="pointer-events-none absolute -bottom-6 left-1/2 z-20 hidden -translate-x-1/2 translate-y-1.5 scale-95 whitespace-nowrap rounded-full bg-foreground px-2.5 py-0.5 text-[11px] font-medium text-background opacity-0 shadow-sm transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:scale-100 group-focus-visible:opacity-100 sm:block">
              {displayName}
            </span>
            {noteText ? (
              <span aria-hidden className={cn("pointer-events-none absolute hidden whitespace-nowrap leading-none text-muted-foreground/80 transition-colors duration-150 lg:block lg:group-hover:text-foreground", isCjk ? "text-xs font-medium" : "font-hand text-[13.5px] font-medium", item.notePositionClass)}>
                {noteText}
              </span>
            ) : null}
          </m.button>
        </m.div>
      </m.div>
    </div>
  );
}

function NotFoundHeroDigits({ activeZeroId, onCycle, reduceMotion, ariaLabel, tooltip, errorSrLabel }: { activeZeroId: string; onCycle: () => void; reduceMotion: boolean | null; ariaLabel: string; tooltip: string; errorSrLabel: string }) {
  return (
    <m.div initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.3, ease: easeOutQuart }} className="relative flex items-center justify-center gap-0.5 sm:gap-1.5">
      <span aria-hidden className="-rotate-6 font-hand text-[88px] font-bold leading-[0.86] tracking-[-0.03em] text-foreground sm:text-[118px]">4</span>
      <Tooltip>
        <TooltipTrigger asChild>
          <m.button
            type="button"
            onClick={onCycle}
            aria-label={ariaLabel}
            whileHover={reduceMotion ? undefined : { scale: 1.1, rotate: -5, y: -5 }}
            whileTap={reduceMotion ? undefined : { scale: 0.9, rotate: 4 }}
            transition={stickerSpring}
            className="group relative flex size-[112px] items-center justify-center rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-[144px]"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <m.span
                key={activeZeroId}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.65, rotate: -14, y: 8 }}
                animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.65, rotate: 14, y: -8 }}
                transition={{ type: "spring", stiffness: 460, damping: 22, mass: 0.55 }}
                className="flex items-center justify-center"
              >
                <Image src={`/library/${activeZeroId}/sticker.svg`} alt="" aria-hidden="true" width={136} height={136} unoptimized priority draggable={false} className="size-[104px] drop-shadow-[0_3px_5px_rgba(0,0,0,0.06)] transition-[filter] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:drop-shadow-[0_12px_16px_rgba(0,0,0,0.14)] sm:size-[136px]" />
              </m.span>
            </AnimatePresence>
          </m.button>
        </TooltipTrigger>
        <TooltipContent side="top"><p>{tooltip}</p></TooltipContent>
      </Tooltip>
      <span aria-hidden className="rotate-6 font-hand text-[88px] font-bold leading-[0.86] tracking-[-0.03em] text-foreground sm:text-[118px]">4</span>
      <span className="sr-only">{errorSrLabel}</span>
    </m.div>
  );
}

export function NotFoundView() {
  const locale = useLocale();
  const t = getMessages(locale).notFound;
  const isCjk = locale !== "en";
  const reduceMotion = useReducedMotion();
  const [zeroIndex, setZeroIndex] = useState(0);
  const [shuffleSeq, setShuffleSeq] = useState(0);

  const activeZeroId = ZERO_STICKER_IDS[zeroIndex];
  const activeZeroMeta = findStickerMeta(activeZeroId);
  const activeZeroName = activeZeroMeta ? getLocalizedStickerName(activeZeroMeta, locale) : activeZeroId;

  const crossfade = reduceMotion
    ? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0 } }
    : { initial: { opacity: 0, filter: "blur(3px)", y: 2 }, animate: { opacity: 1, filter: "blur(0px)", y: 0 }, exit: { opacity: 0, filter: "blur(3px)", y: -2 }, transition: { duration: 0.18, ease: copyEase } };

  const cycleZero = () => { playLocateShakeSound(0); setZeroIndex((c) => (c + 1) % ZERO_STICKER_IDS.length); };
  const shuffleScene = () => { cycleZero(); setShuffleSeq((s) => s + 1); };

  return (
    <main className="paper-dot-grid relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-background px-4 py-20 select-none">
      <NotFoundHeader reduceMotion={reduceMotion} />
      <div aria-label={t.decorativeStickersAriaLabel} className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {ORBIT_STICKERS.map((item) => {
          const meta = findStickerMeta(item.id);
          const displayName = meta ? getLocalizedStickerName(meta, locale) : item.id;
          return (
            <OrbitSticker
              key={item.id}
              item={item}
              displayName={displayName}
              wiggleAriaLabel={t.wiggleStickerAriaLabel(displayName)}
              noteText={item.note ? (t.orbitNotes[item.id] ?? item.note) : undefined}
              isCjk={isCjk}
              shuffleSeq={shuffleSeq}
              onPoke={() => playLocateShakeSound(0)}
            />
          );
        })}
      </div>
      <section aria-labelledby="not-found-heading" className="relative z-20 flex w-[min(352px,calc(100vw-2rem))] flex-col items-center text-center sm:w-[460px]">
        <NotFoundHeroDigits
          activeZeroId={activeZeroId}
          onCycle={cycleZero}
          reduceMotion={reduceMotion}
          ariaLabel={t.swapZeroAriaLabel(activeZeroName)}
          tooltip={t.swapZeroTooltip(activeZeroName)}
          errorSrLabel={t.errorSrLabel}
        />
        <m.div initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={reduceMotion ? { duration: 0 } : { duration: 0.28, delay: 0.05, ease: easeOutQuart }} className="mt-2 grid min-h-[156px] w-full items-center sm:mt-3 sm:min-h-[172px]">
          <AnimatePresence initial={false}>
            <m.div key={locale} {...crossfade} className="col-start-1 row-start-1 flex w-full flex-col items-center">
              <h1 id="not-found-heading" className={cn("flex min-h-[82px] items-end justify-center text-balance font-bold text-foreground sm:min-h-[108px]", isCjk ? "font-sans text-[26px] leading-[1.28] tracking-[-0.02em] sm:text-[34px] sm:leading-[1.24]" : "font-hand text-[28px] leading-[1.16] tracking-[-0.02em] sm:text-[36px] sm:leading-[1.14]")}>
                {t.headline}
              </h1>
              <p className={cn("mt-2 min-h-[60px] text-pretty text-muted-foreground sm:mt-2.5 sm:min-h-[54px]", isCjk ? "max-w-[320px] font-sans text-[14px] leading-[1.65] sm:max-w-[400px] sm:text-[15px]" : "max-w-[320px] font-hand text-[14.5px] leading-[1.52] sm:max-w-[410px] sm:text-[16px] sm:leading-[1.5]")}>
                {t.subcopy}
              </p>
            </m.div>
          </AnimatePresence>
        </m.div>
        <m.div initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={reduceMotion ? { duration: 0 } : { ...enterSpring, delay: 0.14 }} className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:mt-6">
          <div className="flex items-center rounded-[20px] bg-foreground p-1 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_14px_36px_-10px_rgba(0,0,0,0.18)] ring-1 ring-foreground sm:rounded-[22px] sm:p-1.5">
            <Link href="/" className="flex h-10 items-center gap-2 rounded-2xl px-4 text-[13px] font-medium text-background outline-none micro-transition hover:bg-background/10 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background sm:h-11 sm:px-5 sm:text-sm">
              <ArrowLeft className="size-[16px] shrink-0 sm:size-[17px]" />
              <span>{t.backToCanvasButton}</span>
            </Link>
          </div>
          <div className="flex items-center rounded-[20px] bg-popover/95 p-1 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_14px_36px_-10px_rgba(0,0,0,0.14)] ring-1 ring-foreground/[0.07] backdrop-blur-sm sm:rounded-[22px] sm:p-1.5">
            <button type="button" onClick={shuffleScene} className="group flex h-10 items-center gap-1.5 rounded-2xl px-3.5 text-[13px] font-medium text-muted-foreground outline-none micro-transition hover:bg-muted hover:text-foreground active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring sm:h-11 sm:px-4 sm:text-sm">
              <RotateCw className="size-[15px] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:rotate-45 sm:size-[16px]" />
              <span>{t.swapStickerButton}</span>
            </button>
          </div>
        </m.div>
        <m.div aria-hidden initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={reduceMotion ? { duration: 0 } : { duration: 0.28, delay: 0.24, ease: easeOutQuart }} className="mt-6 flex flex-col items-center gap-1.5 sm:mt-7">
          <div className="grid min-h-[22px] w-full place-items-center sm:min-h-[24px]">
            <AnimatePresence initial={false}>
              <m.p key={locale} {...crossfade} className={cn("col-start-1 row-start-1 leading-none text-muted-foreground/80", isCjk ? "text-xs" : "font-hand text-[13.5px] font-medium sm:text-[14.5px]")}>
                {t.footnote(STICKER_COUNT)}
              </m.p>
            </AnimatePresence>
          </div>
          <svg viewBox="0 0 44 6" width="40" height="5" fill="none" className="opacity-75">
            <path d="M2 3.8C10 1.4 18 5.2 26 2.8C32 1.2 38 3.6 42 2.4" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </m.div>
      </section>
    </main>
  );
}
