"use client";

import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import type { OverlayView } from "@/components/trazo/trazo-experience";

const mobileQuery = "(max-width: 639px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getIsMobile() {
  return window.matchMedia(mobileQuery).matches;
}

function getServerIsMobile() {
  return false;
}

export function useIsMobile() {
  return useSyncExternalStore(subscribe, getIsMobile, getServerIsMobile);
}

function getOverlayLayout() {
  return getIsMobile() ? "mobile" : "desktop";
}

export function useOverlayLayout(initialLibrary: boolean) {
  return useSyncExternalStore(
    subscribe,
    getOverlayLayout,
    () => initialLibrary ? "first-paint" : "desktop",
  );
}

export const overlayTransitionDuration = 160;
export const overlayTransitionEase = [0.22, 0.61, 0.36, 1] as const;

export function useOverlayResize(view: OverlayView, open: boolean, reduceMotion: boolean | null) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const previousSize = useRef<{ width: number; height: number } | null>(null);
  const resize = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const shell = bodyRef.current?.closest<HTMLElement>(
      '[data-slot="drawer-content"], [data-slot="dialog-content"]',
    );
    if (!shell || !open) {
      resize.current?.cancel();
      resize.current = null;
      previousSize.current = null;
      return;
    }

    // Dimensions ignore the shell's own entrance and swipe transforms.
    const measure = () => ({ width: shell.offsetWidth, height: shell.offsetHeight });
    const from = resize.current ? measure() : previousSize.current;
    resize.current?.cancel();
    const to = measure();
    previousSize.current = to;

    if (!reduceMotion && from && (from.width !== to.width || from.height !== to.height)) {
      const animation = shell.animate([
        { width: `${from.width}px`, height: `${from.height}px` },
        { width: `${to.width}px`, height: `${to.height}px` },
      ], {
        duration: overlayTransitionDuration,
        easing: `cubic-bezier(${overlayTransitionEase.join(",")})`,
      });
      resize.current = animation;
      animation.onfinish = () => {
        if (resize.current !== animation) return;
        resize.current = null;
        previousSize.current = measure();
      };
    } else {
      resize.current = null;
    }

    const observer = new ResizeObserver(() => {
      if (!resize.current) previousSize.current = measure();
    });
    observer.observe(shell);
    return () => observer.disconnect();
  }, [open, reduceMotion, view]);

  useLayoutEffect(() => () => resize.current?.cancel(), []);

  return bodyRef;
}

export const overlayDialogClass =
  "top-[12dvh] flex max-h-[calc(88dvh-1.25rem)] max-w-none translate-y-0 flex-col gap-0 overflow-hidden rounded-[22px] bg-[color-mix(in_oklab,var(--muted)_75%,var(--background))] p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.06),0_20px_50px_-14px_rgba(0,0,0,0.22)] ring-1 ring-inset ring-foreground/[0.08] transition-[--scrollbar-alpha] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] sm:p-1.5";

export const overlayDrawerClass =
  "bg-[color-mix(in_oklab,var(--muted)_75%,var(--background))] px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]";

export const overlayCardClass =
  "palette-scroll flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto rounded-[16px] bg-background p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-inset ring-foreground/[0.07] sm:gap-4 sm:p-4";
