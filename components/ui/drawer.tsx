"use client";

import * as React from "react";
import { Drawer as DrawerPrimitive } from "vaul";

import { cn } from "@/lib/utils";

const drawerOverlayClass =
  "ui-fade-overlay fixed inset-0 z-50 bg-black/25 supports-backdrop-filter:backdrop-blur-xs";

const drawerContentClass =
  "group/drawer-content fixed z-50 flex h-auto flex-col bg-popover text-sm text-popover-foreground shadow-[0_-12px_40px_-8px_rgba(0,0,0,0.16)] ring-1 ring-inset ring-foreground/10 data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:mt-12 data-[vaul-drawer-direction=bottom]:max-h-[88dvh] data-[vaul-drawer-direction=bottom]:rounded-t-[24px]";

function DrawerHandle() {
  return <div className="mx-auto mb-0.5 mt-2.5 h-1 w-10 shrink-0 rounded-full bg-foreground/15" />;
}

export function Drawer(props: React.ComponentProps<typeof DrawerPrimitive.Root>) {
  return <DrawerPrimitive.Root data-slot="drawer" {...props} />;
}

export function DrawerContent({
  className,
  children,
  skipOpenAnimation,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Content> & {
  skipOpenAnimation?: boolean;
}) {
  const animationClass = skipOpenAnimation ? "data-[state=open]:animate-none!" : undefined;

  return (
    <DrawerPrimitive.Portal>
      <DrawerPrimitive.Overlay
        data-slot="drawer-overlay"
        className={cn(drawerOverlayClass, animationClass)}
      />
      <DrawerPrimitive.Content
        data-slot="drawer-content"
        className={cn(drawerContentClass, animationClass, className)}
        {...props}
      >
        <DrawerHandle />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPrimitive.Portal>
  );
}

export function DrawerFirstPaint({ className, children }: React.ComponentProps<"div">) {
  return (
    <div className="contents sm:hidden">
      <div aria-hidden className={drawerOverlayClass} />
      <div
        inert
        data-trazo-library-first-paint=""
        data-vaul-drawer-direction="bottom"
        className={cn(drawerContentClass, className)}
      >
        <DrawerHandle />
        {children}
      </div>
    </div>
  );
}

export function DrawerTitle({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Title>) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn("text-base font-medium tracking-tight text-foreground", className)}
      {...props}
    />
  );
}

export function DrawerDescription({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Description>) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}
