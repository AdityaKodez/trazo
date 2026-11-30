import type { ReactNode } from "react";
import { CHROME_DARK_SURFACE } from "@/components/trazo/chrome-surfaces";
import { cn } from "@/lib/utils";

export function SavedCollectionToolbar({ children }: { children: ReactNode }) {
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
