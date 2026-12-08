/// <reference types="vite/client" />
// Curated themes, published as `registry:theme` items (<namespace>/theme-<name>) and
// offered by Storybook's theme toolbar and the theme editor. One JSON per theme,
// found by import.meta.glob (Vite and Vitest), so adding a theme is adding a file.

import { DISTRIBUTION } from "@fma-ds/registry/distribution";
import { type Theme, ThemeSchema } from "@/lib/theme/schema";

const FILES = import.meta.glob<unknown>("./*.json", { eager: true, import: "default" });

/** Every src/themes/*.json: "default" (src/styles.css) first, then by name. */
export const ALL_THEMES: Theme[] = Object.values(FILES)
  .map((theme) => ThemeSchema.parse(theme))
  .sort((a, b) =>
    a.name === "default" ? -1 : b.name === "default" ? 1 : a.name.localeCompare(b.name),
  );

/** The themes a distribution publishes ("*" = all), in ALL_THEMES order. */
export function selectThemes(all: Theme[], wanted: "*" | string[]): Theme[] {
  if (wanted === "*") return all;
  for (const name of wanted) {
    if (!all.some((theme) => theme.name === name)) {
      throw new Error(`Unknown theme in distribution.json: ${name}`);
    }
  }
  return all.filter((theme) => wanted.includes(theme.name));
}

/** The themes this distribution publishes (distribution.json `themes`). */
export const THEMES: Theme[] = selectThemes(ALL_THEMES, DISTRIBUTION.themes);

// biome-ignore lint/style/noNonNullAssertion: distribution.json always includes "default", sorted first
export const DEFAULT_THEME = THEMES[0]!;

export function getTheme(name: string): Theme | undefined {
  return THEMES.find((theme) => theme.name === name);
}
