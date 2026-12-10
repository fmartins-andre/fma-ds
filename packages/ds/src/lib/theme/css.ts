// Turns a Theme into CSS custom properties: as stylesheet text (the editor's
// downloads) or as inline styles on an element (live preview in the editor and
// Storybook). Variable names match src/styles.css, which maps them into
// Tailwind through `@theme inline`.

import { GATED_TONES, softBase, toneShade } from "./contrast";
import { themeFontPackages } from "./fonts";
import { COLOR_TOKENS, type Theme, type ThemeMode } from "./schema";
import { SHADOW_SIZES, shadowScale } from "./shadows";
import { type TextureCatalog, textureLayer } from "./texture";

/** Every custom property a theme can set, for clearing inline styles. */
export const THEME_VARS = [
  ...COLOR_TOKENS.map((token) => `--${token}`),
  "--radius",
  "--font-sans",
  "--font-serif",
  "--font-mono",
  "--font-heading",
  "--spacing",
  "--tracking-normal",
  "--tone-icon-mix",
  "--tone-soft-mix",
  "--tone-base",
  ...GATED_TONES.map((tone) => `--${tone}-shade`),
  "--input-mix",
  ...SHADOW_SIZES.map((size) => `--shadow-${size}`),
  "--shadow-color",
  "--shadow-opacity",
  "--shadow-blur",
  "--shadow-spread",
  "--shadow-offset-x",
  "--shadow-offset-y",
  "--spotlight-on",
  "--spotlight-gradient",
  "--spotlight-texture",
  "--spotlight-texture-size",
  "--spotlight-texture-name",
  "--spotlight-texture-light",
  "--spotlight-texture-dark",
  "--spotlight-gradient-rotate",
  "--spotlight-gradient-strength",
  "--sidebar-spotlight-gradient-rotate",
  "--sidebar-spotlight-gradient-strength",
  "--sidebar-spotlight-texture-opacity",
];

export interface ThemeVarsOptions {
  /**
   * Also emit the raw shadow recipe (--shadow-color, --shadow-blur, …) so the
   * CSS can be imported back into the editor. Off for the registry, where
   * shadcn would map each of them into `@theme inline` as a bogus shadow-* utility.
   */
  shadowRecipe?: boolean;
}

/**
 * The spotlight settings as variables (same in both modes); nothing without `theme.spotlight`.
 * `textureName` also names a catalog texture, so the editor can import the CSS back as a name.
 * Named textures resolve in `textures`: Node-safe, so Vite callers pass `textureCatalog(TEXTURES)`.
 */
export function spotlightVars(
  theme: Theme,
  textures: TextureCatalog,
  { textureName = false } = {},
): Record<string, string> {
  const spotlight = theme.spotlight;
  if (!spotlight) return {};
  const named = typeof spotlight.texture === "string" ? spotlight.texture : undefined;
  const texture =
    typeof spotlight.texture === "string" ? textures[spotlight.texture] : spotlight.texture;
  if (named !== undefined && !texture) {
    throw new Error(`Theme "${theme.name}" uses unknown texture "${named}"`);
  }
  const layer = texture && textureLayer(texture, spotlight.textureRotate);
  return {
    "--spotlight-on": spotlight.fill === "none" ? "0" : "1",
    "--spotlight-gradient": spotlight.fill === "gradient" ? "1" : "0",
    "--spotlight-texture": layer ? layer.image : "linear-gradient(transparent, transparent)",
    "--spotlight-texture-size": layer ? layer.size : "auto",
    ...(spotlight.textureOpacity && {
      "--spotlight-texture-light": String(spotlight.textureOpacity.light),
      "--spotlight-texture-dark": String(spotlight.textureOpacity.dark),
    }),
    ...(spotlight.gradientRotate !== undefined && {
      "--spotlight-gradient-rotate": `${spotlight.gradientRotate}deg`,
    }),
    ...(spotlight.gradientStrength !== undefined && {
      "--spotlight-gradient-strength": String(spotlight.gradientStrength),
    }),
    ...(spotlight.sidebar?.gradientRotate !== undefined && {
      "--sidebar-spotlight-gradient-rotate": `${spotlight.sidebar.gradientRotate}deg`,
    }),
    ...(spotlight.sidebar?.gradientStrength !== undefined && {
      "--sidebar-spotlight-gradient-strength": String(spotlight.sidebar.gradientStrength),
    }),
    ...(spotlight.sidebar?.textureOpacity !== undefined && {
      "--sidebar-spotlight-texture-opacity": String(spotlight.sidebar.textureOpacity),
    }),
    ...(textureName && named !== undefined && { "--spotlight-texture-name": named }),
  };
}

/** Settings shared by both modes (they live in :root only). */
export function sharedThemeVars(
  theme: Theme,
  textures: TextureCatalog = {},
  options: ThemeVarsOptions = {},
): Record<string, string> {
  return {
    "--radius": theme.radius,
    ...(theme.fonts.sans && { "--font-sans": theme.fonts.sans }),
    ...(theme.fonts.serif && { "--font-serif": theme.fonts.serif }),
    ...(theme.fonts.mono && { "--font-mono": theme.fonts.mono }),
    ...(theme.fonts.heading && { "--font-heading": theme.fonts.heading }),
    ...(theme.spacing && { "--spacing": theme.spacing }),
    ...(theme.letterSpacing && { "--tracking-normal": theme.letterSpacing }),
    ...(theme.iconMix && { "--tone-icon-mix": theme.iconMix }),
    ...spotlightVars(theme, textures, { textureName: options.shadowRecipe }),
  };
}

/** Colors (and shadows) of one mode. */
export function modeThemeVars(
  theme: Theme,
  mode: ThemeMode,
  { shadowRecipe = false }: ThemeVarsOptions = {},
): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const token of COLOR_TOKENS) vars[`--${token}`] = theme[mode][token];
  // Derived, like the shadow scale: the gray the soft tints mix with (see softBase).
  vars["--tone-base"] = softBase(theme[mode]);
  for (const tone of GATED_TONES) vars[`--${tone}-shade`] = toneShade(theme[mode], tone);
  if (theme.softMix) vars["--tone-soft-mix"] = theme.softMix[mode];
  if (theme.inputMix) vars["--input-mix"] = theme.inputMix[mode];
  const shadow = theme.shadow?.[mode];
  if (shadow) {
    const scale = shadowScale(shadow);
    for (const size of SHADOW_SIZES) vars[`--shadow-${size}`] = scale[size];
    if (shadowRecipe) {
      vars["--shadow-color"] = shadow.color;
      vars["--shadow-opacity"] = String(shadow.opacity);
      vars["--shadow-blur"] = shadow.blur;
      vars["--shadow-spread"] = shadow.spread;
      vars["--shadow-offset-x"] = shadow.offsetX;
      vars["--shadow-offset-y"] = shadow.offsetY;
    }
  }
  return vars;
}

function block(selector: string, vars: Record<string, string>): string {
  const lines = Object.entries(vars).map(([name, value]) => `  ${name}: ${value};`);
  return `${selector} {\n${lines.join("\n")}\n}`;
}

/** `:root { … }` and `.dark { … }` blocks, ready to replace the ones in a shadcn styles.css. */
export function generateThemeCss(
  theme: Theme,
  { shadowRecipe = true, textures, ...rest }: ThemeVarsOptions & { textures?: TextureCatalog } = {},
): string {
  const options = { shadowRecipe, ...rest };
  return `${block(":root", { ...sharedThemeVars(theme, textures, options), ...modeThemeVars(theme, "light", options) })}

${block(".dark", modeThemeVars(theme, "dark", options))}
`;
}

/** Finds a top-level `selector { … }` block by brace counting; returns [start, end) or null. */
function findBlock(css: string, selector: string): [number, number] | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`(^|\\n)${escaped}\\s*\\{`).exec(css);
  if (!match) return null;
  const start = match.index + match[1].length;
  let depth = 1;
  let i = match.index + match[0].length;
  while (i < css.length && depth > 0) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}") depth--;
    i++;
  }
  return [start, i];
}

/**
 * A complete Tailwind v4 stylesheet for the theme: `baseCss` (this repo's
 * src/styles.css) with its :root and .dark blocks swapped for the theme's.
 */
export function generateIndexCss(theme: Theme, baseCss: string, textures?: TextureCatalog): string {
  const root = block(":root", {
    ...defaultsFrom(baseCss, ":root"),
    ...sharedThemeVars(theme, textures, { shadowRecipe: true }),
    ...modeThemeVars(theme, "light", { shadowRecipe: true }),
  });
  const dark = block(".dark", {
    ...defaultsFrom(baseCss, ".dark"),
    ...modeThemeVars(theme, "dark", { shadowRecipe: true }),
  });
  let css = baseCss;
  for (const [selector, replacement] of [
    [":root", root],
    [".dark", dark],
  ] as const) {
    const range = findBlock(css, selector);
    if (range) css = css.slice(0, range[0]) + replacement + css.slice(range[1]);
  }
  // Geist is only the default sans; a theme with its own drops the @fontsource import.
  if (theme.fonts.sans) css = css.replace(/^@import "@fontsource-variable\/geist";\n/m, "");
  // The theme's catalog fonts, from the @fontsource packages (see themeFontPackages).
  const imports = themeFontPackages(theme).imports.map((path) => `@import "${path}";\n`);
  return css.replace(/^(@import "tailwindcss";\n)/m, `$1${imports.join("")}`);
}

// Non-color defaults declared in the base stylesheet's block (fonts, shadows)
// that the theme doesn't override, so swapping the block doesn't drop them.
function defaultsFrom(css: string, selector: string): Record<string, string> {
  const range = findBlock(css, selector);
  if (!range) return {};
  const vars: Record<string, string> = {};
  const body = css.slice(range[0], range[1]);
  for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    if (name && value && !COLOR_TOKENS.includes(name.slice(2) as never)) vars[name] = value.trim();
  }
  return vars;
}

/** Sets the theme's variables for `mode` as inline styles on `element` (replacing any earlier theme). */
export function applyTheme(
  element: HTMLElement,
  theme: Theme,
  mode: ThemeMode,
  textures?: TextureCatalog,
): void {
  clearTheme(element);
  const vars = { ...sharedThemeVars(theme, textures), ...modeThemeVars(theme, mode) };
  for (const [name, value] of Object.entries(vars)) element.style.setProperty(name, value);
}

/** Removes every theme variable `applyTheme` may have set, so the stylesheet's values apply again. */
export function clearTheme(element: HTMLElement): void {
  for (const name of THEME_VARS) element.style.removeProperty(name);
}
