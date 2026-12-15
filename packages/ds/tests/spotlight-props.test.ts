import { describe, expect, it } from "vitest";
import { spotlightAttr } from "@/styles/spotlight/spotlight-props";

describe("spotlightAttr", () => {
  it.each([
    ["soft", "soft"],
    [true, ""],
    ["solid", ""],
    [false, undefined],
    [undefined, undefined],
  ] as const)("spotlightAttr(%s) is %s", (input, out) => {
    expect(spotlightAttr(input)).toBe(out);
  });
});
