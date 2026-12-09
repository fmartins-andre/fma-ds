import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TextureMetaSchema, textureDataUri } from "@/lib/theme/texture";
import { ALL_TEXTURES } from "@/textures/index";
import { loadTextures } from "../scripts/gen-registry-json";

const UI_ROOT = join(import.meta.dirname, "..");
const DIR = join(UI_ROOT, "src/textures");
const files = readdirSync(DIR);
const names = (ext: string) =>
  files.filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length));

describe("textures", () => {
  it("every svg has a valid meta and vice versa", () => {
    expect(names(".meta.json").sort()).toEqual(names(".svg").sort());
    for (const name of names(".meta.json")) {
      const meta = JSON.parse(readFileSync(join(DIR, `${name}.meta.json`), "utf8"));
      expect(TextureMetaSchema.safeParse(meta).success, name).toBe(true);
    }
  });

  it("third-party textures need origin and a notice line", () => {
    expect(
      TextureMetaSchema.safeParse({ title: "x", size: "1px 1px", source: "third-party" }).success,
    ).toBe(false);
    const notices = readFileSync(join(DIR, "THIRD_PARTY_NOTICES.md"), "utf8");
    for (const name of names(".meta.json")) {
      const meta = TextureMetaSchema.parse(
        JSON.parse(readFileSync(join(DIR, `${name}.meta.json`), "utf8")),
      );
      if (meta.source === "third-party") {
        expect(meta.origin, name).toBeTruthy();
        expect(notices, name).toContain(name);
      }
    }
  });

  it("textureDataUri encodes an svg that a CSS url() accepts", () => {
    const uri = textureDataUri('<svg xmlns="http://www.w3.org/2000/svg"/>');
    const prefix = 'url("data:image/svg+xml,';
    expect(uri.startsWith(prefix)).toBe(true);
    const body = uri.slice(prefix.length, -2);
    expect(body).not.toMatch(/["#]/);
  });

  it("ALL_TEXTURES matches loadTextures", () => {
    expect(loadTextures(UI_ROOT, "*")).toEqual(ALL_TEXTURES);
    expect(ALL_TEXTURES.map((t) => t.name)).toEqual(["diagonals", "dots", "grid", "waves"]);
  });
});
