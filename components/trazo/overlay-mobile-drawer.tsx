"use client";

import { useState, type ComponentType, type ReactNode } from "react";

import { overlayDrawerClass } from "@/components/trazo/overlay-layout";
import type { OverlayView } from "@/components/trazo/trazo-experience";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFirstPaint,
  DrawerTitle,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

export type OverlaySlotComponent = ComponentType<{
  className?: string;
  children: ReactNode;
}>;

export interface OverlayMobileDrawerProps {
  open: boolean;
  initialLibrary?: boolean;
  firstPaint?: boolean;
  onOpenChange: (open: boolean) => void;
  onCloseAutoFocus?: (event: Event) => void;
  overlayView: OverlayView;
  renderBody: (slots: {
    Title: OverlaySlotComponent;
    Description: OverlaySlotComponent;
  }) => ReactNode;
}

function FirstPaintTitle({ className, children }: React.ComponentProps<"h2">) {
  return <h2 className={className}>{children}</h2>;
}

function FirstPaintDescription({ className, children }: React.ComponentProps<"p">) {
  return <p className={className}>{children}</p>;
}

export function OverlayMobileDrawer({
  open,
  initialLibrary = false,
  firstPaint = false,
  onOpenChange,
  onCloseAutoFocus,
  overlayView,
  renderBody,
}: OverlayMobileDrawerProps) {
  const [skipOpenAnimation, setSkipOpenAnimation] = useState(initialLibrary);
  if (skipOpenAnimation && !open) setSkipOpenAnimation(false);

  const className = cn(
    overlayDrawerClass,
    overlayView === "grid" ? "h-[84dvh]" : "max-h-[90dvh]",
  );
  const body = (
    <div className="flex min-h-0 flex-1 flex-col pt-1">
      {renderBody(firstPaint
        ? { Title: FirstPaintTitle, Description: FirstPaintDescription }
        : { Title: DrawerTitle, Description: DrawerDescription })}
    </div>
  );

  if (firstPaint) {
    return <DrawerFirstPaint className={className}>{body}</DrawerFirstPaint>;
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        skipOpenAnimation={skipOpenAnimation}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={onCloseAutoFocus}
        className={className}
      >
        {body}
      </DrawerContent>
    </Drawer>
  );
}
