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

/**
 * A texture as a mask layer: the tile repeated by CSS, or, turned, an SVG pattern that covers the
 * whole surface (an SVG pattern tiles seamlessly at any angle; CSS can't turn one mask layer).
 * The tile stays its own size in px. `readTextureLayer` undoes it.
 */
export function textureLayer(
  { svg, size }: Pick<Texture, "svg" | "size">,
  rotate = 0,
): { image: string; size: string } {
  if (!rotate) return { image: textureDataUri(svg), size };
  const [width, height] = size.split(" ").map((value) => Number.parseFloat(value));
  // The tile as an <image>, so its own width/height/viewBox never matter inside the pattern.
  const tile = encodeURIComponent(svg.trim()).replaceAll("'", "%27");
  return {
    image: textureDataUri(
      `<svg xmlns='http://www.w3.org/2000/svg' width='100%' height='100%'><defs><pattern id='t' width='${width}' height='${height}' patternUnits='userSpaceOnUse' patternTransform='rotate(${rotate})'><image href='data:image/svg+xml,${tile}' width='${width}' height='${height}'/></pattern></defs><rect width='100%' height='100%' fill='url(#t)'/></svg>`,
    ),
    size: "100% 100%",
  };
}

const TURNED =
  /^<svg [^>]*><defs><pattern id='t' width='([\d.]+)' height='([\d.]+)' patternUnits='userSpaceOnUse' patternTransform='rotate\((-?[\d.]+)\)'><image href='data:image\/svg\+xml,([^']*)'/;

/** The tile and angle back from `textureLayer`'s output (the decoded svg and its mask size). */
export function readTextureLayer(svg: string, size: string) {
  const turned = TURNED.exec(svg);
  if (!turned) return { svg, size, rotate: 0 };
  return {
    svg: decodeURIComponent(turned[4] ?? ""),
    size: `${turned[1]}px ${turned[2]}px`,
    rotate: Number(turned[3]),
  };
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
