import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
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
    [{ registryOutDir: "." }, /registryOutDir/],
    [{ registryOutDir: "./" }, /registryOutDir/],
    [{ registryOutDir: "public//r" }, /registryOutDir/],
    [{ registryOutDir: "public/./r" }, /registryOutDir/],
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

  // What users read (stories, Storybook toolbar) names items through namespacedItem,
  // so a distribution with another namespace never tells them to install @fma-ds/...
  it("no source shows the namespace as a literal", () => {
    const root = join(import.meta.dirname, "..");
    const files = [
      ...readdirSync(join(root, "src"), { recursive: true, encoding: "utf8" }).map((f) =>
        join(root, "src", f),
      ),
      ...readdirSync(join(root, ".storybook")).map((f) => join(root, ".storybook", f)),
    ].filter((f) => /\.(ts|tsx)$/.test(f));
    const leaks = files.flatMap((file) =>
      readFileSync(file, "utf8")
        .split("\n")
        .map((line, i) => [line, i] as const)
        .filter(
          ([line]) => /@fma-ds\/(?!registry\b|ds\b)/.test(line) && !/^\s*(\/\/|\*)/.test(line),
        )
        .map(([line, i]) => `${relative(root, file)}:${i + 1}: ${line.trim()}`),
    );
    expect(leaks).toEqual([]);
  });

  it("namespacedItem prefixes the namespace", () => {
    expect(namespacedItem("button")).toBe(`${DISTRIBUTION.namespace}/button`);
  });
});
