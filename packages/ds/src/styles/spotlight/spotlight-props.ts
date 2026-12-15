export const SPOTLIGHT_VARIANTS = ["solid", "soft"] as const;

/** `true` and `"solid"` are the same: the tone's full color. `"soft"` is its light tint. */
export type SpotlightProps = { spotlight?: boolean | (typeof SPOTLIGHT_VARIANTS)[number] };

export const SPOTLIGHT_ATTR = "data-spotlight";

/** The `data-spotlight` value: `"soft"`, `""` for solid, or no attribute. */
export function spotlightAttr(value: SpotlightProps["spotlight"]): "soft" | "" | undefined {
  if (value === "soft") return "soft";
  return value ? "" : undefined;
}
