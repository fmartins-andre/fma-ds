export const TONES = [
  "brand",
  "primary",
  "neutral",
  "success",
  "warning",
  "info",
  "destructive",
] as const;
export type Tone = (typeof TONES)[number];

export const VARIANTS = ["solid", "soft", "outline", "ghost"] as const;
export type Variant = (typeof VARIANTS)[number];

/** `solid` reads as the main action (primary); the quieter variants stay neutral. */
export function defaultTone(variant: Variant): Tone {
  return variant === "solid" ? "primary" : "neutral";
}

// Every class is written out in full, per tone: Tailwind only generates the classes it finds
// literally in the source, so building them in a loop or a template literal would produce no
// CSS. Colored tones: soft = the tone over --tone-base (--tone-soft-mix, 10% light / 28%
// dark), soft hover = 1.8 × / 1.4 × that, line = 38% / 45%, icon = the tone toward its -text by
// --tone-icon-mix. Tailwind arbitrary values write spaces as underscores.
// Soft, soft hover and line mix with --tone-base, a gray with the card's lightness and no chroma,
// computed by the theme (lib/theme/css.ts): mixing with --background itself would pull every tint
// toward the page's hue (an orange soft on a blue-gray page reads beige). --background is only
// the fallback. Outline recipes paint no fill (bg-transparent), only the line.
// The literal percentages (10%, 28%, 38, 45, 42%, 1.8) are pinned against `TONE_MIX` by
// tests/lib/tone.test.ts (lib/theme is unpublished, so this file can't import it); classes must
// stay literal for Tailwind (the tone-literal gate is a proxy for generation).
// Neutral follows the same recipe on its own tokens, with one exception: the outline border is
// --border, so a neutral outline matches the inputs (the 38% / 45% mix would be much darker).
const neutral = [
  "[--tone:var(--neutral)]",
  "[--tone-foreground:var(--neutral-foreground)]",
  "[--tone-shade:var(--neutral-shade)]",
  "[--tone-soft:color-mix(in_oklab,var(--neutral)_var(--tone-soft-mix,10%),var(--tone-base,var(--background)))]",
  "dark:[--tone-soft:color-mix(in_oklab,var(--neutral)_var(--tone-soft-mix,28%),var(--tone-base,var(--background)))]",
  "[--tone-soft-hover:color-mix(in_oklab,var(--neutral)_calc(var(--tone-soft-mix,10%)_*_1.8),var(--tone-base,var(--background)))]",
  "dark:[--tone-soft-hover:color-mix(in_oklab,var(--neutral)_calc(var(--tone-soft-mix,28%)_*_1.4),var(--tone-base,var(--background)))]",
  "[--tone-line:var(--border)]",
  "[--tone-hover:var(--tone-soft)]",
  "[--tone-text:var(--neutral-text)]",
  "[--tone-icon:color-mix(in_oklab,var(--neutral),var(--neutral-text)_var(--tone-icon-mix,42%))]",
].join(" ");

/**
 * Class strings that map a tone to the `--tone-*` variables the variant recipes read.
 * Dark values come from the `dark:` variant.
 */
export const toneVariants: Record<Tone, string> = {
  brand: [
    "[--tone:var(--brand)]",
    "[--tone-foreground:var(--brand-foreground)]",
    "[--tone-shade:var(--brand-shade)]",
    "[--tone-soft:color-mix(in_oklab,var(--brand)_var(--tone-soft-mix,10%),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft:color-mix(in_oklab,var(--brand)_var(--tone-soft-mix,28%),var(--tone-base,var(--background)))]",
    "[--tone-soft-hover:color-mix(in_oklab,var(--brand)_calc(var(--tone-soft-mix,10%)_*_1.8),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft-hover:color-mix(in_oklab,var(--brand)_calc(var(--tone-soft-mix,28%)_*_1.4),var(--tone-base,var(--background)))]",
    "[--tone-line:color-mix(in_oklab,var(--brand)_38%,var(--tone-base,var(--background)))]",
    "dark:[--tone-line:color-mix(in_oklab,var(--brand)_45%,var(--tone-base,var(--background)))]",
    "[--tone-hover:var(--tone-soft)]",
    "[--tone-text:var(--brand-text)]",
    "[--tone-icon:color-mix(in_oklab,var(--brand),var(--brand-text)_var(--tone-icon-mix,42%))]",
  ].join(" "),
  primary: [
    "[--tone:var(--primary)]",
    "[--tone-foreground:var(--primary-foreground)]",
    "[--tone-shade:var(--primary-shade)]",
    "[--tone-soft:color-mix(in_oklab,var(--primary)_var(--tone-soft-mix,10%),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft:color-mix(in_oklab,var(--primary)_var(--tone-soft-mix,28%),var(--tone-base,var(--background)))]",
    "[--tone-soft-hover:color-mix(in_oklab,var(--primary)_calc(var(--tone-soft-mix,10%)_*_1.8),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft-hover:color-mix(in_oklab,var(--primary)_calc(var(--tone-soft-mix,28%)_*_1.4),var(--tone-base,var(--background)))]",
    "[--tone-line:color-mix(in_oklab,var(--primary)_38%,var(--tone-base,var(--background)))]",
    "dark:[--tone-line:color-mix(in_oklab,var(--primary)_45%,var(--tone-base,var(--background)))]",
    "[--tone-hover:var(--tone-soft)]",
    "[--tone-text:var(--primary-text)]",
    "[--tone-icon:color-mix(in_oklab,var(--primary),var(--primary-text)_var(--tone-icon-mix,42%))]",
  ].join(" "),
  neutral,
  success: [
    "[--tone:var(--success)]",
    "[--tone-foreground:var(--success-foreground)]",
    "[--tone-shade:var(--success-shade)]",
    "[--tone-soft:color-mix(in_oklab,var(--success)_var(--tone-soft-mix,10%),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft:color-mix(in_oklab,var(--success)_var(--tone-soft-mix,28%),var(--tone-base,var(--background)))]",
    "[--tone-soft-hover:color-mix(in_oklab,var(--success)_calc(var(--tone-soft-mix,10%)_*_1.8),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft-hover:color-mix(in_oklab,var(--success)_calc(var(--tone-soft-mix,28%)_*_1.4),var(--tone-base,var(--background)))]",
    "[--tone-line:color-mix(in_oklab,var(--success)_38%,var(--tone-base,var(--background)))]",
    "dark:[--tone-line:color-mix(in_oklab,var(--success)_45%,var(--tone-base,var(--background)))]",
    "[--tone-hover:var(--tone-soft)]",
    "[--tone-text:var(--success-text)]",
    "[--tone-icon:color-mix(in_oklab,var(--success),var(--success-text)_var(--tone-icon-mix,42%))]",
  ].join(" "),
  warning: [
    "[--tone:var(--warning)]",
    "[--tone-foreground:var(--warning-foreground)]",
    "[--tone-shade:var(--warning-shade)]",
    "[--tone-soft:color-mix(in_oklab,var(--warning)_var(--tone-soft-mix,10%),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft:color-mix(in_oklab,var(--warning)_var(--tone-soft-mix,28%),var(--tone-base,var(--background)))]",
    "[--tone-soft-hover:color-mix(in_oklab,var(--warning)_calc(var(--tone-soft-mix,10%)_*_1.8),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft-hover:color-mix(in_oklab,var(--warning)_calc(var(--tone-soft-mix,28%)_*_1.4),var(--tone-base,var(--background)))]",
    "[--tone-line:color-mix(in_oklab,var(--warning)_38%,var(--tone-base,var(--background)))]",
    "dark:[--tone-line:color-mix(in_oklab,var(--warning)_45%,var(--tone-base,var(--background)))]",
    "[--tone-hover:var(--tone-soft)]",
    "[--tone-text:var(--warning-text)]",
    "[--tone-icon:color-mix(in_oklab,var(--warning),var(--warning-text)_var(--tone-icon-mix,42%))]",
  ].join(" "),
  info: [
    "[--tone:var(--info)]",
    "[--tone-foreground:var(--info-foreground)]",
    "[--tone-shade:var(--info-shade)]",
    "[--tone-soft:color-mix(in_oklab,var(--info)_var(--tone-soft-mix,10%),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft:color-mix(in_oklab,var(--info)_var(--tone-soft-mix,28%),var(--tone-base,var(--background)))]",
    "[--tone-soft-hover:color-mix(in_oklab,var(--info)_calc(var(--tone-soft-mix,10%)_*_1.8),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft-hover:color-mix(in_oklab,var(--info)_calc(var(--tone-soft-mix,28%)_*_1.4),var(--tone-base,var(--background)))]",
    "[--tone-line:color-mix(in_oklab,var(--info)_38%,var(--tone-base,var(--background)))]",
    "dark:[--tone-line:color-mix(in_oklab,var(--info)_45%,var(--tone-base,var(--background)))]",
    "[--tone-hover:var(--tone-soft)]",
    "[--tone-text:var(--info-text)]",
    "[--tone-icon:color-mix(in_oklab,var(--info),var(--info-text)_var(--tone-icon-mix,42%))]",
  ].join(" "),
  destructive: [
    "[--tone:var(--destructive)]",
    "[--tone-foreground:var(--destructive-foreground)]",
    "[--tone-shade:var(--destructive-shade)]",
    "[--tone-soft:color-mix(in_oklab,var(--destructive)_var(--tone-soft-mix,10%),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft:color-mix(in_oklab,var(--destructive)_var(--tone-soft-mix,28%),var(--tone-base,var(--background)))]",
    "[--tone-soft-hover:color-mix(in_oklab,var(--destructive)_calc(var(--tone-soft-mix,10%)_*_1.8),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft-hover:color-mix(in_oklab,var(--destructive)_calc(var(--tone-soft-mix,28%)_*_1.4),var(--tone-base,var(--background)))]",
    "[--tone-line:color-mix(in_oklab,var(--destructive)_38%,var(--tone-base,var(--background)))]",
    "dark:[--tone-line:color-mix(in_oklab,var(--destructive)_45%,var(--tone-base,var(--background)))]",
    "[--tone-hover:var(--tone-soft)]",
    "[--tone-text:var(--destructive-text)]",
    "[--tone-icon:color-mix(in_oklab,var(--destructive),var(--destructive-text)_var(--tone-icon-mix,42%))]",
  ].join(" "),
};

/** What a control sits on: the page (today), or the full color or the soft of its own tone. */
export const SURFACES = ["page", "solid", "soft"] as const;
export type Surface = (typeof SURFACES)[number];

// On its tone's own surface the control reads the same --tone-* it already has, reassigned.
// Generic (no per-tone class): it goes after toneVariants[tone] in cn, which drops the replaced
// variables; the dark: copies replace the dark: ones toneVariants sets. The solid variant on the
// solid surface (inverted) can't live here: swapping --tone and --tone-foreground on one element
// is a cycle, so it is a compound variant of each component's recipe.
// Solid: hover and soft move toward --tone-shade (away from the text, see toneShade); text, icon
// and line come from --tone-foreground. Soft: the soft and the hover go back to the base.
export const toneSurface: Record<Surface, string> = {
  page: "",
  solid: [
    "[--tone-text:var(--tone-foreground)]",
    "[--tone-icon:var(--tone-foreground)]",
    "[--tone-line:color-mix(in_oklab,var(--tone),var(--tone-foreground)_45%)]",
    "dark:[--tone-line:color-mix(in_oklab,var(--tone),var(--tone-foreground)_45%)]",
    "[--tone-hover:color-mix(in_oklab,var(--tone),var(--tone-shade,var(--tone-foreground))_12%)]",
    "[--tone-soft:color-mix(in_oklab,var(--tone),var(--tone-shade,var(--tone-foreground))_15%)]",
    "dark:[--tone-soft:color-mix(in_oklab,var(--tone),var(--tone-shade,var(--tone-foreground))_15%)]",
    "[--tone-soft-hover:color-mix(in_oklab,var(--tone),var(--tone-shade,var(--tone-foreground))_25%)]",
    "dark:[--tone-soft-hover:color-mix(in_oklab,var(--tone),var(--tone-shade,var(--tone-foreground))_25%)]",
  ].join(" "),
  soft: [
    "[--tone-soft:var(--tone-base,var(--background))]",
    "dark:[--tone-soft:var(--tone-base,var(--background))]",
    "[--tone-soft-hover:color-mix(in_oklab,var(--tone)_calc(var(--tone-soft-mix,10%)_*_0.4),var(--tone-base,var(--background)))]",
    "dark:[--tone-soft-hover:color-mix(in_oklab,var(--tone)_calc(var(--tone-soft-mix,28%)_*_0.4),var(--tone-base,var(--background)))]",
    "[--tone-hover:var(--tone-base,var(--background))]",
  ].join(" "),
};
