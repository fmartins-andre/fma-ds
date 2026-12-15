export const SPOTLIGHT_VARIANTS = ["solid", "soft", "ghost"] as const;

/**
 * `true` and `"solid"` are the same: the tone's full color. `"soft"` is its light tint. `"ghost"`
 * keeps the component's own background, with the gradient ending on the light tint.
 */
export type SpotlightProps = { spotlight?: boolean | (typeof SPOTLIGHT_VARIANTS)[number] };

export const SPOTLIGHT_ATTR = "data-spotlight";

/** The `data-spotlight` value: `"soft"`, `"ghost"`, `""` for solid, or no attribute. */
export function spotlightAttr(
  value: SpotlightProps["spotlight"],
): "soft" | "ghost" | "" | undefined {
  if (value === "soft" || value === "ghost") return value;
  return value ? "" : undefined;
}
