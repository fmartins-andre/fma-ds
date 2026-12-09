import type { Decorator } from "@storybook/react-vite";
import { createElement, type ReactNode, useLayoutEffect } from "react";
import { spotlightVars } from "../src/lib/theme/css";
import { textureCatalog } from "../src/lib/theme/texture";
import { TEXTURES } from "../src/textures/index";
import { DEFAULT_THEME } from "../src/themes/index";

const VARS = spotlightVars(
  { ...DEFAULT_THEME, spotlight: { fill: "gradient", texture: "waves" } },
  textureCatalog(TEXTURES),
);

// Only the spotlight vars, removed on unmount: the site renders these stories as examples, and a
// whole theme on <html> would override the reader's theme and outlive the page.
function SpotlightVars({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    const { style } = document.documentElement;
    for (const [name, value] of Object.entries(VARS)) style.setProperty(name, value);
    return () => {
      for (const name of Object.keys(VARS)) style.removeProperty(name);
    };
  }, []);
  return children;
}

/**
 * Test environment for spotlight stories: a gradient fill with the `waves` texture over the
 * current theme, set on <html> (dialogs portal out of any wrapper) while the story is mounted.
 */
export const withSpotlightTheme: Decorator = (Story) => createElement(SpotlightVars, null, Story());
