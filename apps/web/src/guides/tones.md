Colored components share two props: `variant` picks the surface and `tone` picks the color. Every tone works in every variant a component supports, so `<Badge variant="soft" tone="success">` and `<Alert variant="soft" tone="success">` read as the same status.

## Variants and tones

| `variant` | Looks like | Hover |
| --- | --- | --- |
| `solid` | Filled with the tone, text in the tone's `-foreground` | 85% of the tone |
| `soft` | A light tint of the tone, no border, text in the tone | A stronger tint |
| `outline` | A border in the tone with no fill (the surface behind shows through), text in the tone | The soft tint |
| `ghost` | No surface, text in the tone | The soft tint |

The soft tint and the outline border keep the tone's hue: they mix the tone with a hue-less gray at the card's lightness (`--tone-base`, computed by the theme), not with the page background, so a bluish or warm page doesn't turn an orange warning beige. The soft tint is opaque; the outline paints no fill.

`tone` is one of `brand`, `primary`, `neutral`, `success`, `warning`, `info` or `destructive`. When you leave it out, it is `primary` for `solid` and `neutral` for the other variants, so `<Button variant="outline">` stays neutral.

| Component | Variants | Default |
| --- | --- | --- |
| Button, LinkButton | solid, soft, outline, ghost | solid / primary |
| Badge | solid, soft, outline, ghost | solid / primary |
| IconTile | solid, soft, outline, ghost | outline / neutral |
| Alert | solid, soft, outline | outline / neutral |
| Glance | solid, soft, outline | outline / neutral |
| Bubble | solid, soft, outline | solid / primary |
| Tabs, TabNav | soft, solid, ghost | soft / neutral |

In `Tabs` and `TabNav` the variant styles the strip (`ghost` is an underline) and the current tab reads in the tone; see [Tabs and sub-pages](/docs/tabs).

A ghost Badge is a colored dot before plain text, and a ghost IconTile is just the icon, at the tile's size. Switching variants never changes a component's size, so you can swap them on hover or selection without moving the layout.

The colors come from your theme: each tone has its color, a `-foreground` for text on the solid color and a `-text` for text in the tone. See [Themes](/docs/theming) for the tokens and how to adjust them.

Spotlight surfaces (a header filled by the theme) take the tone and the variant of the component that marks them: `spotlight` (or `"solid"`, the same value) paints the full tone, `spotlight="soft"` its light tint with the in-tone text, `spotlight="ghost"` keeps the component's background, with the in-tone text and the gradient ending on the light tint. Unlike the Button's `soft` and `ghost`, the default tone is `primary` in every variant, since a neutral tint would barely show. The `Sidebar` is the exception: it keeps its own colors, and its `tone` (`sidebar-primary` or `primary`) only picks where the gradient ends. See [Spotlight](/docs/theming#spotlight).

## Choosing one

- **Main action**: `solid`, in `primary`. One per area.
- **Other actions**: `outline` or `ghost`, neutral. `soft` with `tone="primary"` for a second action of the same family.
- **Destructive action**: `solid` with `tone="destructive"` in a confirmation; `ghost` or `outline` with the same tone when it sits among other actions.
- **Status** (badges, alerts): `soft` in the status tone. Ghost badges for dense lists and select items.
- **Brand**: the theme's second identity color, for announcements and labels like "New" or "Pro", never for status.

## On the tone's own surface

A control inside a surface of its own tone (an action in an `Alert`, a call to action on a brand card) takes `surface`: `"solid"` over the tone's full color, `"soft"` over its soft. `Button` and `Toggle` accept it; the default, `"page"`, is the normal look.

```tsx
<Alert variant="solid" tone="brand">
  <AlertTitle>Your first order</AlertTitle>
  <AlertDescription>
    <div className="mt-2 flex gap-2">
      <Button tone="brand" surface="solid">Get started</Button>
      <Button variant="ghost" tone="brand" surface="solid">Later</Button>
    </div>
  </AlertDescription>
</Alert>
```

- **On solid**: the solid button inverts (the `-foreground` fills it and the tone writes on it); soft, outline and ghost write in the `-foreground`, and their hover and fill move toward black or white, away from the text, so the contrast grows. The theme works out that direction for each tone (`--<tone>-shade`).
- **On soft**: solid stays as it is; the soft fill and the outline and ghost hover go back to the card's base, where the `-text` was made to read.
- **Same tone only**: a `success` button on a `brand` surface has no recipe. Pick another variant or set the colors with `className`.

## Coming from the old variants

The old variant names are gone, with no aliases. Updating a component means updating its call sites:

| Before | Now |
| --- | --- |
| `variant="default"` (except Tabs and TabNav) | `variant="solid"`, or leave it out |
| Tabs, TabNav `default` | `variant="soft"`, or leave it out |
| Tabs, TabNav `line` | `variant="ghost"` |
| Tabs, TabNav `primary` | `variant="solid"` |
| Button `secondary` | `variant="soft"`, with `tone="primary"` for an action of the same family |
| Button `destructive` | `variant="solid" tone="destructive"` |
| Button or Badge `link` | `variant="ghost" tone="primary"` |
| Badge `secondary`, `muted` | `variant="soft"` |
| Badge `muted-outline` | `variant="outline"` |
| Badge `success`, `info`… | `tone="success"`, `tone="info"`… |
| Badge `success-light`… | `variant="soft" tone="success"`… |
| Badge `success-outline`… | `variant="outline" tone="success"`… |
| Badge `success-dot`… | `variant="ghost" tone="success"`… |
| Alert `default` | leave `variant` out (outline) |
| Alert `success`, `warning`, `info`, `destructive` | `variant="soft"` with that tone |
| Alert `brand` | `variant="solid" tone="brand"` |
| Alert or Badge `invert` | `variant="solid" tone="neutral"` |
| IconTile `soft` | `variant="soft" tone="primary"` (plain `soft` is now neutral) |
| IconTile `className="text-success"`, `bg-*` | `tone="success"` |
| IconTile `elevated`, `frame` | `outline` or `soft` |
| Glance `tone="default"` | leave `tone` out |
| Stat, StatCard `tone="default"` | leave `tone` out |
| Stat, StatCard `tone="muted"` | `tone="neutral"` |
| Bubble `secondary`, `muted` | `variant="soft" tone="neutral"` |
| Bubble `tinted` | `variant="soft" tone="primary"` |
| Bubble `destructive` | `variant="soft" tone="destructive"` |

Selectors on `data-variant` with the old Tabs and TabNav names, like `data-[variant=line]` or `group-data-[variant=primary]`, stop matching with no type error.

Update your theme together with the components (see [Updating items](/docs/updating)): the new variants read tokens that older themes don't have. The neutral tone now has its own tokens (`--neutral`, `--neutral-foreground`, `--neutral-text`); its soft tint and hovers no longer use `--muted`.

## Your own components

Install `@fma-ds/tone` to give your components the same API. `toneVariants[tone]` sets the `--tone-*` CSS variables, and your variant classes read them:

```tsx
import { cn } from "cn";
import { defaultTone, type Tone, toneVariants, type Variant } from "@/lib/fma-ds/tone";

const surface: Record<Variant, string> = {
  solid:
    "bg-(--tone) text-(color:--tone-foreground) hover:bg-[color-mix(in_oklab,var(--tone)_85%,var(--background))]",
  soft: "bg-(--tone-soft) text-(color:--tone-text) hover:bg-(--tone-soft-hover)",
  outline: "border-(--tone-line) text-(color:--tone-text) hover:bg-(--tone-hover)",
  ghost: "text-(color:--tone-text) hover:bg-(--tone-hover)",
};

export function Chip({
  variant = "soft",
  tone,
  className,
  ...props
}: React.ComponentProps<"span"> & { variant?: Variant; tone?: Tone }) {
  return (
    <span
      className={cn(
        "border border-transparent",
        surface[variant],
        toneVariants[tone ?? defaultTone(variant)],
        className,
      )}
      {...props}
    />
  );
}
```

Keep the transparent border on every variant, so the size doesn't change. `--tone-icon` colors icons and dots.
