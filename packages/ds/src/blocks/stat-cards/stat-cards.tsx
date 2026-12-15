"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";
import {
  Button as ButtonPrimitive,
  type ButtonProps as ButtonPrimitiveProps,
  Link as LinkPrimitive,
  type LinkProps as LinkPrimitiveProps,
  ToggleButtonGroup,
  type ToggleButtonGroupProps,
  ToggleButton as ToggleButtonPrimitive,
  type ToggleButtonProps as ToggleButtonPrimitiveProps,
} from "react-aria-components";
import { IconTile } from "@/core/icon-tile/icon-tile";
import { Skeleton } from "@/core/skeleton/skeleton";
import { type DictionaryNamespace, useFmaMessages } from "@/lib/i18n/i18n";
import { type Tone, toneVariants } from "@/lib/tone";
import { type SpotlightProps, spotlightAttr } from "@/styles/spotlight/spotlight-props";

type StatLabels = {
  /** Read by screen readers while a value loads. */
  loading: string;
  /** Read by screen readers in place of the "—" of an unavailable value. */
  unavailable: string;
};

export type StatCardsConfig = { labels: StatLabels };

declare global {
  interface FmaNamespaces {
    statCards: StatCardsConfig;
  }
}

export const statCardsEn: DictionaryNamespace<StatCardsConfig> = {
  labels: {
    loading: "Loading",
    unavailable: "Not available",
  },
};

type StatI18n = { labels?: Partial<StatLabels> };

const StatLabelsContext = React.createContext<StatLabels | null>(null);

function useMergedLabels(i18n?: StatI18n) {
  return useFmaMessages("statCards", statCardsEn, i18n).labels;
}

/**
 * The tone tints the icon with the tone's color and the value with its `*-text`, which keeps text
 * contrast on the card surface. Without a tone: a primary icon and the page's text.
 */
const statVariants = cva(
  "group/stat grid min-w-0 grid-cols-[minmax(0,1fr)_auto] content-start items-start gap-x-3 gap-y-1 text-left data-[icon-placement=start]:grid-cols-[auto_minmax(0,1fr)] [--stat-icon:var(--stat-tone-icon,var(--primary))] [--stat-value:var(--stat-tone-value,var(--foreground))]",
  {
    variants: {
      tone: {
        brand: "[--stat-tone-icon:var(--brand)] [--stat-tone-value:var(--brand-text)]",
        primary: "[--stat-tone-icon:var(--primary)] [--stat-tone-value:var(--primary-text)]",
        // The neutral value stays gray like its icon: --neutral-text is the page's foreground.
        neutral: "[--stat-tone-icon:var(--neutral)] [--stat-tone-value:var(--neutral)]",
        success: "[--stat-tone-icon:var(--success)] [--stat-tone-value:var(--success-text)]",
        warning: "[--stat-tone-icon:var(--warning)] [--stat-tone-value:var(--warning-text)]",
        info: "[--stat-tone-icon:var(--info)] [--stat-tone-value:var(--info-text)]",
        destructive:
          "[--stat-tone-icon:var(--destructive)] [--stat-tone-value:var(--destructive-text)]",
      } satisfies Record<Tone, string>,
    },
  },
);

type StatVariantProps = VariantProps<typeof statVariants> & {
  /** `lg` enlarges the value, for a card that highlights a single figure. */
  size?: "default" | "lg";
  /**
   * `start` puts the icon before the label and lines the description up with it. Use it with a
   * `StatIcon`.
   */
  // shortcut: without a StatIcon the empty icon column still takes its gap, so the label is indented; trim it only if someone needs `start` with no icon.
  iconPlacement?: "start" | "end";
};

/** A spotlight card's tone variables (nothing without `spotlight`); no tone paints `primary`. */
function statSpotlightClassName(
  tone: StatVariantProps["tone"],
  spotlight: SpotlightProps["spotlight"],
) {
  return spotlight
    ? cn(
        toneVariants[tone ?? "primary"],
        // The icon tile's surface, computed here where --tone-* are the card's (see StatIcon).
        "[--stat-spotlight-tile:color-mix(in_oklab,var(--tone),var(--tone-shade,var(--tone-foreground))_15%)]",
        "data-[spotlight=ghost]:[--stat-spotlight-tile:var(--tone-base,var(--background))]",
      )
    : undefined;
}

function statAttributes({ tone, size, iconPlacement }: StatVariantProps) {
  return {
    "data-tone": tone,
    "data-size": size ?? "default",
    "data-icon-placement": iconPlacement ?? "end",
  };
}

/** A label, a value and, optionally, an icon and a description. No surface of its own. */
function Stat({
  className,
  tone,
  size,
  iconPlacement,
  ...props
}: React.ComponentProps<"div"> & StatVariantProps) {
  return (
    <div
      data-slot="stat"
      {...statAttributes({ tone, size, iconPlacement })}
      className={cn(statVariants({ tone }), className)}
      {...props}
    />
  );
}

function StatLabel({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="stat-label"
      className={cn(
        "col-start-1 text-sm font-medium text-muted-foreground group-data-[icon-placement=start]/stat:col-start-2",
        "group-data-spotlight/stat:text-[color-mix(in_oklab,var(--spotlight-tone-foreground)_calc(var(--spotlight-on,0)*100%),var(--muted-foreground))]",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The figure, formatted by the app. `isLoading` shows a skeleton and
 * `isUnavailable` a "—" (e.g. a metric that isn't offered yet); both are
 * announced through `i18n.labels`.
 */
function StatValue({
  className,
  isLoading,
  isUnavailable,
  children,
  ...props
}: React.ComponentProps<"div"> & { isLoading?: boolean; isUnavailable?: boolean }) {
  const standalone = useMergedLabels();
  const labels = React.useContext(StatLabelsContext) ?? standalone;
  let content = children;
  if (isLoading) {
    content = (
      <>
        <Skeleton aria-hidden="true" className="h-[1lh] w-16 max-w-full" />
        <span className="sr-only">{labels.loading}</span>
      </>
    );
  } else if (isUnavailable) {
    content = (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{labels.unavailable}</span>
      </>
    );
  }
  return (
    <div
      data-slot="stat-value"
      aria-busy={isLoading || undefined}
      className={cn(
        "col-start-1 font-heading text-2xl leading-tight font-semibold text-(--stat-value) tabular-nums group-data-[icon-placement=start]/stat:col-start-2 group-data-[size=lg]/stat:text-3xl",
        "group-data-spotlight/stat:text-[color-mix(in_oklab,var(--spotlight-tone-foreground)_calc(var(--spotlight-on,0)*100%),var(--stat-value))]",
        isUnavailable && !isLoading && "text-muted-foreground",
        className,
      )}
      {...props}
    >
      {content}
    </div>
  );
}

function StatDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="stat-description"
      className={cn(
        "col-span-full text-xs text-muted-foreground group-data-[icon-placement=start]/stat:col-span-1 group-data-[icon-placement=start]/stat:col-start-2",
        "group-data-spotlight/stat:text-[color-mix(in_oklab,var(--spotlight-tone-foreground)_calc(var(--spotlight-on,0)*80%),var(--muted-foreground))]",
        className,
      )}
      {...props}
    />
  );
}

// The stat's tone lives in `--stat-icon`; the tile reads it through its own --tone-* variables
// (the soft surface mixes it like the tone lib does).
// IconTile sets the neutral tone on itself (light and dark), so the tile overrides both --tone-soft
// classes and reads the card's colors through variables the card computes (StatCard root). On a
// spotlight card the tile takes the tone lib's surface for the card's variant (solid: the tone
// shaded, with the ink for the icon; ghost: the page's backdrop); soft and the fill off keep today's tile.
const statIconToneClassName = [
  "[--tone-icon:var(--stat-icon)]",
  "[--stat-tile-base:color-mix(in_oklab,var(--stat-icon)_var(--tone-soft-mix,10%),var(--tone-base,var(--background)))]",
  "dark:[--stat-tile-base:color-mix(in_oklab,var(--stat-icon)_var(--tone-soft-mix,28%),var(--tone-base,var(--background)))]",
  "[--stat-tile:var(--stat-tile-base)]",
  'group-data-[spotlight=""]/stat:[--stat-tile:color-mix(in_oklab,var(--stat-spotlight-tile)_calc(var(--spotlight-on,0)*100%),var(--stat-tile-base))]',
  "group-data-[spotlight=ghost]/stat:[--stat-tile:color-mix(in_oklab,var(--stat-spotlight-tile)_calc(var(--spotlight-on,0)*100%),var(--stat-tile-base))]",
  "[--tone-soft:var(--stat-tile)] dark:[--tone-soft:var(--stat-tile)]",
  'group-data-[spotlight=""]/stat:[--tone-icon:color-mix(in_oklab,var(--spotlight-tone-foreground)_calc(var(--spotlight-on,0)*100%),var(--stat-icon))]',
].join(" ");

/** The icon, in a `soft` `IconTile` tinted by the stat's tone. */
function StatIcon({ className, ...props }: React.ComponentProps<typeof IconTile>) {
  return (
    <IconTile
      data-slot="stat-icon"
      aria-hidden="true"
      variant="soft"
      size="sm"
      className={cn(
        "col-start-2 row-span-2 row-start-1 group-data-[icon-placement=start]/stat:col-start-1",
        statIconToneClassName,
        className,
      )}
      {...props}
    />
  );
}

/**
 * Lays stats or stat cards out in as many columns as fit (each at least
 * `13rem`), so it works in a page or inside a card without breakpoints. Its
 * `i18n` reaches every value inside.
 */
function StatGrid({
  className,
  i18n,
  ...props
}: React.ComponentProps<"div"> & { i18n?: StatI18n }) {
  const labels = useMergedLabels(i18n);
  return (
    <StatLabelsContext.Provider value={labels}>
      <div data-slot="stat-grid" className={cn(statGridClassName, className)} {...props} />
    </StatLabelsContext.Provider>
  );
}

const statGridClassName =
  "grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] items-stretch gap-4";

const statCardClassName =
  "rounded-xl bg-card p-4 text-sm text-card-foreground data-spotlight:text-[color-mix(in_oklab,var(--spotlight-tone-foreground,var(--card-foreground))_calc(var(--spotlight-on,0)*100%),var(--card-foreground))] ring-1 ring-foreground/10";

/** States shared by the pressable cards: hover, press, keyboard focus, disabled. */
const interactiveCardClassName = [
  "cursor-default outline-none transition-[background-color,box-shadow]",
  "data-hovered:bg-accent/50 data-pressed:bg-accent",
  // A spotlight fill is painted as images over the background color, so its states add an inset
  // shadow (above the images, composed with the ring); transparent with the fill off.
  "data-spotlight:data-hovered:inset-shadow-[0_0_0_999px_color-mix(in_oklab,currentColor_calc(var(--spotlight-on,0)*8%),transparent)]",
  "data-spotlight:data-pressed:inset-shadow-[0_0_0_999px_color-mix(in_oklab,currentColor_calc(var(--spotlight-on,0)*14%),transparent)]",
  "data-focus-visible:ring-3 data-focus-visible:ring-ring/50",
  "data-disabled:cursor-not-allowed data-disabled:opacity-50",
];

/** A static stat on a card surface: the totals above a list or a dashboard. */
function StatCard({
  className,
  tone,
  size,
  iconPlacement,
  spotlight,
  ...props
}: React.ComponentProps<"div"> & StatVariantProps & SpotlightProps) {
  return (
    <div
      data-slot="stat-card"
      {...statAttributes({ tone, size, iconPlacement })}
      data-spotlight={spotlightAttr(spotlight)}
      className={cn(
        statVariants({ tone }),
        statSpotlightClassName(tone, spotlight),
        statCardClassName,
        className,
      )}
      {...props}
    />
  );
}

/**
 * A stat card that does something when pressed: open a dialog or popover
 * (as the child of a `DialogTrigger`), run a callback, etc.
 */
function StatCardButton({
  className,
  tone,
  size,
  iconPlacement,
  spotlight,
  ...props
}: Omit<ButtonPrimitiveProps, "className"> & { className?: string } & StatVariantProps &
  SpotlightProps) {
  return (
    <ButtonPrimitive
      data-slot="stat-card"
      {...statAttributes({ tone, size, iconPlacement })}
      data-spotlight={spotlightAttr(spotlight)}
      className={cn(
        statVariants({ tone }),
        statSpotlightClassName(tone, spotlight),
        statCardClassName,
        interactiveCardClassName,
        className,
      )}
      {...props}
    />
  );
}

/** A stat card that navigates, e.g. to the list already filtered by it. */
function StatCardLink({
  className,
  tone,
  size,
  iconPlacement,
  spotlight,
  ...props
}: Omit<LinkPrimitiveProps, "className"> & { className?: string } & StatVariantProps &
  SpotlightProps) {
  return (
    <LinkPrimitive
      data-slot="stat-card"
      {...statAttributes({ tone, size, iconPlacement })}
      data-spotlight={spotlightAttr(spotlight)}
      className={cn(
        statVariants({ tone }),
        statSpotlightClassName(tone, spotlight),
        statCardClassName,
        interactiveCardClassName,
        className,
      )}
      {...props}
    />
  );
}

/**
 * Stat cards that filter a list. A react-aria `ToggleButtonGroup`:
 * `selectionMode="single"` behaves like radios (one total at a time; add
 * `disallowEmptySelection` to keep one picked), `"multiple"` like checkboxes.
 * Controlled with `selectedKeys`/`onSelectionChange`, so the selection maps
 * to a search param. Laid out like `StatGrid`.
 */
function StatCardGroup({
  className,
  i18n,
  children,
  ...props
}: Omit<ToggleButtonGroupProps, "className" | "children"> & {
  className?: string;
  i18n?: StatI18n;
  children?: React.ReactNode;
}) {
  const labels = useMergedLabels(i18n);
  return (
    <ToggleButtonGroup
      data-slot="stat-card-group"
      className={cn(statGridClassName, className)}
      {...props}
    >
      <StatLabelsContext.Provider value={labels}>{children}</StatLabelsContext.Provider>
    </ToggleButtonGroup>
  );
}

/**
 * One selectable card of a `StatCardGroup`, identified by `id`. Selected, it
 * gets the `accent` surface and a primary ring, thicker than the resting one,
 * so the state doesn't rely on color alone.
 */
function StatCardToggle({
  className,
  tone,
  size,
  iconPlacement,
  spotlight,
  ...props
}: Omit<ToggleButtonPrimitiveProps, "className"> & { className?: string } & StatVariantProps &
  SpotlightProps) {
  return (
    <ToggleButtonPrimitive
      data-slot="stat-card"
      {...statAttributes({ tone, size, iconPlacement })}
      data-spotlight={spotlightAttr(spotlight)}
      className={cn(
        statVariants({ tone }),
        statSpotlightClassName(tone, spotlight),
        statCardClassName,
        interactiveCardClassName,
        "data-selected:bg-accent data-selected:ring-2 data-selected:ring-primary",
        "data-spotlight:data-selected:inset-shadow-[0_0_0_999px_color-mix(in_oklab,currentColor_calc(var(--spotlight-on,0)*14%),transparent)]",
        "data-selected:data-focus-visible:ring-3 data-selected:data-focus-visible:ring-primary",
        className,
      )}
      {...props}
    />
  );
}

export type { StatI18n, StatLabels };
export {
  Stat,
  StatCard,
  StatCardButton,
  StatCardGroup,
  StatCardLink,
  StatCardToggle,
  StatDescription,
  StatGrid,
  StatIcon,
  StatLabel,
  StatValue,
  statVariants,
};
