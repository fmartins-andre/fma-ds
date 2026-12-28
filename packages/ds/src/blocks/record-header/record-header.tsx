"use client";

import { cn } from "cn";
import type * as React from "react";
import { DescriptionList } from "@/core/description-list/description-list";

/**
 * The top of a record's detail. One column when narrow; from the block's own `@sm` width,
 * identity and actions share the first row, figure and facts the second. The right column
 * stops at 60%, so many facts wrap instead of squeezing the figure. Without a figure, the facts
 * span the second row, under the identity.
 */
function RecordHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="record-header" className="@container/record-header min-w-0" {...props}>
      <div
        className={cn(
          "grid gap-x-8 gap-y-2 @sm/record-header:grid-cols-[minmax(0,1fr)_fit-content(60%)]",
          // Without a figure the facts have the second row to themselves, under the identity.
          "@sm/record-header:[&:not(:has(>[data-slot=record-header-figure]))>[data-slot=record-header-facts]]:col-span-full @sm/record-header:[&:not(:has(>[data-slot=record-header-figure]))>[data-slot=record-header-facts]]:justify-self-start",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** The type and ID line and the record's title, both from the consumer. */
function RecordHeaderIdentity({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="record-header-identity"
      className={cn("flex min-w-0 flex-col gap-0.5", className)}
      {...props}
    />
  );
}

/** The key figure as text, with the status beside it. */
function RecordHeaderFigure({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="record-header-figure"
      className={cn("flex items-center gap-3 font-semibold text-3xl tabular-nums", className)}
      {...props}
    />
  );
}

/** A few `DescriptionItem`s in a wrapping row, ruled apart in the current text color. */
function RecordHeaderFacts({ className, ...props }: React.ComponentProps<typeof DescriptionList>) {
  return (
    <DescriptionList
      data-slot="record-header-facts"
      className={cn(
        // Every item has the rule; the list starts one rule and gap further left and clips that
        // strip, so the rule never opens a line, wrapped or not.
        "-ml-[calc(1px+var(--spacing)*5)] flex flex-row flex-wrap gap-x-5 gap-y-2 [clip-path:inset(0_0_0_calc(1px+var(--spacing)*5))] *:border-current/25 *:border-l *:pl-5 [&_dd]:tabular-nums",
        "@sm/record-header:col-start-2 @sm/record-header:row-start-2 @sm/record-header:self-end @sm/record-header:justify-self-end",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The record's actions, usually ghost icon buttons with a tooltip. On mobile they close the
 * header and the negative margins line the icon, not its hit area, up with the edge.
 */
function RecordHeaderActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="record-header-actions"
      className={cn(
        "-mb-2 -ml-2 flex flex-wrap gap-1",
        "@sm/record-header:col-start-2 @sm/record-header:row-start-1 @sm/record-header:mb-0 @sm/record-header:ml-0 @sm/record-header:self-center @sm/record-header:justify-self-end",
        className,
      )}
      {...props}
    />
  );
}

export {
  RecordHeader,
  RecordHeaderActions,
  RecordHeaderFacts,
  RecordHeaderFigure,
  RecordHeaderIdentity,
};
