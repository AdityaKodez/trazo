"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { m, useReducedMotion } from "motion/react";
import { CHROME_DARK_SURFACE } from "@/components/trazo/chrome-surfaces";
import { cn } from "@/lib/utils";

type SavedCollectionToolbarProps = {
  label: string;
  isMobile: boolean;
  alwaysVisible: boolean;
  keepExpanded: boolean;
  children: ReactNode;
};

export function SavedCollectionToolbar({
  alwaysVisible,
  children,
  ...props
}: SavedCollectionToolbarProps) {
  if (!alwaysVisible) return <ExpandableSavedCollectionToolbar {...props}>{children}</ExpandableSavedCollectionToolbar>;

  return (
    <div
      data-saved-toolbar=""
      data-expanded="true"
      data-vaul-no-drag=""
      className={cn(CHROME_DARK_SURFACE, "absolute bottom-3 left-1/2 z-10 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-1 p-1")}
    >
      {children}
    </div>
  );
}

function ExpandableSavedCollectionToolbar({
  label,
  isMobile,
  keepExpanded,
  children,
}: Omit<SavedCollectionToolbarProps, "alwaysVisible">) {
  const [open, setOpen] = useState(false);
  const expanded = keepExpanded || open;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const controlsId = useId();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open || keepExpanded) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      triggerRef.current?.focus();
      setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    // Run before the drawer/dialog's document-level Escape dismissal.
    window.addEventListener("keydown", closeWithEscape, true);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      window.removeEventListener("keydown", closeWithEscape, true);
    };
  }, [keepExpanded, open]);

  return (
    <div
      ref={rootRef}
      data-saved-toolbar=""
      data-expanded={expanded}
      data-vaul-no-drag=""
      className="absolute bottom-3 left-1/2 z-10 w-max max-w-[calc(100%-1rem)] -translate-x-1/2"
      style={{ pointerEvents: expanded ? "auto" : "none" }}
      onPointerEnter={(event) => {
        if (!isMobile && event.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (!isMobile && event.pointerType === "mouse" && !rootRef.current?.contains(document.activeElement)) {
          setOpen(false);
        }
      }}
      onFocusCapture={() => setOpen(true)}
      onBlurCapture={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <m.span
        aria-hidden="true"
        layout={reduceMotion ? false : "size"}
        initial={false}
        animate={{ scaleX: expanded ? 1 : 0.25, scaleY: expanded ? 1 : 0.2 }}
        transition={reduceMotion ? { duration: 0 } : { type: "spring", duration: 0.28, bounce: 0.1 }}
        style={{ transformOrigin: "50% 100%" }}
        className={cn(CHROME_DARK_SURFACE, "pointer-events-none absolute inset-0")}
      />
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={expanded}
        aria-controls={controlsId}
        onClick={() => setOpen(true)}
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
