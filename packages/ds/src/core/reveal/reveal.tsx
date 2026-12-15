"use client";

import { cn } from "cn";
import * as React from "react";

type RevealProps = React.ComponentProps<"div"> & { isOpen: boolean };

/**
 * Opens and closes its children with a height and fade transition, no trigger.
 * Always mounted: closed, it is `inert` and `aria-hidden`, and keeps the last
 * content it showed so that content doesn't change while it fades out.
 */
function Reveal({ isOpen, className, children, ...props }: RevealProps) {
  // shortcut: re-renders once per parent render while open; only the last open frame is kept.
  const [shown, setShown] = React.useState(children);
  if (isOpen && shown !== children) setShown(children);

  return (
    <div
      data-slot="reveal"
      className={cn(
        "grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity,margin] duration-200 ease-out motion-reduce:transition-none data-open:grid-rows-[1fr] data-open:opacity-100",
        className,
      )}
      {...props}
      data-open={isOpen || undefined}
      inert={!isOpen}
      aria-hidden={!isOpen || undefined}
    >
      <div data-slot="reveal-content" className="min-h-0 overflow-hidden">
        {isOpen ? children : shown}
      </div>
    </div>
  );
}

export { Reveal };
