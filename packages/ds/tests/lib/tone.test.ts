import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { toOklch } from "@/lib/theme/color";
import { softBase, TONE_MIX, toneShade } from "@/lib/theme/contrast";
import { modeThemeVars } from "@/lib/theme/css";
import { parseCssVars } from "@/lib/theme/parse";
import { defaultTone, SURFACES, TONES, toneSurface, toneVariants } from "@/lib/tone";
import { DEFAULT_THEME } from "@/themes/index";

const VARS = [
  "--tone",
  "--tone-foreground",
  "--tone-soft",
  "--tone-soft-hover",
  "--tone-line",
  "--tone-hover",
  "--tone-text",
  "--tone-icon",
];
const COLORED = TONES.filter((t) => t !== "neutral");
const pct = (n: number) => Math.round(n * 100);

describe("toneVariants", () => {
  it("covers every tone", () => {
    expect(Object.keys(toneVariants).sort()).toEqual([...TONES].sort());
  });

  it.each(TONES)("%s sets every variable", (t) => {
    for (const v of VARS) expect(toneVariants[t]).toContain(`[${v}:`);
  });

  it.each(TONES)("%s switches the soft mix in dark mode", (t) => {
    expect(toneVariants[t]).toMatch(/dark:\[--tone-soft:/);
    expect(toneVariants[t]).toMatch(/dark:\[--tone-soft-hover:/);
  });

  it.each(COLORED)("%s switches the line mix in dark mode", (t) => {
    expect(toneVariants[t]).toMatch(/dark:\[--tone-line:/);
  });

  it.each(TONES)("%s uses the gated recipe percentages", (t) => {
    // Tailwind arbitrary values: spaces are written as underscores.
    const css = toneVariants[t];
    expect(css).toContain(`var(--tone-soft-mix,${pct(TONE_MIX.soft.light)}%)`);
    expect(css).toContain(`var(--tone-soft-mix,${pct(TONE_MIX.soft.dark)}%)`);
    expect(css).toContain(`_*_${TONE_MIX.softHover.light})`);
    expect(css).toContain(`_*_${TONE_MIX.softHover.dark})`);
    expect(css).toContain(`[--tone-text:var(--${t}-text)]`);
    expect(css).toContain(`var(--tone-icon-mix,${pct(TONE_MIX.icon)}%)`);
    expect(css).toContain(`[--tone:var(--${t})]`);
    expect(css).toContain(`[--tone-foreground:var(--${t}-foreground)]`);
    expect(css).toContain("[--tone-hover:var(--tone-soft)]");
  });

  it.each(TONES)("%s mixes the soft tints with the hue-less base, not the page", (t) => {
    const soft = toneVariants[t].split(" ").filter((c) => /--tone-soft(-hover)?:/.test(c));
    expect(soft).toHaveLength(4);
    for (const c of soft) expect(c).toContain(",var(--tone-base,var(--background)))]");
  });

  it.each(COLORED)("%s mixes its outline line with the hue-less base", (t) => {
    const line = toneVariants[t].split(" ").filter((c) => /--tone-line:/.test(c));
    expect(line).toHaveLength(2);
    for (const c of line) expect(c).toContain(",var(--tone-base,var(--background)))]");
  });

  it.each(COLORED)("%s mixes its outline line from the tone", (t) => {
    expect(toneVariants[t]).toContain(`var(--${t})_${pct(TONE_MIX.line.light)}%`);
    expect(toneVariants[t]).toContain(`var(--${t})_${pct(TONE_MIX.line.dark)}%`);
  });

  it("neutral has its own tokens and keeps --border as the outline line", () => {
    expect(toneVariants.neutral).not.toMatch(
      /--(muted|muted-foreground|accent|secondary|invert)\b/,
    );
    expect(toneVariants.neutral).toContain("[--tone-line:var(--border)]");
    expect(toneVariants.neutral).not.toMatch(/dark:\[--tone-line:/);
  });

  it("emits no raw spaces inside class names", () => {
    for (const t of TONES) {
      for (const c of toneVariants[t].split(" "))
        expect(c).toMatch(/^(dark:)?\[--tone[a-z-]*:\S+\]$/);
    }
    for (const t of TONES) expect(toneVariants[t]).not.toMatch(/,\s/);
  });
});

describe("defaultTone", () => {
  it("defaults solid to primary and the rest to neutral", () => {
    expect(defaultTone("solid")).toBe("primary");
    for (const v of ["soft", "outline", "ghost"] as const) expect(defaultTone(v)).toBe("neutral");
  });
});

describe("softBase", () => {
  it("is the card's lightness with no chroma, in every theme var block", () => {
    const colors = { ...DEFAULT_THEME.light, card: "#0a1330" };
    expect(softBase(colors)).toMatch(/^oklch\([\d.]+ 0 0\)$/);
    const vars = modeThemeVars({ ...DEFAULT_THEME, light: colors }, "light");
    expect(vars["--tone-base"]).toBe(softBase(colors));
  });
});

describe("toneShade", () => {
  const light = DEFAULT_THEME.light;
  it("is black when the foreground is lighter than the tone", () => {
    const colors = { ...light, info: "#155dfc", "info-foreground": "#ffffff" };
    expect(toneShade(colors, "info")).toBe(toOklch("#000000"));
  });

  it("is white when the foreground is darker than the tone", () => {
    const colors = { ...light, brand: "#f59e09", "brand-foreground": "#000000" };
    expect(toneShade(colors, "brand")).toBe(toOklch("#ffffff"));
  });

  it("falls back to the foreground when the tone is already at that extreme", () => {
    const colors = { ...light, brand: "#171717", "brand-foreground": "#ffffff" };
    expect(toneShade(colors, "brand")).toBe(toOklch("#ffffff"));
  });

  it("is set for every tone in every theme var block", () => {
    for (const mode of ["light", "dark"] as const) {
      const vars = modeThemeVars(DEFAULT_THEME, mode);
      for (const t of TONES) expect(vars[`--${t}-shade`]).toBe(toneShade(DEFAULT_THEME[mode], t));
    }
  });

  it("styles.css carries the default theme's shades", () => {
    const styles = readFileSync(join(__dirname, "..", "..", "src", "styles.css"), "utf8");
    const parsed = parseCssVars(styles);
    for (const mode of ["light", "dark"] as const)
      for (const t of TONES)
        expect(parsed[mode][`${t}-shade`]).toBe(toneShade(DEFAULT_THEME[mode], t));
  });
});

describe("toneSurface", () => {
  const SHADE = "var(--tone-shade,var(--tone-foreground))";

  it("covers page, solid and soft, and page adds nothing", () => {
    expect([...SURFACES]).toEqual(["page", "solid", "soft"]);
    expect(Object.keys(toneSurface)).toEqual([...SURFACES]);
    expect(toneSurface.page).toBe("");
  });

  it.each(TONES)("%s declares its shade", (t) => {
    expect(toneVariants[t]).toContain(`[--tone-shade:var(--${t}-shade)]`);
  });

  it("solid takes text, icon, line, hover and soft from the foreground and the shade", () => {
    const css = toneSurface.solid;
    expect(css).toContain("[--tone-text:var(--tone-foreground)]");
    expect(css).toContain("[--tone-icon:var(--tone-foreground)]");
    expect(css).toContain(
      "[--tone-line:color-mix(in_oklab,var(--tone),var(--tone-foreground)_45%)]",
    );
    expect(css).toContain(`[--tone-hover:color-mix(in_oklab,var(--tone),${SHADE}_12%)]`);
    expect(css).toContain(`[--tone-soft:color-mix(in_oklab,var(--tone),${SHADE}_15%)]`);
    expect(css).toContain(`[--tone-soft-hover:color-mix(in_oklab,var(--tone),${SHADE}_25%)]`);
  });

  it("soft lifts the soft and the hover back to the base", () => {
    const css = toneSurface.soft;
    expect(css).toContain("[--tone-soft:var(--tone-base,var(--background))]");
    expect(css).toContain("[--tone-hover:var(--tone-base,var(--background))]");
    expect(css).toContain(
      "[--tone-soft-hover:color-mix(in_oklab,var(--tone)_calc(var(--tone-soft-mix,10%)_*_0.4),var(--tone-base,var(--background)))]",
    );
    expect(css).toContain(
      "dark:[--tone-soft-hover:color-mix(in_oklab,var(--tone)_calc(var(--tone-soft-mix,28%)_*_0.4),var(--tone-base,var(--background)))]",
    );
  });

  it.each(["solid", "soft"] as const)(
    "%s overrides every variable toneVariants sets under dark:",
    (surface) => {
      const darkVars = (css: string) =>
        css
          .split(" ")
          .filter((c) => c.startsWith("dark:["))
          .map((c) => c.slice(6, c.indexOf(":", 6)));
      const set = toneSurface[surface].split(" ").map(
        (c) =>
          c
            .replace(/^dark:/, "")
            .slice(1)
            .split(":")[0],
      );
      const mine = darkVars(toneSurface[surface]);
      for (const v of darkVars(toneVariants.brand)) if (set.includes(v)) expect(mine).toContain(v);
    },
  );

  it("wins over the tone in cn, in both modes", () => {
    const merged = cn(toneVariants.brand, toneSurface.solid);
    expect(merged).not.toContain("[--tone-text:var(--brand-text)]");
    expect(merged).not.toContain("dark:[--tone-soft:color-mix(in_oklab,var(--brand)");
    expect(merged).toContain("[--tone:var(--brand)]");
  });

  it("emits literal classes with no raw spaces", () => {
    for (const s of SURFACES)
      for (const c of toneSurface[s].split(" ").filter(Boolean))
        expect(c).toMatch(/^(dark:)?\[--tone[a-z-]*:\S+\]$/);
  });
});
