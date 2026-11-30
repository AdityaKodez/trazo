"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { m, useReducedMotion } from "motion/react";

export function SavedCollectionToolbar({
  label,
  isMobile,
  children,
}: {
  label: string;
  isMobile: boolean;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const controlsId = useId();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!expanded) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setExpanded(false);
      }
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      triggerRef.current?.focus();
      setExpanded(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    // Run before the drawer/dialog's document-level Escape dismissal.
    window.addEventListener("keydown", closeWithEscape, true);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      window.removeEventListener("keydown", closeWithEscape, true);
    };
  }, [expanded]);

  return (
    <div
      ref={rootRef}
      data-saved-toolbar=""
      data-expanded={expanded}
      data-vaul-no-drag=""
      className="absolute bottom-3 left-1/2 z-10 w-max max-w-[calc(100%-1rem)] -translate-x-1/2"
      style={{ pointerEvents: expanded ? "auto" : "none" }}
      onPointerEnter={(event) => {
        if (!isMobile && event.pointerType === "mouse") setExpanded(true);
      }}
      onPointerLeave={(event) => {
        if (!isMobile && event.pointerType === "mouse" && !rootRef.current?.contains(document.activeElement)) {
          setExpanded(false);
        }
      }}
      onFocusCapture={() => setExpanded(true)}
      onBlurCapture={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setExpanded(false);
        }
      }}
    >
      <m.span
        aria-hidden="true"
        initial={false}
        animate={{ scaleX: expanded ? 1 : 0.25, scaleY: expanded ? 1 : 0.2 }}
        transition={reduceMotion ? { duration: 0 } : { type: "spring", duration: 0.28, bounce: 0.1 }}
        style={{ transformOrigin: "50% 100%" }}
        className="pointer-events-none absolute inset-0 rounded-full bg-black shadow-lg"
      />
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={expanded}
        aria-controls={controlsId}
        onClick={() => setExpanded(true)}
        className="absolute -bottom-2.5 left-1/2 h-11 w-20 -translate-x-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ pointerEvents: expanded ? "none" : "auto" }}
      />
      <m.div
        id={controlsId}
        inert={!expanded}
        aria-hidden={!expanded}
        initial={false}
        animate={{ opacity: expanded ? 1 : 0, y: reduceMotion || expanded ? 0 : 5, scale: reduceMotion || expanded ? 1 : 0.98 }}
        transition={{ duration: reduceMotion ? 0.1 : 0.16, ease: [0.23, 1, 0.32, 1] }}
        className="relative inline-flex items-center gap-1 p-1 text-white"
        style={{ pointerEvents: expanded ? "auto" : "none" }}
      >
        {children}
      </m.div>
    </div>
  );
}
