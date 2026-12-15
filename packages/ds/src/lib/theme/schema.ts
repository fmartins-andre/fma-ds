// Theme format for the curated themes in src/themes/*.json and the theme editor
// (apps/web). Shaped after tweakcn's ThemeStyles (https://github.com/jnsahaj/tweakcn,
// Apache-2.0), but with this repo's extra status tokens (info/success/warning)
// and the non-color settings lifted out of light/dark, since they're shared by both.

import { z } from "zod";

/** Every color a theme must define, per mode. Same list as tests/required-tokens.ts. */
export const COLOR_TOKENS = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "primary-text",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "destructive-foreground",
  "destructive-text",
  "info",
  "info-foreground",
  "info-text",
  "success",
  "success-foreground",
  "success-text",
  "warning",
  "warning-foreground",
  "warning-text",
  "brand",
  "brand-foreground",
  "brand-text",
  "neutral",
  "neutral-foreground",
  "neutral-text",
  "border",
  "input",
  "ring",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
  "sidebar",
  "sidebar-foreground",
  "sidebar-primary",
  "sidebar-primary-foreground",
  "sidebar-accent",
  "sidebar-accent-foreground",
  "sidebar-border",
  "sidebar-ring",
] as const;

export type ColorToken = (typeof COLOR_TOKENS)[number];

export const ThemeColorsSchema = z.object(
  Object.fromEntries(COLOR_TOKENS.map((token) => [token, z.string().min(1)])) as Record<
    ColorToken,
    z.ZodString
  >,
);

export type ThemeColors = z.infer<typeof ThemeColorsSchema>;

/**
 * Layered box-shadow recipe (tweakcn's): one base shadow that every Tailwind
 * shadow-* size is derived from. Lengths are CSS lengths ("4px"), opacity is 0–1.
 */
export const ThemeShadowSchema = z.object({
  color: z.string().min(1),
  opacity: z.number().min(0).max(1),
  blur: z.string(),
  spread: z.string(),
  offsetX: z.string(),
  offsetY: z.string(),
});

export type ThemeShadow = z.infer<typeof ThemeShadowSchema>;

export const ThemeFontsSchema = z.object({
  sans: z.string().optional(),
  serif: z.string().optional(),
  mono: z.string().optional(),
  /** Headings (font-heading); unset → same as sans. */
  heading: z.string().optional(),
});

export type ThemeFonts = z.infer<typeof ThemeFontsSchema>;

const Percent = z
  .string()
  .regex(/^\d+(\.\d+)?%$/, 'a percentage like "42%"')
  .refine((value) => Number.parseFloat(value) <= 100, "a percentage from 0% to 100%");

// How far a spotlight gradient's far end moves toward the other variant; the contrast gate checks it.
const SpotlightMix = Percent.refine(
  (value) => Number.parseFloat(value) <= 50,
  "a percentage from 0% to 50%",
);

/** Spotlight surfaces: the fill and a mask texture (catalog name, or an inline svg). The tone is never the theme's. */
export const ThemeSpotlightSchema = z
  .object({
    fill: z.enum(["none", "flat", "gradient"]),
    texture: z
      .union([
        z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
        z.object({
          svg: z.string().min(1),
          size: z.string().regex(/^\d+(\.\d+)?px \d+(\.\d+)?px$/),
        }),
      ])
      .optional(),
    // Multiplies each surface's own texture opacity (1 = as the component sets it), on light and on
    // dark surfaces; in between, the CSS blends them by the surface's text lightness.
    textureOpacity: z
      .object({ light: z.number().min(0).max(4), dark: z.number().min(0).max(4) })
      .optional(),
    // Turns the texture's pattern (degrees) everywhere; where it sits and fades stays the same.
    textureRotate: z.number().min(-180).max(180).optional(),
    // Degrees added to each surface's own gradient angle, so vertical and horizontal ones turn together.
    gradientRotate: z.number().min(-180).max(180).optional(),
    // How far the gradient's far end moves toward the other variant (solid toward soft, soft toward
    // solid); unset = 25%.
    gradientMix: SpotlightMix.optional(),
    // The sidebar's own rotation, mix and texture scale (one surface, so one scale); each unset
    // value follows the general one.
    sidebar: z
      .object({
        gradientRotate: z.number().min(-180).max(180).optional(),
        gradientMix: SpotlightMix.optional(),
        textureOpacity: z.number().min(0).max(4).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export type ThemeSpotlight = z.infer<typeof ThemeSpotlightSchema>;

export const ThemeSchema = z.object({
  name: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "kebab-case"),
  title: z.string().min(1),
  description: z.string().min(1),
  // Same meaning as ComponentMetaSchema.source; "third-party" needs `origin`.
  source: z.enum(["original", "third-party"]).default("original"),
  origin: z.string().optional(),
  tags: z.array(z.string()).default([]),
  // Optional settings: when absent the theme leaves them alone (styles.css /
  // Tailwind defaults apply), so the registry item doesn't override them either.
  fonts: ThemeFontsSchema.default({}),
  radius: z.string(),
  spacing: z.string().optional(),
  letterSpacing: z.string().optional(),
  shadow: z.object({ light: ThemeShadowSchema, dark: ThemeShadowSchema }).optional(),
  // Tone recipe: share of the tone's `-text` in icons and dots, and the soft tint per mode.
  iconMix: Percent.optional(),
  softMix: z.object({ light: Percent, dark: Percent }).optional(),
  // Form fields: share of `--input` (the field border) in the field fill, per mode.
  inputMix: z.object({ light: Percent, dark: Percent }).optional(),
  spotlight: ThemeSpotlightSchema.optional(),
  light: ThemeColorsSchema,
  dark: ThemeColorsSchema,
});

export type Theme = z.infer<typeof ThemeSchema>;
export type ThemeInput = z.input<typeof ThemeSchema>;
export type ThemeMode = "light" | "dark";
