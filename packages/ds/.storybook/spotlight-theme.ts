import type { Decorator } from "@storybook/react-vite";
import { applyTheme } from "../src/lib/theme/index";
import { textureCatalog } from "../src/lib/theme/texture";
import { TEXTURES } from "../src/textures/index";
import { DEFAULT_THEME } from "../src/themes/index";

/**
 * Test environment for spotlight stories: the default theme with a gradient fill and the `waves`
 * texture, applied to <html>. The global theme decorator resets <html> on every story, so it
 * doesn't leak into the others.
 */
export const withSpotlightTheme: Decorator = (Story) => {
  const mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
  const theme = { ...DEFAULT_THEME, spotlight: { fill: "gradient", texture: "waves" } } as const;
  applyTheme(document.documentElement, theme, mode, textureCatalog(TEXTURES));
  return Story();
};
