"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import * as React from "react";
import {
  TabList as TabListPrimitive,
  TabListStateContext,
  TabPanel as TabPanelPrimitive,
  Tab as TabPrimitive,
  Tabs as TabsPrimitive,
} from "react-aria-components";
import { Button } from "@/core/button/button";
import { type ScrollSide, useScrollOverflow } from "@/hooks/use-scroll-overflow";
import { defaultTone, type Tone, toneVariants } from "@/lib/tone";

function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive>) {
  return (
    <TabsPrimitive
      data-slot="tabs"
      className={cn("group/tabs flex gap-2 data-horizontal:flex-col", className)}
      {...props}
    />
  );
}

const tabsListVariantsConfig = {
  variant: {
    soft: "bg-(--tone-soft)",
    solid: "bg-(--tone)",
    ghost: "bg-transparent",
  },
};

// The shape comes from `--tabs-radius` and `--tabs-item-px`, only read here: set on `<Tabs>`
// they reach the list and the indicator, which sits beside it, not inside it.
const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit items-center justify-center gap-1 rounded-[var(--tabs-radius,var(--radius-lg))] px-1 py-[3px] text-muted-foreground group-data-horizontal/tabs:h-8 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=ghost]:rounded-none",
  {
    variants: tabsListVariantsConfig,
    defaultVariants: {
      variant: "soft",
    },
  },
);

/**
 * The selection: a segment behind the selected tab (`soft`, `solid`) or an underline in the
 * tone (`ghost`; in the text color on the neutral tone). One element for the whole list,
 * placed from the selected tab's layout box (`--x`, `--y`, `--w`, `--h`), so it slides
 * straight from tab to tab; `motion-reduce` turns that off.
 */
const tabsIndicatorVariants = cva(
  "pointer-events-none absolute top-0 left-0 z-0 transition-[translate,width,height] duration-200 ease-in-out motion-reduce:transition-none",
  {
    variants: {
      variant: {
        soft: "h-(--h) w-(--w) rounded-[calc(var(--tabs-radius,calc(var(--radius-md)_+_3px))_-_3px)] bg-background shadow-sm [translate:var(--x)_var(--y)] dark:border dark:border-border dark:bg-input-background",
        solid:
          "h-(--h) w-(--w) rounded-[calc(var(--tabs-radius,calc(var(--radius-md)_+_3px))_-_3px)] bg-background shadow-sm [translate:var(--x)_var(--y)]",
        // just below the tab (horizontal) or past its end (vertical)
        ghost:
          "bg-(--tone) group-data-horizontal/tabs:h-0.5 group-data-horizontal/tabs:w-(--w) group-data-horizontal/tabs:[translate:var(--x)_calc(var(--y)+var(--h)+2px)] group-data-vertical/tabs:h-[calc(var(--h)-2px)] group-data-vertical/tabs:w-0.5 group-data-vertical/tabs:[translate:calc(var(--x)+var(--w)+1px)_calc(var(--y)+1px)]",
      },
    },
  },
);

type TabBox = { x: number; y: number; w: number; h: number };

/**
 * Horizontal tabs that don't fit scroll sideways, keeping the selected one in view; an
 * arrow on each side that hides tabs turns a page (pointer only, as the keyboard reaches
 * every tab, and not on small screens, where the strip is swiped). `min-w-full` spreads
 * the tabs over the whole width while they fit.
 */
function TabsList({
  className,
  variant,
  tone,
  ...props
}: React.ComponentProps<typeof TabListPrimitive> &
  VariantProps<typeof tabsListVariants> & { tone?: Tone }) {
  const look = variant ?? "soft";
  const color = tone ?? defaultTone(look);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const { canScrollStart, canScrollEnd, scrollToward, reveal } = useScrollOverflow(scrollRef);
  const selectedKey = React.useContext(TabListStateContext)?.selectedKey;

  // Bring the selected tab into view inside the strip, without scrolling the page;
  // again whenever the strip resizes (e.g. once web fonts load).
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run when the selection changes
  React.useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const revealSelected = () => {
      const selected = scroller.querySelector("[role=tab][data-selected]");
      if (selected) reveal(selected);
    };
    revealSelected();
    const observer = new ResizeObserver(revealSelected);
    for (const element of [scroller, scroller.firstElementChild]) {
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [selectedKey, reveal]);

  // Where the selection indicator goes: the selected tab's box inside the scroller (its
  // offset parent), which page scroll, surrounding layout shifts and ancestor transforms
  // (a dialog zooming in) don't change. Measured before paint, and again when the strip or
  // its tabs resize.
  const [selectedBox, setSelectedBox] = React.useState<TabBox | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run when the selection changes
  React.useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const measure = () => {
      const tab = scroller.querySelector<HTMLElement>("[role=tab][data-selected]");
      const box = tab && {
        x: tab.offsetLeft,
        y: tab.offsetTop,
        w: tab.offsetWidth,
        h: tab.offsetHeight,
      };
      setSelectedBox((prev) =>
        box &&
        prev &&
        Object.keys(box).every((k) => box[k as keyof TabBox] === prev[k as keyof TabBox])
          ? prev
          : box,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    for (const element of scroller.querySelectorAll("[role=tablist], [role=tab]")) {
      observer.observe(element);
    }
    return () => observer.disconnect();
  }, [selectedKey]);

  return (
    <div
      data-slot="tabs-list-container"
      // the tone's variables reach both the list and the indicator
      className={cn("relative flex max-w-full min-w-0", toneVariants[color])}
    >
      <div
        ref={scrollRef}
        data-overflow-start={canScrollStart || undefined}
        data-overflow-end={canScrollEnd || undefined}
        className={cn(
          "relative flex min-w-0 flex-1",
          // the vertical padding (pulled back by the margin) leaves room for what the
          // scroller would clip: focus rings and the ghost variant's underline
          "group-data-horizontal/tabs:-my-1 group-data-horizontal/tabs:overflow-x-auto group-data-horizontal/tabs:py-1",
          // no scrollbar; the side that hides tabs fades out (a mask, so it works on any
          // surface), clear under the arrow, and keeps clear of it (`scroll-padding`)
          "scroll-px-12 [scrollbar-width:none] [--fade-dir:right] [--fade-end:0px] [--fade-start:0px] [mask-image:linear-gradient(to_var(--fade-dir),transparent_calc(var(--fade-start)*0.6),#000_var(--fade-start),#000_calc(100%-var(--fade-end)),transparent_calc(100%-var(--fade-end)*0.6))] data-overflow-end:[--fade-end:--spacing(12)] data-overflow-start:[--fade-start:--spacing(12)] rtl:[--fade-dir:left] [&::-webkit-scrollbar]:hidden",
        )}
      >
        <TabListPrimitive
          data-slot="tabs-list"
          data-variant={look}
          className={cn(tabsListVariants({ variant: look }), className)}
          {...props}
        />
        {selectedBox && (
          <span
            aria-hidden="true"
            data-slot="tabs-indicator"
            className={cn(
              tabsIndicatorVariants({ variant: look }),
              look === "ghost" && color === "neutral" && "bg-foreground",
            )}
            style={
              {
                "--x": `${selectedBox.x}px`,
                "--y": `${selectedBox.y}px`,
                "--w": `${selectedBox.w}px`,
                "--h": `${selectedBox.h}px`,
              } as React.CSSProperties
            }
          />
        )}
      </div>
      {canScrollStart && <ScrollArrow side="start" onPress={() => scrollToward("start")} />}
      {canScrollEnd && <ScrollArrow side="end" onPress={() => scrollToward("end")} />}
    </div>
  );
}

/**
 * Turns a page toward its side. Hidden from assistive tech and the tab order: the
 * keyboard already reaches (and reveals) every tab.
 */
function ScrollArrow({ side, onPress }: { side: ScrollSide; onPress: () => void }) {
  return (
    <div
      aria-hidden="true"
      data-slot="tabs-scroll-arrow"
      data-side={side}
      className={cn(
        "absolute inset-y-0 flex items-center max-sm:hidden",
        side === "start" ? "start-0" : "end-0",
      )}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        excludeFromTabOrder
        preventFocusOnPress
        onPress={onPress}
        className="rtl:[&_svg]:rotate-180"
      >
        {side === "start" ? <ChevronLeftIcon /> : <ChevronRightIcon />}
      </Button>
    </div>
  );
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabPrimitive>) {
  return (
    <TabPrimitive
      data-slot="tabs-trigger"
      className={cn(
        // `z-10`: above the list's selection indicator; the label color changes in step with it
        "relative z-10 inline-flex h-[calc(100%-1px)] flex-1 cursor-default items-center justify-center gap-1.5 rounded-[calc(var(--tabs-radius,calc(var(--radius-md)_+_3px))_-_3px)] border border-transparent px-[var(--tabs-item-px,--spacing(1.5))] py-0.5 text-sm font-medium whitespace-nowrap text-foreground/80 transition-[color,border-color,box-shadow] duration-200 ease-in-out group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 dark:text-foreground/90 dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        // the current tab reads in the tone, hovered or not
        "data-selected:text-(color:--tone-text) data-selected:hover:text-(color:--tone-text) dark:data-selected:text-(color:--tone-text) dark:data-selected:hover:text-(color:--tone-text)",
        // The other variants recolor only the tabs that aren't current: `data-selected` adds no
        // specificity, so a variant rule would otherwise beat it.
        // ghost: quieter, with no strip under the labels
        "group-data-[variant=ghost]/tabs-list:not-data-selected:text-foreground/60 dark:group-data-[variant=ghost]/tabs-list:not-data-selected:text-muted-foreground",
        // solid: on the full tone, in its foreground. The text is at full strength already, so a
        // hovered tab gets a fill (on the current one it would cover the segment below)
        "group-data-[variant=solid]/tabs-list:px-[var(--tabs-item-px,--spacing(4))] group-data-[variant=solid]/tabs-list:not-data-selected:text-(color:--tone-foreground) group-data-[variant=solid]/tabs-list:not-data-selected:hover:text-(color:--tone-foreground) dark:group-data-[variant=solid]/tabs-list:not-data-selected:text-(color:--tone-foreground) dark:group-data-[variant=solid]/tabs-list:not-data-selected:hover:text-(color:--tone-foreground) group-data-[variant=solid]/tabs-list:not-data-selected:data-hovered:bg-[color-mix(in_oklab,var(--tone),var(--tone-shade,var(--tone-foreground))_12%)]",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabPanelPrimitive>) {
  return (
    <TabPanelPrimitive
      data-slot="tabs-content"
      className={cn(
        // the panel that comes in fades in (not the first one)
        "flex-1 text-sm outline-none data-entering:animate-in data-entering:fade-in-0 data-entering:duration-200 motion-reduce:data-entering:animate-none",
        className,
      )}
      {...props}
    />
  );
}

export { Tabs, TabsContent, TabsList, TabsTrigger, tabsListVariants, tabsListVariantsConfig };
