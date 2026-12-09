// Scans src/core/*/meta.json + the matching <name>.tsx (registry:ui), plus the
// libs, hooks and blocks in src/lib, src/hooks and src/blocks that have
// metadata (registry:lib / registry:hook / registry:block) and the curated
// themes in src/themes/*.json (registry:theme), and produces registry.json (the
// shadcn-schema file that `shadcn build` then compiles into apps/web/public/r/*.json).
//
// Run via `pnpm generate:registry` (packages/ds) or `pnpm build` at the repo root.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ComponentMeta, Registry, RegistryItem } from "@fma-ds/registry";
import { ComponentMetaSchema } from "@fma-ds/registry";
import { DISTRIBUTION, namespacedItem } from "@fma-ds/registry/distribution";
import { readRegistryEnv } from "@fma-ds/registry/env";
import { ThemeSchema, themeRegistryItem } from "../src/lib/theme/index";
import {
  selectTextures,
  type Texture,
  type TextureCatalog,
  TextureMetaSchema,
  textureCatalog,
} from "../src/lib/theme/texture";
import { cssToRegistryObject } from "./css-to-registry";

const CORE_DIR = "src/core";

// Everything installs under the distribution's folders ("fma-ds") and depends on
// other items through its namespace ("@fma-ds"), both from distribution.json, so a
// consumer's official shadcn components (components/ui, hooks, lib) can never
// overwrite or stand in for ours. Consumers register the namespace in their
// components.json.
export const NAMESPACE = DISTRIBUTION.namespace;
const INSTALL_DIR = DISTRIBUTION.installDir;
const AUTHOR = `${NAMESPACE}/ds`;
const toRegistryDependency = namespacedItem;

// npm dependencies ship with the range from package.json ("pkg@^8.21.3"), so
// consumers get the major these components were tested against, not whatever
// "latest" is (a new major can break them, as TanStack Table v9 would).
const PACKAGE_JSON: Record<"dependencies" | "devDependencies", Record<string, string>> = JSON.parse(
  readFileSync("package.json", "utf8"),
);
const PACKAGE_RANGES = PACKAGE_JSON.dependencies;
const DEV_RANGES = PACKAGE_JSON.devDependencies;

export function withVersion(name: string, ranges = PACKAGE_RANGES): string {
  const range = ranges[name];
  return range && !/^(catalog|workspace):/.test(range) ? `${name}@${range}` : name;
}

// A dependency that ships no types needs its @types package in the consumer too,
// or the installed item fails a strict tsc on the import.
export function detectTypePackages(dependencies: string[], ranges = DEV_RANGES): string[] {
  return dependencies
    .map((name) => `@types/${name}`)
    .filter((name) => name in ranges)
    .map((name) => withVersion(name, ranges));
}

/** "pkg@^1.0.0" or "@scope/pkg@^1.0.0" → the package name. */
export function packageName(dependency: string): string {
  const at = dependency.lastIndexOf("@");
  return at > 0 ? dependency.slice(0, at) : dependency;
}

// Modules published as their own registry items, besides src/core. Two shapes:
//   <dir>/<name>/meta.json       → every .ts/.tsx file in that folder (e.g. lib/input-masks/)
//   <dir>/<name>.meta.json       → the single <dir>/<name>.ts(x) next to it (e.g. lib/types.ts)
// Files keep their relative path under lib/<installDir>/, hooks/<installDir>/ or
// components/<installDir>/ on install; the shadcn CLI rewrites imports between
// registry files to their installed paths.
// Blocks (src/blocks/<name>/) are multi-file compositions of core components,
// installed as components/<name>/; their stories are left out like core's.
const MODULE_DIRS = [
  { dir: "src/lib", target: `lib/${INSTALL_DIR}`, type: "registry:lib" },
  { dir: "src/hooks", target: `hooks/${INSTALL_DIR}`, type: "registry:hook" },
  { dir: "src/blocks", target: `components/${INSTALL_DIR}`, type: "registry:block" },
] as const;
const STYLES_DIR = "src/styles";
// A CSS-only item: the shadcn CLI appends its `css` to the consumer's global CSS.
export const STYLE_ITEM_TYPE = "registry:style";
const THEMES_DIR = "src/themes";
const TEXTURES_DIR = "src/textures";
const OUTPUT_FILE = "registry.json";

function toTitle(id: string): string {
  return id
    .split("-")
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(" ");
}

// A bare import specifier is the installable package name plus an optional
// subpath (e.g. "@base-ui/react/drawer", "lucide-react/icons/check"). Only
// the package name itself belongs in a dependencies list — the subpath isn't
// a real npm package "@base-ui/react/drawer" would 404 if passed to a package
// manager.
function toPackageName(spec: string): string {
  const parts = spec.split("/");
  // biome-ignore lint/style/noNonNullAssertion: split() on a non-empty string always yields at least 1 element
  return spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0]!;
}

// Drops block comments and whole-line "//" comments so import examples in
// docs (e.g. "import { addDays } from 'date-fns'" in a JSDoc) aren't mistaken
// for real imports.
export function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

export function detectNpmDependencies(source: string): string[] {
  const code = stripComments(source);
  const deps = new Set<string>();
  const importRegex = /from\s+["']([^"']+)["']/g;
  let match: RegExpExecArray | null;
  // biome-ignore lint/suspicious/noAssignInExpressions: loop over all matches
  while ((match = importRegex.exec(code)) !== null) {
    // biome-ignore lint/style/noNonNullAssertion: capture group 1 always matches when the regex matches
    const spec = match[1]!;
    // Skip relative imports, our own "@/..." alias, node builtins, and react /
    // react-dom (peer deps the consumer already has) — anything else is a real
    // npm dependency the vendored component needs (react-aria-components, "cn",
    // class-variance-authority, @radix-ui/*, lucide-react, whatever comes next).
    if (
      spec.startsWith(".") ||
      spec.startsWith("@/") ||
      spec.startsWith("node:") ||
      spec === "react" ||
      spec === "react-dom" ||
      spec.startsWith("react-dom/")
    ) {
      continue;
    }
    deps.add(toPackageName(spec));
  }
  return [...deps];
}

export function detectRegistryDependencies(source: string, componentId: string): string[] {
  const code = stripComments(source);
  const deps = new Set<string>();
  // Another core component via the "@/core/x/x" alias, a published lib/hook
  // via "@/lib/x", "@/lib/x/sub" or "@/hooks/x", or a block one block builds on
  // via "@/blocks/x/<file>" (an app-shell on the page-header). "@/lib/utils" is
  // skipped: it's the standard shadcn alias every consumer already has.
  const aliasImportRegexes = [
    /from\s+["']@\/core\/([^/"']+)\/\1["']/g,
    /from\s+["']@\/(?:lib|hooks)\/([^/"']+)(?:\/[^"']*)?["']/g,
    /from\s+["']@\/blocks\/([^/"']+)\/[^"']+["']/g,
    /from\s+["']@\/styles\/([^/"']+)\/[^"']+["']/g,
  ];
  for (const regex of aliasImportRegexes) {
    let match: RegExpExecArray | null;
    // biome-ignore lint/suspicious/noAssignInExpressions: loop over all matches
    while ((match = regex.exec(code)) !== null) {
      // biome-ignore lint/style/noNonNullAssertion: capture group 1 always matches when the regex matches
      const depId = match[1]!;
      // A translation folder belongs to its language pack, not to an item.
      if (depId !== componentId && depId !== "utils" && !depId.endsWith("-i18n")) deps.add(depId);
    }
  }
  return [...deps];
}

export function processComponent(componentId: string): RegistryItem | null {
  const dir = join(CORE_DIR, componentId);
  const metaPath = join(dir, "meta.json");
  const sourcePath = join(dir, `${componentId}.tsx`);

  if (!existsSync(sourcePath)) {
    console.warn(`Skipping ${componentId}: no ${componentId}.tsx next to meta.json`);
    return null;
  }

  const meta = ComponentMetaSchema.parse(JSON.parse(readFileSync(metaPath, "utf8")));
  const source = readFileSync(sourcePath, "utf8");

  const registryDependencies = detectRegistryDependencies(source, componentId);

  return {
    name: componentId,
    type: "registry:ui",
    title: toTitle(componentId),
    description: meta.description,
    author: AUTHOR,
    categories: [meta.category],
    files: [
      {
        path: `src/core/${componentId}/${componentId}.tsx`,
        target: `components/${INSTALL_DIR}/${componentId}.tsx`,
        type: "registry:component",
      },
    ],
    ...(registryDependencies.length > 0 && {
      registryDependencies: registryDependencies.map(toRegistryDependency),
    }),
    ...npmDependencies(source),
    meta: toItemMeta(meta),
  };
}

function npmDependencies(source: string): Pick<RegistryItem, "dependencies" | "devDependencies"> {
  const dependencies = detectNpmDependencies(source);
  const devDependencies = detectTypePackages(dependencies);
  return {
    dependencies: dependencies.map((name) => withVersion(name)),
    ...(devDependencies.length > 0 && { devDependencies }),
  };
}

function toItemMeta(meta: ComponentMeta): RegistryItem["meta"] {
  return {
    status: meta.status,
    source: meta.source,
    // Upstream sources (shadcn/ui, ReUI, react-credit-cards-2) are MIT too; see
    // THIRD_PARTY_NOTICES.md for their copyright notices.
    license: "MIT",
    ...(meta.origin && { origin: meta.origin }),
    tags: meta.tags,
  };
}

const isSourceFile = (file: string) =>
  /\.tsx?$/.test(file) && !file.endsWith(".stories.tsx") && !file.includes("-i18n/");

type ItemFileType = RegistryItem["files"][number]["type"];

// A language pack publishes each item's translation, which lives next to the item
// (`<item>-i18n/<item>-<language>.ts`) and stays out of the item's own install. The
// item is in the file name because the CLI resolves imports by name.
function translationFiles(id: string): RegistryItem["files"] {
  const language = id.match(/^i18n-(.+)$/)?.[1];
  if (!language) return [];
  return ["src/core", "src/blocks", "src/hooks"].flatMap((dir) =>
    readdirSync(dir, { recursive: true, encoding: "utf8" })
      .filter((file) => file.includes("-i18n/") && file.toLowerCase().endsWith(`-${language}.ts`))
      .sort()
      .map((file) => ({
        path: join(dir, file),
        target:
          dir === "src/core"
            ? `components/${INSTALL_DIR}/${file.slice(file.indexOf("/") + 1)}`
            : `${dir === "src/hooks" ? "hooks" : "components"}/${INSTALL_DIR}/${file}`,
        type: "registry:lib" as const,
      })),
  );
}

// Finds every lib/hook with metadata, in either shape described at MODULE_DIRS.
// Returned paths are relative to `root` (the packages/ds directory).
export function discoverModules(root = "."): { id: string; metaPath: string; files: string[] }[] {
  const modules: { id: string; metaPath: string; files: string[] }[] = [];
  for (const { dir } of MODULE_DIRS) {
    if (!existsSync(join(root, dir))) continue;
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      if (entry.isDirectory() && existsSync(join(root, dir, entry.name, "meta.json"))) {
        const files = readdirSync(join(root, dir, entry.name), {
          recursive: true,
          encoding: "utf8",
        })
          .filter(isSourceFile)
          .sort()
          .map((file) => join(dir, entry.name, file));
        modules.push({ id: entry.name, metaPath: join(dir, entry.name, "meta.json"), files });
      } else if (entry.isFile() && entry.name.endsWith(".meta.json")) {
        const id = entry.name.slice(0, -".meta.json".length);
        const files = [`${id}.ts`, `${id}.tsx`]
          .map((file) => join(dir, file))
          .filter((file) => existsSync(join(root, file)));
        modules.push({ id, metaPath: join(dir, entry.name), files });
      }
    }
  }
  return modules;
}

export function processModule(module: {
  id: string;
  metaPath: string;
  files: string[];
}): RegistryItem {
  // biome-ignore lint/style/noNonNullAssertion: discoverModules only returns paths under a MODULE_DIRS entry
  const base = MODULE_DIRS.find(({ dir }) => module.metaPath.startsWith(`${dir}/`))!;
  if (module.files.length === 0) {
    throw new Error(`${module.metaPath} has no source file next to it`);
  }

  const meta = ComponentMetaSchema.parse(JSON.parse(readFileSync(module.metaPath, "utf8")));
  const translations = translationFiles(module.id);
  const source = [...module.files, ...translations.map((file) => file.path)]
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
  const registryDependencies = detectRegistryDependencies(source, module.id);

  return {
    name: module.id,
    type: base.type,
    title: toTitle(module.id),
    description: meta.description,
    author: AUTHOR,
    categories: [meta.category],
    files: [
      ...module.files.map((file) => ({
        path: file,
        target: `${base.target}/${file.slice(base.dir.length + 1)}`,
        type: (base.type === "registry:block" ? "registry:component" : base.type) as ItemFileType,
      })),
      ...translations,
    ],
    ...(registryDependencies.length > 0 && {
      registryDependencies: registryDependencies.map(toRegistryDependency),
    }),
    ...npmDependencies(source),
    meta: toItemMeta(meta),
  };
}

export type StyleFolder = {
  id: string;
  dir: string;
  cssPath: string;
  metaPath: string;
  files: string[];
};

// src/styles/<id>/ with <id>.css and meta.json; the .ts files beside them are published as libs.
export function discoverStyles(root = ".", dir = STYLES_DIR): StyleFolder[] {
  if (!existsSync(join(root, dir))) return [];
  return readdirSync(join(root, dir), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({ id: entry.name, dir: join(dir, entry.name) }))
    .filter(
      ({ id, dir: folder }) =>
        existsSync(join(root, folder, "meta.json")) && existsSync(join(root, folder, `${id}.css`)),
    )
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(({ id, dir: folder }) => ({
      id,
      dir: folder,
      cssPath: join(folder, `${id}.css`),
      metaPath: join(folder, "meta.json"),
      files: readdirSync(join(root, folder), { recursive: true, encoding: "utf8" })
        .filter(isSourceFile)
        .sort()
        .map((file) => join(folder, file)),
    }));
}

export function processStyle(style: StyleFolder, root = "."): RegistryItem {
  const meta = ComponentMetaSchema.parse(
    JSON.parse(readFileSync(join(root, style.metaPath), "utf8")),
  );
  const source = style.files.map((file) => readFileSync(join(root, file), "utf8")).join("\n");
  const registryDependencies = detectRegistryDependencies(source, style.id);
  return {
    name: style.id,
    type: STYLE_ITEM_TYPE,
    title: toTitle(style.id),
    description: meta.description,
    author: AUTHOR,
    categories: [meta.category],
    css: cssToRegistryObject(readFileSync(join(root, style.cssPath), "utf8")),
    files: style.files.map((file) => ({
      path: file,
      target: `lib/${INSTALL_DIR}/${style.id}/${file.slice(style.dir.length + 1)}`,
      type: "registry:lib" as const,
    })),
    ...(registryDependencies.length > 0 && {
      registryDependencies: registryDependencies.map(toRegistryDependency),
    }),
    ...npmDependencies(source),
    meta: toItemMeta(meta),
  };
}

/** The src/themes/<name>.json picked by distribution.json as registry:theme items; the file name must match its `name`. */
export function processThemes(
  root = ".",
  wanted = DISTRIBUTION.themes,
  textures: TextureCatalog = textureCatalog(loadTextures(root)),
): RegistryItem[] {
  const files = readdirSync(join(root, THEMES_DIR)).filter((file) => file.endsWith(".json"));
  for (const name of wanted === "*" ? [] : wanted) {
    if (!files.includes(`${name}.json`))
      throw new Error(`Unknown theme in distribution.json: ${name}`);
  }
  return files
    .filter((file) => wanted === "*" || wanted.includes(file.replace(/\.json$/, "")))
    .sort()
    .map((file) => {
      const theme = ThemeSchema.parse(
        JSON.parse(readFileSync(join(root, THEMES_DIR, file), "utf8")),
      );
      if (`${theme.name}.json` !== file) {
        throw new Error(`${THEMES_DIR}/${file} is named "${theme.name}"`);
      }
      return themeRegistryItem(theme, textures);
    });
}

/** The src/textures/<name>.svg picked by distribution.json, with their meta, for the Node side. */
export function loadTextures(root = ".", wanted = DISTRIBUTION.textures): Texture[] {
  const dir = join(root, TEXTURES_DIR);
  const all = readdirSync(dir)
    .filter((file) => file.endsWith(".svg"))
    .sort()
    .map((file) => {
      const name = file.slice(0, -".svg".length);
      const meta = TextureMetaSchema.parse(
        JSON.parse(readFileSync(join(dir, `${name}.meta.json`), "utf8")),
      );
      return {
        name,
        svg: readFileSync(join(dir, file), "utf8").trim(),
        size: meta.size,
        title: meta.title,
      };
    });
  return selectTextures(all, wanted);
}

// Fail before scanning anything if the environment is incomplete.
function siteUrlOrExit() {
  try {
    return readRegistryEnv().siteUrl;
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

// Items have no version numbers: the hash changes exactly when the published
// content does, and comparing two of them needs no bookkeeping. Paths are relative
// to packages/ds; a theme has no files, so its variables stand for its content.
export function contentHash(item: RegistryItem) {
  const content = item.files?.length
    ? item.files.map((file) => readFileSync(file.path, "utf8")).join("\n")
    : JSON.stringify([item.cssVars, item.css]);
  return createHash("sha256").update(content).digest("hex").slice(0, 12);
}

export function main() {
  const siteUrl = siteUrlOrExit();
  console.log("Discovering components...");
  const componentIds = readdirSync(CORE_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== "_incoming")
    .map((entry) => entry.name)
    .filter((id) => existsSync(join(CORE_DIR, id, "meta.json")));

  console.log(`Found ${componentIds.length} components`);

  const items: RegistryItem[] = [];
  for (const id of componentIds) {
    const item = processComponent(id);
    if (item) {
      items.push(item);
      console.log(`Processed ${item.name}`);
    }
  }

  const modules = discoverModules();
  console.log(`Found ${modules.length} libs/hooks/blocks`);
  for (const module of modules) {
    const item = processModule(module);
    items.push(item);
    console.log(`Processed ${item.name} (${item.type})`);
  }

  const styles = discoverStyles();
  console.log(`Found ${styles.length} styles`);
  for (const style of styles) items.push(processStyle(style));

  const themes = processThemes();
  console.log(`Found ${themes.length} themes`);
  items.push(...themes);

  items.sort((a, b) => a.name.localeCompare(b.name));
  for (const item of items) item.meta = { ...item.meta, contentHash: contentHash(item) };

  const registry: Registry = {
    name: NAMESPACE,
    $schema: "https://ui.shadcn.com/schema/registry.json",
    // Where apps/web is deployed (FMA_DS_SITE_URL). shadcn's `build` command
    // requires a valid URL here, even locally.
    homepage: siteUrl,
    items,
  };

  writeFileSync(OUTPUT_FILE, `${JSON.stringify(registry, null, 2)}\n`);
  console.log(`Generated ${OUTPUT_FILE} with ${items.length} items`);
  console.log("Next: pnpm registry:build");
}

// Guard so importing this module from tests (to unit-test the pure functions
// above) doesn't also run the script against the filesystem.
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
