import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { toOklch } from "@/lib/theme/color";
import { checkContrast } from "@/lib/theme/contrast";
import { generateIndexCss, generateThemeCss } from "@/lib/theme/css";
import { parseCssVars, parseThemeInput, themeFromCssVars } from "@/lib/theme/parse";
import { themeRegistryItem } from "@/lib/theme/registry";
import type { Theme } from "@/lib/theme/schema";
import { deriveToneText } from "@/lib/theme/tone-text";
import { ALL_TEXTURES, textureCatalog } from "@/textures/index";
import { ALL_THEMES, DEFAULT_THEME, getTheme, THEMES } from "@/themes/index";

// The build passes the texture catalog, so themes that name a texture resolve it.
const TEXTURE_CATALOG = textureCatalog(ALL_TEXTURES);

const identity = { name: "imported", title: "Imported" };

/** What parseThemeInput gives back for `theme`: every color normalized to oklch. */
function inOklch(theme: Theme): Theme {
  const colors = (mode: "light" | "dark") =>
    Object.fromEntries(
      Object.entries(theme[mode]).map(([token, value]) => [token, toOklch(value)]),
    ) as Theme["light"];
  const shadow = theme.shadow && {
    light: { ...theme.shadow.light, color: toOklch(theme.shadow.light.color) },
    dark: { ...theme.shadow.dark, color: toOklch(theme.shadow.dark.color) },
  };
  return { ...theme, light: colors("light"), dark: colors("dark"), shadow };
}
const STYLES = join(__dirname, "..", "..", "..", "src", "styles.css");

describe("parseCssVars", () => {
  it("reads :root and .dark at any depth, ignoring other rules and comments", () => {
    const vars = parseCssVars(`
      @layer base {
        :root { --background: 0 0% 100%; /* --primary: red; */ --radius: 0.5rem }
        .dark { --background: 222 47% 11%; }
      }
      .other { --background: red; }
      @theme inline { --color-primary: var(--primary); }
    `);
    expect(vars.light).toEqual({ background: "0 0% 100%", radius: "0.5rem" });
    expect(vars.dark).toEqual({ background: "222 47% 11%" });
  });

  it("merges repeated blocks", () => {
    const vars = parseCssVars(":root { --a: 1; }\n:root { --b: 2; }");
    expect(vars.light).toEqual({ a: "1", b: "2" });
  });
});

describe("themeFromCssVars", () => {
  it("converts colors to oklch and keeps unset tokens from the base", () => {
    const theme = themeFromCssVars(
      { light: { primary: "#ff0000", info: "#0000ff" }, dark: {} },
      DEFAULT_THEME,
      identity,
    );
    expect(theme.light.primary).toBe("oklch(0.628 0.258 29.234)");
    expect(theme.light.background).toBe(DEFAULT_THEME.light.background);
    // Dark falls back to the light value first, like tweakcn.
    expect(theme.dark.primary).toBe("oklch(0.628 0.258 29.234)");
    expect(theme.name).toBe("imported");
  });

  it("derives our status tokens for sources that lack them (tweakcn, ui.shadcn.com)", () => {
    const theme = themeFromCssVars(
      {
        light: {
          background: "#ffffff",
          foreground: "#111111",
          destructive: "oklch(0.6 0.2 25)",
          "destructive-foreground": "#ffffff",
        },
        dark: { background: "#000000", foreground: "#eeeeee", destructive: "oklch(0.7 0.2 25)" },
      },
      DEFAULT_THEME,
      identity,
    );
    expect(theme.light["destructive-foreground"]).toBe(toOklch("#ffffff")); // the source's, as it came
    expect(theme.light["success-foreground"]).toBe(DEFAULT_THEME.light["success-foreground"]); // the fallback pair
    expect(theme.dark["info-foreground"]).toBe(DEFAULT_THEME.dark["info-foreground"]);
    expect(theme.light["success-text"]).toBe(deriveToneText(theme.light, "success", "light"));
    expect(theme.dark["primary-text"]).toBe(deriveToneText(theme.dark, "primary", "dark"));
    expect(theme.light.info).toBe(DEFAULT_THEME.light.info);
  });

  it("starts the neutral tone at the muted text for sources that lack it", () => {
    const theme = themeFromCssVars(
      {
        light: { background: "#ffffff", foreground: "#111111", "muted-foreground": "#777777" },
        dark: { background: "#000000", foreground: "#eeeeee", "muted-foreground": "#999999" },
      },
      DEFAULT_THEME,
      identity,
    );
    for (const mode of ["light", "dark"] as const) {
      expect(theme[mode].neutral).toBe(theme[mode]["muted-foreground"]);
      expect(theme[mode]["neutral-foreground"]).toBe(theme[mode].background);
      expect(theme[mode]["neutral-text"]).toBe(theme[mode].foreground);
    }
  });

  it("keeps the source's own neutral tone", () => {
    const theme = themeFromCssVars(
      { light: { neutral: "oklch(0.5 0.02 250)" }, dark: {} },
      DEFAULT_THEME,
      identity,
    );
    expect(theme.light.neutral).toBe("oklch(0.5 0.02 250)");
  });

  it("falls back destructive-foreground to the background when the source lacks it", () => {
    const theme = themeFromCssVars(
      {
        light: { background: "#ffffff", destructive: "oklch(0.6 0.2 25)" },
        dark: { background: "#000000", destructive: "oklch(0.7 0.2 25)" },
      },
      DEFAULT_THEME,
      identity,
    );
    expect(theme.light["destructive-foreground"]).toBe(theme.light.background);
    expect(theme.dark["destructive-foreground"]).toBe(theme.dark.background);
  });

  it("ignores the secondary and invert tokens of a source", () => {
    const theme = themeFromCssVars(
      {
        light: {
          primary: "#ff0000",
          secondary: "#00ff00",
          "secondary-foreground": "#000000",
          invert: "#111111",
          "invert-foreground": "#eeeeee",
        },
        dark: { secondary: "#00ff00", invert: "#111111" },
      },
      DEFAULT_THEME,
      identity,
    );
    for (const mode of [theme.light, theme.dark]) {
      expect(Object.keys(mode)).not.toContain("secondary");
      expect(Object.keys(mode)).not.toContain("secondary-foreground");
      expect(Object.keys(mode)).not.toContain("invert");
      expect(Object.keys(mode)).not.toContain("invert-foreground");
    }
  });

  it("makes brand the primary pair when the source has no brand", () => {
    const theme = themeFromCssVars(
      { light: { primary: "#ff0000", "primary-foreground": "#ffffff" }, dark: {} },
      DEFAULT_THEME,
      identity,
    );
    expect(theme.light.brand).toBe(theme.light.primary);
    expect(theme.light["brand-foreground"]).toBe(theme.light["primary-foreground"]);
    expect(theme.dark.brand).toBe(theme.dark.primary);
  });

  it("keeps a brand the source sets", () => {
    const theme = themeFromCssVars(
      { light: { info: "#0000ff", primary: "#ff0000", brand: "#00ff00" }, dark: {} },
      DEFAULT_THEME,
      identity,
    );
    expect(theme.light.brand).toBe("oklch(0.866 0.295 142.495)");
    expect(theme.light.brand).not.toBe(theme.light.primary);
  });

  it("reads fonts, radius, spacing, tracking and tweakcn's shadow recipe", () => {
    const theme = themeFromCssVars(
      {
        light: {
          "font-sans": "Inter, sans-serif",
          radius: "1rem",
          spacing: "0.3rem",
          "letter-spacing": "0.02em",
          "shadow-color": "hsl(0 0% 0%)",
          "shadow-opacity": "0.2",
          "shadow-blur": "8px",
          "shadow-spread": "0px",
          "shadow-x": "0px",
          "shadow-y": "4px",
        },
        dark: { "shadow-opacity": "0.5" },
      },
      DEFAULT_THEME,
      identity,
    );
    expect(theme.fonts.sans).toBe("Inter, sans-serif");
    expect(theme.radius).toBe("1rem");
    expect(theme.spacing).toBe("0.3rem");
    expect(theme.letterSpacing).toBe("0.02em");
    expect(theme.shadow?.light).toEqual({
      color: "oklch(0 0 0)",
      opacity: 0.2,
      blur: "8px",
      spread: "0px",
      offsetX: "0px",
      offsetY: "4px",
    });
    expect(theme.shadow?.dark.opacity).toBe(0.5);
    expect(theme.shadow?.dark.blur).toBe("8px");
  });
});

describe("themeFromCssVars icon gate", () => {
  // What a tweakcn export lacks: our status and brand tokens, the -text tokens and the mixes.
  const lacking = (colors: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(colors).filter(
        ([token]) =>
          !/^(info|success|warning|brand)(-foreground)?$/.test(token) && !token.endsWith("-text"),
      ),
    );

  it.each(THEMES.map((theme) => theme.name))(
    "%s re-imports with every icon pair passing",
    (name) => {
      // biome-ignore lint/style/noNonNullAssertion: listed in THEMES
      const source = getTheme(name)!;
      const theme = themeFromCssVars(
        { light: lacking(source.light), dark: lacking(source.dark) },
        DEFAULT_THEME,
        identity,
      );
      for (const mode of ["light", "dark"] as const) {
        const failing = checkContrast(theme, mode).filter((pair) => !pair.passes);
        expect(failing.map((pair) => `${mode} ${pair.background} ${pair.foreground}`)).toEqual([]);
      }
    },
  );

  it("keeps the iconMix a source declares", () => {
    const theme = themeFromCssVars(
      { light: { "tone-icon-mix": "60%" }, dark: {} },
      DEFAULT_THEME,
      identity,
    );
    expect(theme.iconMix).toBe("60%");
  });
});

describe("themeFromCssVars defaults", () => {
  it("reads a heading font but not one that just points at another variable", () => {
    const picked = themeFromCssVars(
      { light: { "font-heading": "Fraunces, serif" }, dark: {} },
      DEFAULT_THEME,
      identity,
    );
    expect(picked.fonts.heading).toBe("Fraunces, serif");
    const aliased = themeFromCssVars(
      { light: { "font-heading": "var(--font-sans)" }, dark: {} },
      DEFAULT_THEME,
      identity,
    );
    expect(aliased.fonts.heading).toBeUndefined();
  });

  it.each(["0em", "0", "normal"])("treats tracking %s as unset", (value) => {
    const theme = themeFromCssVars(
      { light: { "tracking-normal": value }, dark: {} },
      DEFAULT_THEME,
      identity,
    );
    expect(theme.letterSpacing).toBeUndefined();
  });

  it("re-imports the default index.css export as the default theme's settings", () => {
    const css = generateIndexCss(DEFAULT_THEME, readFileSync(STYLES, "utf8"));
    const theme = parseThemeInput(css, DEFAULT_THEME, identity);
    expect(theme.letterSpacing).toBeUndefined();
    expect(theme.fonts.heading).toBeUndefined();
    expect(theme.light).toEqual(DEFAULT_THEME.light);
  });
});

describe("parseThemeInput", () => {
  const violet = {
    // biome-ignore lint/style/noNonNullAssertion: curated theme exists
    ...ALL_THEMES.find((theme) => theme.name === "violet-bloom")!,
    letterSpacing: "0.01em",
  };

  it("round-trips our own CSS export", () => {
    const theme = parseThemeInput(generateThemeCss(violet), DEFAULT_THEME, {
      name: violet.name,
      title: violet.title,
      description: violet.description,
    });
    expect(theme.light).toEqual(violet.light);
    expect(theme.dark).toEqual(violet.dark);
    expect(theme.fonts).toEqual(violet.fonts);
    expect(theme.shadow).toEqual(violet.shadow);
    expect(theme.letterSpacing).toBe(violet.letterSpacing);
  });

  it("accepts our theme JSON as-is", () => {
    expect(parseThemeInput(JSON.stringify(violet), DEFAULT_THEME, identity)).toEqual(violet);
  });

  it("accepts a shadcn registry theme item, ours or tweakcn's", () => {
    const theme = parseThemeInput(
      JSON.stringify(themeRegistryItem(violet)),
      DEFAULT_THEME,
      identity,
    );
    expect(theme.name).toBe("violet-bloom");
    expect(theme.title).toBe("Violet Bloom");
    expect(theme.light).toEqual(violet.light);
    expect(theme.fonts).toEqual(violet.fonts);
    expect(theme.letterSpacing).toBe(violet.letterSpacing);
  });

  it.each(THEMES.map((theme) => [theme.name, theme] as const))(
    "round-trips the published registry item of %s exactly",
    (_name, theme) => {
      const item = JSON.stringify(themeRegistryItem(theme, TEXTURE_CATALOG));
      // The item carries a named texture as its SVG, without the name (only the editor's export
      // keeps it), so the import gets the SVG back.
      const texture = theme.spotlight?.texture;
      const spotlight = theme.spotlight && {
        ...theme.spotlight,
        ...(typeof texture === "string" && { texture: TEXTURE_CATALOG[texture] }),
      };
      expect(parseThemeInput(item, DEFAULT_THEME, identity)).toEqual({
        ...inOklch(theme),
        spotlight,
      });
    },
  );

  it("round-trips a theme authored in hex, with its colors in oklch", () => {
    const hex = { ...violet, light: { ...violet.light, primary: "#8fb0ff" } };
    const item = JSON.stringify(themeRegistryItem(hex));
    expect(parseThemeInput(item, DEFAULT_THEME, identity)).toEqual(inOklch(hex));
  });

  it("ignores a foreign registry item's unrelated meta", () => {
    const item = { ...themeRegistryItem(violet), meta: { shadow: "nope", source: 42 } };
    const theme = parseThemeInput(JSON.stringify(item), DEFAULT_THEME, identity);
    expect(theme.source).toBe("original");
    expect(theme.shadow).toBeUndefined();
  });

  it("rejects input with nothing to import", () => {
    expect(() => parseThemeInput("body { color: red }", DEFAULT_THEME, identity)).toThrow(
      /No CSS variables/,
    );
    expect(() => parseThemeInput('{"foo": 1}', DEFAULT_THEME, identity)).toThrow(/neither/);
  });
});
