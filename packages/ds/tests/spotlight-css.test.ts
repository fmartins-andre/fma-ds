import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { discoverStyles, processStyle } from "../scripts/gen-registry-json";
import { THEME_VARS } from "../src/lib/theme/css";

const dir = join(__dirname, "..", "src", "styles");
const css = readFileSync(join(dir, "spotlight", "spotlight.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);
const FIXED_GRAY =
  /\b(bg|text|border|ring|outline|fill|stroke|from|via|to|divide|shadow|placeholder|decoration|caret|accent)-(neutral|gray|zinc|slate|stone)-\d{2,3}\b|--color-(neutral|gray|zinc|slate|stone)-\d{2,3}\b/;
// Theme variables, the tone variables from tone.ts, and the item's own --spotlight-*.
const ALLOWED = [
  ...THEME_VARS,
  "--primary",
  "--primary-foreground",
  /^--tone(-[a-z]+)*$/,
  /^--spotlight(-[a-z]+)*$/,
];

describe("spotlight css", () => {
  it("only reads theme and tone variables", () => {
    const used = [...css.matchAll(/var\(\s*(--[\w-]+)/g)].map((match) => match[1]);
    expect(used.length).toBeGreaterThan(0);
    const unknown = used.filter(
      (name) => !ALLOWED.some((ok) => (typeof ok === "string" ? ok === name : ok.test(name))),
    );
    expect(unknown).toEqual([]);
  });

  it("never reads --background or --foreground", () => {
    expect(css).not.toMatch(/var\(\s*--(background|foreground)\b/);
  });

  it("no fixed Tailwind grays", () => {
    expect(FIXED_GRAY.test(css)).toBe(false);
  });

  it("without --spotlight-on every value falls back to off", () => {
    expect(css).not.toMatch(/var\(--spotlight-on\)/);
    expect(css).toMatch(/var\(--spotlight-texture, linear-gradient\(transparent, transparent\)\)/);
  });

  it("the registry item carries the css and category style", () => {
    const style = discoverStyles(join(__dirname, ".."), "src/styles").find(
      (item) => item.id === "spotlight",
    );
    if (!style) throw new Error("spotlight style not discovered");
    const item = processStyle(style, join(__dirname, ".."));
    expect(item).toMatchObject({
      name: "spotlight",
      type: "registry:style",
      categories: ["style"],
    });
    // Layered, so Tailwind utilities on the same element still win over the (off) spotlight.
    expect(Object.keys(item.css ?? {})).toEqual(["@layer components"]);
    const supports = (item.css as Record<string, Record<string, object>>)["@layer components"]?.[
      "@supports (color: oklch(from red l c h))"
    ];
    expect(Object.keys(supports ?? {})).toEqual(["[data-spotlight]", "[data-spotlight]::after"]);
    expect(Object.keys((item.css as Record<string, object>)["@layer components"])).toEqual([
      "[data-spotlight]",
      "[data-spotlight]::after",
      "@supports (color: oklch(from red l c h))",
    ]);
  });
});
