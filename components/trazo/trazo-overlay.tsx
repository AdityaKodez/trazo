"use client";

import dynamic from "next/dynamic";
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { AnimatePresence, m, useIsPresent, useReducedMotion } from "motion/react";

import { LibraryPalette } from "@/components/trazo/overlay-library";
import {
  overlayDialogClass,
  overlayTransitionDuration,
  overlayTransitionEase,
  useOverlayLayout,
} from "@/components/trazo/overlay-layout";
import { OverlayMobileDrawer } from "@/components/trazo/overlay-mobile-drawer";
import type { LibraryPosition, SlotComponent } from "@/components/trazo/overlay-shared";
import {
  useTrazoActions,
  useTrazoCanvasState,
  useTrazoOverlayState,
  type OverlayView,
} from "@/components/trazo/trazo-experience";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const LazyStickerDetailView = dynamic(() =>
  import("@/components/trazo/overlay-detail").then((mod) => mod.StickerDetailView),
);
const LazyAgentSkillView = dynamic(() =>
  import("@/components/trazo/overlay-skill").then((mod) => mod.AgentSkillView),
);

function attachPaletteScrollIndicator() {
  const timers = new Map<HTMLElement, number>();
  function onScroll(event: Event) {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.classList.contains("palette-scroll")) return;
    target.setAttribute("data-scrolling", "true");
    const existing = timers.get(target);
    if (existing !== undefined) window.clearTimeout(existing);
    timers.set(target, window.setTimeout(() => {
      target.removeAttribute("data-scrolling");
      timers.delete(target);
    }, 700));
  }
  document.addEventListener("scroll", onScroll, { capture: true, passive: true });
  return () => {
    document.removeEventListener("scroll", onScroll, { capture: true });
    for (const [el, timer] of timers) {
      window.clearTimeout(timer);
      el.removeAttribute("data-scrolling");
    }
    timers.clear();
  };
}

function OverlayPanel({
  Title,
  Description,
  view,
  isMobile,
  stars,
  position,
  onPositionChange,
}: {
  Title: SlotComponent;
  Description: SlotComponent;
  view: OverlayView;
  isMobile: boolean;
  stars: number | null;
  position: LibraryPosition;
  onPositionChange: (position: LibraryPosition) => void;
}) {
  const active = useIsPresent();
  const reduceMotion = useReducedMotion();
  const offset = reduceMotion ? 0 : view === "grid" ? -12 : 12;
  const PanelTitle = active ? Title : "h2";
  const PanelDescription = active ? Description : "p";

  return (
    <m.div
      data-trazo-overlay-view={view}
      inert={!active}
      tabIndex={-1}
      initial={{ opacity: reduceMotion ? 1 : 0, transform: `translateX(${offset}px)` }}
      animate={{ opacity: 1, transform: "translateX(0px)" }}
      exit={{ opacity: 0, transform: `translateX(${-offset}px)` }}
      transition={{ duration: reduceMotion ? 0 : overlayTransitionDuration / 1000, ease: overlayTransitionEase }}
      className={cn("flex min-h-0 min-w-0 flex-1 flex-col outline-none", !active && "pointer-events-none absolute inset-0")}
    >
      {view === "grid" || view === "bookmarks" ? (
        <LibraryPalette
          Title={PanelTitle}
          Description={PanelDescription}
          isMobile={isMobile}
          bookmarks={view === "bookmarks"}
          stars={stars}
          position={position}
          onPositionChange={onPositionChange}
        />
      ) : view === "detail" ? (
        <LazyStickerDetailView Title={PanelTitle} Description={PanelDescription} stars={stars} />
      ) : (
        <LazyAgentSkillView Title={PanelTitle} Description={PanelDescription} isMobile={isMobile} />
      )}
    </m.div>
  );
}

function OverlayBody({
  Title,
  Description,
  isMobile,
  stars,
}: {
  Title: SlotComponent;
  Description: SlotComponent;
  isMobile: boolean;
  stars: number | null;
}) {
  const { overlayOpen, overlayView } = useTrazoOverlayState();
  const bodyRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<LibraryPosition>({ top: 0, left: 0, selectedId: null });
  const [bookmarksPosition, setBookmarksPosition] = useState<LibraryPosition>({ top: 0, left: 0, selectedId: null });
  const bookmarks = overlayView === "bookmarks";
  const previousView = useRef(overlayView);

  useLayoutEffect(() => {
    const changed = previousView.current !== overlayView;
    previousView.current = overlayView;
    if (!changed || !overlayOpen) return;
    const body = bodyRef.current;
    if (!body) return;
    if (document.activeElement === document.body || body.contains(document.activeElement)) {
      const current = body.querySelector<HTMLElement>(`[data-trazo-overlay-view="${overlayView}"]:not([inert])`);
      const gridControl = !isMobile && current?.querySelector<HTMLElement>('[role="combobox"], [role="listbox"][tabindex="0"]');
      (gridControl || current)?.focus({ preventScroll: true });
    }
  }, [isMobile, overlayOpen, overlayView]);

  return (
    <div ref={bodyRef} className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <AnimatePresence initial={false}>
        <OverlayPanel
          key={overlayView}
          view={overlayView}
          Title={Title}
          Description={Description}
          isMobile={isMobile}
          stars={stars}
          position={bookmarks ? bookmarksPosition : position}
          onPositionChange={bookmarks ? setBookmarksPosition : setPosition}
        />
      </AnimatePresence>
    </div>
  );
}

export const TrazoOverlay = memo(function TrazoOverlay({
  stars,
  initialLibrary,
}: {
  stars: number | null;
  initialLibrary: boolean;
}) {
  const { overlayOpen, overlayView } = useTrazoOverlayState();
  const { locatedSticker } = useTrazoCanvasState();
  const { setOverlayOpen } = useTrazoActions();
  const layout = useOverlayLayout(initialLibrary);
  const lastHandledLocateSeqRef = useRef(0);

  const handleCloseAutoFocus = useCallback((event: Event) => {
    if (!locatedSticker || locatedSticker.seq === lastHandledLocateSeqRef.current) return;
    lastHandledLocateSeqRef.current = locatedSticker.seq;
    event.preventDefault();
  }, [locatedSticker]);

  const renderMobileBody = useCallback(
    ({ Title, Description }: { Title: SlotComponent; Description: SlotComponent }) => (
      <OverlayBody Title={Title} Description={Description} isMobile stars={stars} />
    ),
    [stars],
  );

  useEffect(() => attachPaletteScrollIndicator(), []);

  if (layout !== "desktop") {
    return (
      <OverlayMobileDrawer
        open={overlayOpen}
        initialLibrary={initialLibrary}
        firstPaint={layout === "first-paint"}
        onOpenChange={setOverlayOpen}
        onCloseAutoFocus={handleCloseAutoFocus}
        overlayView={overlayView}
        renderBody={renderMobileBody}
      />
    );
  }

  return (
    <Dialog open={overlayOpen} onOpenChange={setOverlayOpen}>
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={(event) => {
          if (overlayView !== "detail" || !(event.target instanceof HTMLElement)) return;
          event.preventDefault();
          event.target.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={handleCloseAutoFocus}
        className={cn(
          overlayDialogClass,
          overlayView === "grid" ? "w-[min(640px,calc(100%-2rem))]" : "w-[min(480px,calc(100%-2rem))]",
        )}
      >
        <OverlayBody Title={DialogTitle} Description={DialogDescription} isMobile={false} stars={stars} />
      </DialogContent>
    </Dialog>
  );
});
