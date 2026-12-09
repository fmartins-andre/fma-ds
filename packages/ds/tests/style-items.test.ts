import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { discoverStyles, processStyle } from "../scripts/gen-registry-json";

const root = join(__dirname, "fixtures");
const styles = discoverStyles(root, "styles");

describe("style items", () => {
  it("a style folder becomes a css item with category style", () => {
    const item = processStyle(styles[0], root);
    expect(item).toMatchObject({
      name: "demo",
      type: "registry:style",
      categories: ["style"],
      css: { "[data-demo]::after": { content: '""', inset: "0" } },
    });
  });

  it("ts files in the folder are published as lib files", () => {
    const item = processStyle(styles[0], root);
    expect(item.files).toHaveLength(1);
    expect(item.files?.[0]).toMatchObject({
      target: expect.stringMatching(/^lib\/[^/]+\/demo\/demo\.ts$/),
      type: "registry:lib",
    });
    expect(item.registryDependencies).toEqual([expect.stringMatching(/\/tone$/)]);
  });

  it("a folder without meta.json is ignored", () => {
    expect(styles.map((style) => style.id)).toEqual(["demo"]);
  });
});
