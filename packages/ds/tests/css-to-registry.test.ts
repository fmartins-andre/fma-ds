import { describe, expect, it } from "vitest";
import { cssToRegistryObject } from "../scripts/css-to-registry";

describe("cssToRegistryObject", () => {
  it("flat rules", () => {
    expect(cssToRegistryObject(".a { color: red; margin: 0 }\n.b{padding:1px;}")).toEqual({
      ".a": { color: "red", margin: "0" },
      ".b": { padding: "1px" },
    });
  });

  it("pseudo-elements and attribute selectors", () => {
    expect(cssToRegistryObject("[data-spotlight]::after { content: ''; inset: 0 }")).toEqual({
      "[data-spotlight]::after": { content: "''", inset: "0" },
    });
  });

  it("nested @media", () => {
    expect(
      cssToRegistryObject("@media (min-width: 640px) { .a { color: red } .b { top: 0 } }"),
    ).toEqual({ "@media (min-width: 640px)": { ".a": { color: "red" }, ".b": { top: "0" } } });
  });

  it("comments are dropped", () => {
    expect(cssToRegistryObject("/* x { */ .a { /* y */ color: red } /* z */")).toEqual({
      ".a": { color: "red" },
    });
  });

  it("url() with ; and quotes survives", () => {
    const value = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'/>")`;
    expect(cssToRegistryObject(`.a { background-image: ${value}; color: red }`)).toEqual({
      ".a": { "background-image": value, color: "red" },
    });
  });

  it("repeated selectors merge", () => {
    expect(cssToRegistryObject(".a { color: red } .a { top: 0 }")).toEqual({
      ".a": { color: "red", top: "0" },
    });
  });

  it("unbalanced braces throw", () => {
    expect(() => cssToRegistryObject(".a { color: red")).toThrow();
    expect(() => cssToRegistryObject(".a { color: red } }")).toThrow();
  });
});

describe("cssToRegistryObject, spotlight-style CSS", () => {
  it("keeps functions, commas, parentheses and statement at-rules", () => {
    const mix = "color-mix(in oklab, var(--a) calc(var(--b, 0) * 100%), transparent)";
    const fallback = "var(--a, b(c, d))";
    const mask = "var(--x), linear-gradient(to left, black, transparent 80%)";
    expect(
      cssToRegistryObject(`@import "x";
[data-spotlight]::after {
  padding: calc(var(--p) * 2);
  background: ${mix};
  color: ${fallback};
  mask-composite: intersect;
  mask-image: ${mask};
}`),
    ).toEqual({
      "@import": '"x"',
      "[data-spotlight]::after": {
        padding: "calc(var(--p) * 2)",
        background: mix,
        color: fallback,
        "mask-composite": "intersect",
        "mask-image": mask,
      },
    });
  });
});
