// Spotlight textures: the catalog types and helpers, without Vite so the registry
// generator (Node) can use them too. The SVGs live in src/textures.

import { z } from "zod";

export const TextureMetaSchema = z
  .object({
    title: z.string().min(1),
    size: z.string().regex(/^\d+(\.\d+)?px \d+(\.\d+)?px$/, 'must look like "16px 16px"'),
    source: z.enum(["original", "third-party"]).default("original"),
    origin: z.string().optional(),
  })
  .refine((meta) => meta.source !== "third-party" || meta.origin, {
    message: "third-party textures need an origin",
    path: ["origin"],
  });

export type Texture = { name: string; svg: string; size: string; title: string };

export type TextureCatalog = Record<string, Pick<Texture, "svg" | "size">>;

/** A CSS `url()` for an SVG; single quotes inside the SVG, so the url("...") stays valid. */
export function textureDataUri(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg.trim().replaceAll('"', "'"))}")`;
}

/** The textures a distribution publishes ("*" = all), in `all` order. */
export function selectTextures(all: Texture[], wanted: "*" | string[]): Texture[] {
  if (wanted === "*") return all;
  for (const name of wanted) {
    if (!all.some((texture) => texture.name === name)) {
      throw new Error(`Unknown texture in distribution.json: ${name}`);
    }
  }
  return all.filter((texture) => wanted.includes(texture.name));
}

export function textureCatalog(list: Texture[]): TextureCatalog {
  return Object.fromEntries(list.map(({ name, svg, size }) => [name, { svg, size }]));
}

const UNSAFE_SVG =
  /<script|<foreignObject|\son[a-z]+\s*=|href\s*=\s*["']?\s*(https?:|\/\/|javascript:)/i;

/**
 * Validates an SVG the user imports as a texture and reads its tile size (px) from
 * `width`/`height`, else the `viewBox`. shortcut: a pattern check, not a sanitizer; the SVG only
 * ever renders as a CSS mask image (no scripts run there), so this guards what we export.
 */
export function parseTextureSvg(
  text: string,
): { svg: string; size: string } | { error: "not-svg" | "unsafe" | "no-size" } {
  const svg = text.trim();
  if (!/^(<\?xml[^>]*\?>\s*)?<svg[\s>]/i.test(svg) || !/<\/svg>\s*$/i.test(svg)) {
    return { error: "not-svg" };
  }
  if (UNSAFE_SVG.test(svg)) return { error: "unsafe" };
  const root = /<svg\b[^>]*>/i.exec(svg)?.[0] ?? "";
  const attr = (name: string) =>
    new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, "i").exec(root)?.[1];
  const px = (value?: string) => {
    const match = /^\s*(\d+(?:\.\d+)?)(?:px)?\s*$/.exec(value ?? "");
    return match ? Number(match[1]) : undefined;
  };
  const box = attr("viewBox")
    ?.trim()
    .split(/[\s,]+/);
  const width = px(attr("width")) ?? px(box?.[2]);
  const height = px(attr("height")) ?? px(box?.[3]);
  if (!width || !height) return { error: "no-size" };
  return { svg, size: `${width}px ${height}px` };
}
