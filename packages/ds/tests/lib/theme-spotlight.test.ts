import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generateThemeCss, spotlightVars, THEME_VARS } from "@/lib/theme/css";
import { parseThemeInput } from "@/lib/theme/parse";
import { themeRegistryItem } from "@/lib/theme/registry";
import { type Theme, type ThemeSpotlight, ThemeSpotlightSchema } from "@/lib/theme/schema";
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
    expect(v("flat")).toMatchObject({ "--spotlight-on": "1", "--spotlight-gradient": "0" });
    expect(v("gradient")).toMatchObject({ "--spotlight-on": "1", "--spotlight-gradient": "1" });
  });

  it("named texture becomes a data uri and size", () => {
    const vars = spotlightVars(withSpotlight({ fill: "flat", texture: "grid" }), cat);
    expect(vars["--spotlight-texture"]).toMatch(/^url\("data:image\/svg\+xml,/);
    expect(vars["--spotlight-texture-size"]).toBe(cat.grid?.size);
    expect(vars["--spotlight-texture-name"]).toBeUndefined();
  });

  it("inline svg texture becomes a data uri", () => {
    const vars = spotlightVars(
      withSpotlight({ fill: "flat", texture: { svg, size: "8px 8px" } }),
      cat,
    );
    expect(vars["--spotlight-texture"]).toContain("data:image/svg+xml,");
    expect(vars["--spotlight-texture-size"]).toBe("8px 8px");
  });

  it("unknown texture name throws naming theme and texture", () => {
    expect(() => spotlightVars(withSpotlight({ fill: "flat", texture: "nope" }), cat)).toThrow(
      'Theme "default" uses unknown texture "nope"',
    );
  });

  it("no texture is a transparent mask image, never none (Chrome drops a none layer)", () => {
    const vars = spotlightVars(withSpotlight({ fill: "flat" }), cat);
    expect(vars["--spotlight-texture"]).toBe("linear-gradient(transparent, transparent)");
  });

  it("textureOpacity scales the texture on light and dark surfaces; absent leaves it alone", () => {
    const set = spotlightVars(
      withSpotlight({ fill: "flat", textureOpacity: { light: 0.5, dark: 2 } }),
      cat,
    );
    expect(set["--spotlight-texture-light"]).toBe("0.5");
    expect(set["--spotlight-texture-dark"]).toBe("2");
    const unset = spotlightVars(withSpotlight({ fill: "flat" }), cat);
    expect(unset["--spotlight-texture-light"]).toBeUndefined();
    expect(unset["--spotlight-texture-dark"]).toBeUndefined();
  });

  it("gradientRotate and gradientMix become theme-wide variables", () => {
    const vars = spotlightVars(
      withSpotlight({ fill: "gradient", gradientRotate: 90, gradientMix: "40%" }),
      cat,
    );
    expect(vars["--spotlight-gradient-rotate"]).toBe("90deg");
    expect(vars["--spotlight-gradient-mix"]).toBe("40%");
    const unset = spotlightVars(withSpotlight({ fill: "gradient" }), cat);
    expect(unset["--spotlight-gradient-rotate"]).toBeUndefined();
    expect(unset["--spotlight-gradient-mix"]).toBeUndefined();
  });

  it("textureRotate turns the pattern over the whole surface, keeping the tile size", () => {
    const vars = spotlightVars(
      withSpotlight({ fill: "flat", texture: { svg, size: "8px 8px" }, textureRotate: 30 }),
      cat,
    );
    expect(vars["--spotlight-texture-size"]).toBe("100% 100%");
    const decoded = decodeURIComponent(vars["--spotlight-texture"] ?? "");
    expect(decoded).toContain("patternTransform='rotate(30)'");
    expect(decoded).toContain("width='8' height='8'");
    const flat = spotlightVars(
      withSpotlight({ fill: "flat", texture: "grid", textureRotate: 0 }),
      cat,
    );
    expect(flat["--spotlight-texture-size"]).toBe("16px 16px");
  });

  it("sidebar settings become their own variables, only when set", () => {
    const vars = spotlightVars(
      withSpotlight({ fill: "gradient", sidebar: { gradientRotate: -30, textureOpacity: 2 } }),
      cat,
    );
    expect(vars["--sidebar-spotlight-gradient-rotate"]).toBe("-30deg");
    expect(vars["--sidebar-spotlight-texture-opacity"]).toBe("2");
    expect(vars["--sidebar-spotlight-gradient-mix"]).toBeUndefined();
    for (const name of Object.keys(vars)) expect(THEME_VARS).toContain(name);
  });

  it("the schema rejects the old values and a mix above 50%", () => {
    const ok = (value: unknown) => ThemeSpotlightSchema.safeParse(value).success;
    expect(ok({ fill: "solid" })).toBe(false);
    expect(ok({ fill: "flat", gradientStrength: 1 })).toBe(false);
    expect(ok({ fill: "flat", sidebar: { gradientStrength: 1 } })).toBe(false);
    expect(ok({ fill: "gradient", gradientMix: "51%" })).toBe(false);
    expect(ok({ fill: "gradient", sidebar: { gradientMix: "51%" } })).toBe(false);
    expect(ok({ fill: "gradient", gradientMix: "50%" })).toBe(true);
  });

  it("gradientMix becomes --spotlight-gradient-mix as written", () => {
    const vars = spotlightVars(
      withSpotlight({ fill: "gradient", gradientMix: "25%", sidebar: { gradientMix: "40%" } }),
      cat,
    );
    expect(vars["--spotlight-gradient-mix"]).toBe("25%");
    expect(vars["--sidebar-spotlight-gradient-mix"]).toBe("40%");
    expect(vars).not.toHaveProperty("--spotlight-gradient-strength");
  });

  it("pasted css clamps the mix to 0-50% and ignores garbage", () => {
    const read = (body: string) =>
      parseThemeInput(`:root { ${body} }`, DEFAULT_THEME, { name: "x", title: "X" }).spotlight;
    expect(
      read("--spotlight-on: 1; --spotlight-gradient: 1; --spotlight-gradient-mix: 80%;")
        ?.gradientMix,
    ).toBe("50%");
    expect(
      read("--spotlight-on: 1; --spotlight-gradient: 1; --spotlight-gradient-mix: abc;")
        ?.gradientMix,
    ).toBeUndefined();
    expect(read("--spotlight-on: 1; --spotlight-gradient: 0;")?.fill).toBe("flat");
  });

  it("css round-trip keeps fill and texture", () => {
    const base = DEFAULT_THEME;
    const cases: (ThemeSpotlight | undefined)[] = [
      { fill: "gradient", texture: "waves" },
      { fill: "flat", texture: { svg, size: "8px 8px" } },
      { fill: "gradient", texture: "grid", textureOpacity: { light: 0.5, dark: 2.5 } },
      { fill: "gradient", gradientRotate: -45, gradientMix: "10%" },
      {
        fill: "gradient",
        sidebar: { gradientRotate: 30, gradientMix: "40%", textureOpacity: 3 },
      },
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
      fill: "flat",
    });
  });

  it("generateThemeCss with only textures keeps the recipe and texture name", () => {
    const css = generateThemeCss(withSpotlight({ fill: "flat", texture: "grid" }), {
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
    const theme = withSpotlight({ fill: "flat", texture: "waves" });
    writeFileSync(join(root, "src/themes/default.json"), JSON.stringify(theme));
    expect(() => processThemes(root, "*", {})).toThrow('unknown texture "waves"');
  });
});
