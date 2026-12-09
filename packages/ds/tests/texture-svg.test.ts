import { describe, expect, it } from "vitest";
import { ThemeSpotlightSchema } from "@/lib/theme/schema";
import { parseTextureSvg } from "@/lib/theme/texture";

const PATH = '<path d="M0 0h8v8H0z"/>';

describe("parseTextureSvg", () => {
  it("accepts a plain svg and reads its size", () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16px" height="12"> ${PATH} </svg>`;
    expect(parseTextureSvg(`\n${svg}\n`)).toEqual({ svg, size: "16px 12px" });
  });

  it("keeps a decimal size, and the saved spotlight still parses", () => {
    const svg = `<svg viewBox="0 0 23.6 23.6" width="10.5">${PATH}</svg>`;
    const parsed = parseTextureSvg(svg);
    expect(parsed).toEqual({ svg, size: "10.5px 23.6px" });
    expect(ThemeSpotlightSchema.safeParse({ fill: "solid", texture: parsed }).success).toBe(true);
  });

  it("rejects non-svg", () => {
    expect(parseTextureSvg("<div>hi</div>")).toEqual({ error: "not-svg" });
    expect(parseTextureSvg("")).toEqual({ error: "not-svg" });
  });

  it("rejects script, event handlers, external hrefs and foreignObject", () => {
    const unsafe = [
      `<svg width="8" height="8"><script>alert(1)</script></svg>`,
      `<svg width="8" height="8" onload="x()">${PATH}</svg>`,
      `<svg width="8" height="8"><image href="https://a.test/x.png"/></svg>`,
      `<svg width="8" height="8"><a href="javascript:x()">${PATH}</a></svg>`,
      `<svg width="8" height="8"><foreignObject></foreignObject></svg>`,
    ];
    for (const svg of unsafe) expect(parseTextureSvg(svg)).toEqual({ error: "unsafe" });
  });

  it("falls back to viewBox size", () => {
    const svg = `<svg viewBox="0 0 24 10">${PATH}</svg>`;
    expect(parseTextureSvg(svg)).toEqual({ svg, size: "24px 10px" });
    expect(parseTextureSvg(`<svg>${PATH}</svg>`)).toEqual({ error: "no-size" });
  });
});
