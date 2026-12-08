import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_THEMES, selectThemes } from "@/themes/index";
import { processThemes } from "../scripts/gen-registry-json";

const UI_ROOT = join(import.meta.dirname, "..");

describe("themes picked by distribution.json", () => {
  it("'*' keeps every theme, default first, then by name", () => {
    expect(selectThemes(ALL_THEMES, "*")).toEqual(ALL_THEMES);
    const names = ALL_THEMES.map((theme) => theme.name);
    expect(names[0]).toBe("default");
    expect(names.slice(1)).toEqual([...names.slice(1)].sort());
  });

  it("a list keeps only those themes, in display order", () => {
    expect(selectThemes(ALL_THEMES, ["nature", "default"]).map((theme) => theme.name)).toEqual([
      "default",
      "nature",
    ]);
  });

  it("an unknown name fails loudly", () => {
    expect(() => selectThemes(ALL_THEMES, ["default", "nope"])).toThrow(
      "Unknown theme in distribution.json: nope",
    );
    expect(() => processThemes(UI_ROOT, ["default", "nope"])).toThrow("nope");
  });

  it("the generator publishes only the selected themes", () => {
    expect(processThemes(UI_ROOT, ["default", "nature"]).map((item) => item.name)).toEqual([
      "theme-default",
      "theme-nature",
    ]);
  });
});
