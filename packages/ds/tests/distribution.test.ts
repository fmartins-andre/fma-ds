import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DISTRIBUTION, namespacedItem, parseDistribution } from "@fma-ds/registry/distribution";
import { REPO_ROOT } from "@fma-ds/registry/env";
import { describe, expect, it } from "vitest";

describe("distribution.json", () => {
  it("is the repo root's distribution.json, validated", () => {
    const file = JSON.parse(readFileSync(join(REPO_ROOT, "distribution.json"), "utf8"));
    expect(DISTRIBUTION).toEqual(parseDistribution(file));
  });

  it.each([
    [{ namespace: "fma-ds" }, /namespace/],
    [{ installDir: "a/b" }, /installDir/],
    [{ registryOutDir: "../out" }, /registryOutDir/],
    [{ registryOutDir: "/abs" }, /registryOutDir/],
    [{ themes: ["nature"] }, /themes.*default/],
    [{ themes: [] }, /themes/],
  ])("rejects %o", (patch, message) => {
    expect(() => parseDistribution({ ...DISTRIBUTION, ...patch })).toThrow(message);
  });

  it("names the file and every problem at once", () => {
    expect(() => parseDistribution({})).toThrow(
      /distribution\.json[\s\S]*namespace[\s\S]*installDir[\s\S]*registryOutDir[\s\S]*themes/,
    );
  });

  it("namespacedItem prefixes the namespace", () => {
    expect(namespacedItem("button")).toBe(`${DISTRIBUTION.namespace}/button`);
  });
});
