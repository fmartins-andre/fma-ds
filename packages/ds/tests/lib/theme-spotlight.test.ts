import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generateThemeCss, spotlightVars } from "@/lib/theme/css";
import { parseThemeInput } from "@/lib/theme/parse";
import { themeRegistryItem } from "@/lib/theme/registry";
import type { Theme, ThemeSpotlight } from "@/lib/theme/schema";
import { textureCatalog } from "@/lib/theme/texture";
import { ALL_TEXTURES } from "@/textures/index";
import { DEFAULT_THEME } from "@/themes/index";
import { processThemes } from "../../scripts/gen-registry-json";

const cat = textureCatalog(ALL_TEXTURES);
const withSpotlight = (spotlight?: ThemeSpotlight): Theme => ({ ...DEFAULT_THEME, spotlight });
const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='8' height='8'><path d='M0 0h8'/></svg>";

describe("spotlight theme field", () => {
  it("no spotlight emits nothing", () => {
    expect(spotlightVars(withSpotlight(), cat)).toEqual({});
  });

  it("fill maps to on/gradient", () => {
    const v = (fill: ThemeSpotlight["fill"]) => spotlightVars(withSpotlight({ fill }), cat);
    expect(v("none")).toMatchObject({ "--spotlight-on": "0", "--spotlight-gradient": "0" });
    expect(v("solid")).toMatchObject({ "--spotlight-on": "1", "--spotlight-gradient": "0" });
    expect(v("gradient")).toMatchObject({ "--spotlight-on": "1", "--spotlight-gradient": "1" });
  });

  it("named texture becomes a data uri and size", () => {
    const vars = spotlightVars(withSpotlight({ fill: "solid", texture: "grid" }), cat);
    expect(vars["--spotlight-texture"]).toMatch(/^url\("data:image\/svg\+xml,/);
    expect(vars["--spotlight-texture-size"]).toBe(cat.grid?.size);
    expect(vars["--spotlight-texture-name"]).toBeUndefined();
  });

  it("inline svg texture becomes a data uri", () => {
    const vars = spotlightVars(
      withSpotlight({ fill: "solid", texture: { svg, size: "8px 8px" } }),
      cat,
    );
    expect(vars["--spotlight-texture"]).toContain("data:image/svg+xml,");
    expect(vars["--spotlight-texture-size"]).toBe("8px 8px");
  });

  it("unknown texture name throws naming theme and texture", () => {
    expect(() => spotlightVars(withSpotlight({ fill: "solid", texture: "nope" }), cat)).toThrow(
      'Theme "default" uses unknown texture "nope"',
    );
  });

  it("css round-trip keeps fill and texture", () => {
    const base = DEFAULT_THEME;
    const cases: (ThemeSpotlight | undefined)[] = [
      { fill: "gradient", texture: "waves" },
      { fill: "solid", texture: { svg, size: "8px 8px" } },
      undefined,
    ];
    for (const spotlight of cases) {
      const theme = withSpotlight(spotlight);
      const css = generateThemeCss(theme, { shadowRecipe: true, textures: cat });
      const back = parseThemeInput(css, base, { name: "x", title: "X" });
      expect(back.spotlight).toEqual(spotlight);
    }
  });

  it("a malformed data uri in pasted css falls back to the fill", () => {
    const css =
      ':root { --spotlight-on: 1; --spotlight-texture: url("data:image/svg+xml,%"); --spotlight-texture-size: 8px 8px; }';
    expect(parseThemeInput(css, DEFAULT_THEME, { name: "x", title: "X" }).spotlight).toEqual({
      fill: "solid",
    });
  });

  it("generateThemeCss with only textures keeps the recipe and texture name", () => {
    const css = generateThemeCss(withSpotlight({ fill: "solid", texture: "grid" }), {
      textures: cat,
    });
    expect(css).toContain("--spotlight-texture-name: grid");
  });

  it("registry item puts spotlight vars in cssVars.light, without the name", () => {
    const item = themeRegistryItem(withSpotlight({ fill: "gradient", texture: "dots" }), cat);
    expect(item.cssVars?.light["spotlight-on"]).toBe("1");
    expect(item.cssVars?.light["spotlight-texture"]).toContain("data:image/svg+xml");
    expect(item.cssVars?.light["spotlight-texture-name"]).toBeUndefined();
    expect(item.cssVars?.dark["spotlight-on"]).toBeUndefined();
    expect(themeRegistryItem(DEFAULT_THEME, cat).cssVars?.light["spotlight-on"]).toBeUndefined();
  });

  it("the generator fails when a published theme names an unpublished texture", () => {
    const root = mkdtempSync(join(tmpdir(), "spotlight-"));
    mkdirSync(join(root, "src/themes"), { recursive: true });
    const theme = withSpotlight({ fill: "solid", texture: "waves" });
    writeFileSync(join(root, "src/themes/default.json"), JSON.stringify(theme));
    expect(() => processThemes(root, "*", {})).toThrow('unknown texture "waves"');
  });
});
