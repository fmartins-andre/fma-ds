/// <reference types="vite/client" />
// Spotlight textures: one <name>.svg (painted black, used as a CSS mask) plus a
// <name>.meta.json each, found by import.meta.glob, so adding a texture is adding
// two files. The distribution's `textures` picks which are published.

import { DISTRIBUTION } from "@fma-ds/registry/distribution";
import {
  selectTextures,
  type Texture,
  TextureMetaSchema,
  textureCatalog,
} from "@/lib/theme/texture";

const SVGS = import.meta.glob<string>("./*.svg", { eager: true, import: "default", query: "?raw" });
const METAS = import.meta.glob<unknown>("./*.meta.json", { eager: true, import: "default" });

/** Every src/textures/*.svg, by name. */
export const ALL_TEXTURES: Texture[] = Object.entries(SVGS)
  .map(([path, svg]) => {
    const name = path.slice(2, -".svg".length);
    const meta = TextureMetaSchema.parse(METAS[`./${name}.meta.json`]);
    return { name, svg: svg.trim(), size: meta.size, title: meta.title };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

/** The textures this distribution publishes (distribution.json `textures`). */
export const TEXTURES: Texture[] = selectTextures(ALL_TEXTURES, DISTRIBUTION.textures);

export function getTexture(name: string): Texture | undefined {
  return TEXTURES.find((texture) => texture.name === name);
}

export { textureCatalog };
