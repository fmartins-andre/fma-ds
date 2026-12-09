import { join } from "node:path";
import { parseDistribution } from "@fma-ds/registry/distribution";
import { describe, expect, it } from "vitest";
import { selectTextures } from "@/lib/theme/texture";
import { ALL_TEXTURES } from "@/textures/index";
import { loadTextures } from "../scripts/gen-registry-json";

const UI_ROOT = join(import.meta.dirname, "..");

describe("textures picked by distribution.json", () => {
  it("'*' keeps every texture", () => {
    expect(selectTextures(ALL_TEXTURES, "*")).toEqual(ALL_TEXTURES);
  });

  it("a list keeps only those", () => {
    expect(selectTextures(ALL_TEXTURES, ["waves", "dots"]).map((t) => t.name)).toEqual([
      "dots",
      "waves",
    ]);
    expect(loadTextures(UI_ROOT, ["grid"]).map((t) => t.name)).toEqual(["grid"]);
  });

  it("an unknown name fails loudly", () => {
    expect(() => selectTextures(ALL_TEXTURES, ["nope"])).toThrow(
      "Unknown texture in distribution.json: nope",
    );
    expect(() => loadTextures(UI_ROOT, ["nope"])).toThrow("nope");
  });

  it("textures defaults to '*' when absent", () => {
    const base = { namespace: "@x", installDir: "x", registryOutDir: "out", themes: "*" };
    expect(parseDistribution(base).textures).toBe("*");
  });
});
