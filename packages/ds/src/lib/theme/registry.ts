// A Theme as a shadcn `registry:theme` item: `shadcn add <namespace>/theme-<name>`
// writes cssVars.light/dark into the consumer's :root/.dark and cssVars.theme
// into its @theme block. Same shape tweakcn serves from /r/themes/<id>.json.

import type { RegistryItem } from "@fma-ds/registry";
import { DISTRIBUTION } from "@fma-ds/registry/distribution";
import { GATED_TONES, softBase, toneShade } from "./contrast";
import { spotlightVars } from "./css";
import { themeFontPackages } from "./fonts";
import { COLOR_TOKENS, type Theme, type ThemeMode } from "./schema";
import { SHADOW_SIZES, shadowScale } from "./shadows";
import type { TextureCatalog } from "./texture";

export const THEME_ITEM_PREFIX = "theme-";

const TRACKING_SCALE = {
  "tracking-tighter": "calc(var(--tracking-normal) - 0.05em)",
  "tracking-tight": "calc(var(--tracking-normal) - 0.025em)",
  "tracking-wide": "calc(var(--tracking-normal) + 0.025em)",
  "tracking-wider": "calc(var(--tracking-normal) + 0.05em)",
  "tracking-widest": "calc(var(--tracking-normal) + 0.1em)",
};

function modeVars(theme: Theme, mode: ThemeMode): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const token of COLOR_TOKENS) vars[token] = theme[mode][token];
  vars["tone-base"] = softBase(theme[mode]);
  for (const tone of GATED_TONES) vars[`${tone}-shade`] = toneShade(theme[mode], tone);
  if (theme.softMix) vars["tone-soft-mix"] = theme.softMix[mode];
  if (theme.inputMix) vars["input-mix"] = theme.inputMix[mode];
  const shadow = theme.shadow?.[mode];
  if (shadow) {
    const scale = shadowScale(shadow);
    for (const size of SHADOW_SIZES) vars[`shadow-${size}`] = scale[size];
  }
  return vars;
}

export function themeRegistryItem(theme: Theme, textures: TextureCatalog = {}): RegistryItem {
  // Catalog fonts install as @fontsource packages imported into the consumer's
  // CSS; anything else is only named in `docs` for the app to load.
  const fonts = themeFontPackages(theme);
  const css: Record<string, unknown> = {};
  for (const path of fonts.imports) css[`@import "${path}"`] = {};
  if (theme.letterSpacing) {
    css["@layer base"] = { body: { "letter-spacing": "var(--tracking-normal)" } };
  }
  return {
    name: `${THEME_ITEM_PREFIX}${theme.name}`,
    type: "registry:theme",
    title: theme.title,
    description: theme.description,
    author: `${DISTRIBUTION.namespace}/ds`,
    categories: ["theme"],
    ...(fonts.unpackaged.length > 0 && {
      docs: `This theme also uses ${fonts.unpackaged.join(", ")}, which isn't installed for you. Load ${fonts.unpackaged.length > 1 ? "them" : "it"} in your app, e.g. with next/font/google, @fontsource or a <link> to fonts.googleapis.com.`,
    }),
    ...(fonts.dependencies.length > 0 && { dependencies: fonts.dependencies }),
    files: [],
    cssVars: {
      theme: {
        ...(theme.fonts.sans && { "font-sans": theme.fonts.sans }),
        ...(theme.fonts.serif && { "font-serif": theme.fonts.serif }),
        ...(theme.fonts.mono && { "font-mono": theme.fonts.mono }),
        ...(theme.fonts.heading && { "font-heading": theme.fonts.heading }),
        // Like styles.css: the tracking scale follows the theme's body tracking.
        ...(theme.letterSpacing && TRACKING_SCALE),
      },
      light: {
        ...modeVars(theme, "light"),
        radius: theme.radius,
        ...(theme.spacing && { spacing: theme.spacing }),
        ...(theme.letterSpacing && { "tracking-normal": theme.letterSpacing }),
        ...(theme.iconMix && { "tone-icon-mix": theme.iconMix }),
        // Same in both modes, so only :root; .dark inherits.
        ...Object.fromEntries(
          Object.entries(spotlightVars(theme, textures)).map(([name, value]) => [
            name.slice(2),
            value,
          ]),
        ),
      },
      dark: modeVars(theme, "dark"),
    },
    ...(Object.keys(css).length > 0 && { css }),
    meta: {
      source: theme.source,
      // Third-party themes are adapted from tweakcn; see src/themes/THIRD_PARTY_NOTICES.md.
      license: theme.source === "third-party" ? "Apache-2.0" : "MIT",
      ...(theme.origin && { origin: theme.origin }),
      tags: theme.tags,
      // The recipe the shadow-* scale was derived from, so importing this
      // item back into the editor restores the shadow controls.
      ...(theme.shadow && { shadow: theme.shadow }),
    },
  };
}
