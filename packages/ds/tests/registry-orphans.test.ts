// Gate: the registry output (distribution.json registryOutDir) holds only what registry.json publishes. `shadcn build`
// never deletes, so an item removed from src/ would stay installable from the site.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { orphanOutputs, readOrphanOutputs } from "../scripts/prune-registry-output";

describe("registry output", () => {
  it("flags .json files that aren't registry items", () => {
    expect(
      orphanOutputs(["button"], ["button.json", "registry.json", "gone.json", ".gitkeep"]),
    ).toEqual(["gone.json"]);
  });

  it("the registry output has no orphan item (run pnpm --filter @fma-ds/ds build)", () => {
    expect(readOrphanOutputs()).toEqual([]);
  });

  // A registryOutDir pointing at a source folder must never cost its package.json.
  it("only ever flags registry item files", () => {
    const dir = mkdtempSync(join(tmpdir(), "registry-out-"));
    const item = JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry-item.json" });
    writeFileSync(join(dir, "gone.json"), item);
    writeFileSync(join(dir, "button.json"), item);
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "x" }));
    writeFileSync(join(dir, "tsconfig.json"), "{ // not even JSON\n}");
    expect(readOrphanOutputs(dir, ["button"])).toEqual(["gone.json"]);
  });
});
