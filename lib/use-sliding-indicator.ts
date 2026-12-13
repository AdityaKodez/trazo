"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

const SLIDE_TRANSITION =
  "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), width 220ms cubic-bezier(0.22, 1, 0.36, 1), height 220ms cubic-bezier(0.22, 1, 0.36, 1)";

export function useSlidingIndicator(
  activeKey: string | number | null,
  reduceMotion?: boolean | null,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const itemRefs = useRef(new Map<string | number, HTMLElement>());
  const hasMeasuredRef = useRef(false);

  const registerItem = useCallback(
    (key: string | number) => (el: HTMLElement | null) => {
      if (el) itemRefs.current.set(key, el);
      else itemRefs.current.delete(key);
    },
    [],
  );

  useLayoutEffect(() => {
    const indicator = indicatorRef.current;
    const container = containerRef.current;
    if (!indicator || !container) return;

    const sync = () => {
      if (activeKey === null) {
        indicator.style.opacity = "0";
        return;
      }
      const el = itemRefs.current.get(activeKey);
      if (!el) {
        indicator.style.opacity = "0";
        return;
      }
      const animate = hasMeasuredRef.current && !reduceMotion;
      indicator.style.transition = animate ? SLIDE_TRANSITION : "none";
      indicator.style.width = `${el.offsetWidth}px`;
      indicator.style.height = `${el.offsetHeight}px`;
      indicator.style.transform = `translate3d(${el.offsetLeft}px, ${el.offsetTop}px, 0)`;
      indicator.style.opacity = "1";
      hasMeasuredRef.current = true;
    };

    sync();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(sync);
    observer.observe(container);
    return () => observer.disconnect();
  }, [activeKey, reduceMotion]);

  return { containerRef, indicatorRef, registerItem };
}
