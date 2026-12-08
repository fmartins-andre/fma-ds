// `shadcn build` only writes <registryOutDir>/<item>.json (distribution.json), never deletes. When
// an item leaves src/, its JSON would stay behind and keep it installable from
// the published site. Runs after `registry:build` and removes every .json in
// the output that isn't an item of registry.json (or registry.json itself).
//
// Run via `pnpm registry:prune` (packages/ds), part of `pnpm build`.

import { readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { DISTRIBUTION } from "@fma-ds/registry/distribution";
import { REPO_ROOT } from "@fma-ds/registry/env";

export const OUTPUT_DIR = join(REPO_ROOT, DISTRIBUTION.registryOutDir);
const REGISTRY_FILE = join(import.meta.dirname, "..", "registry.json");

export function orphanOutputs(itemNames: string[], files: string[]): string[] {
  const expected = new Set(["registry.json", ...itemNames.map((name) => `${name}.json`)]);
  return files.filter((file) => file.endsWith(".json") && !expected.has(file));
}

function registryItemNames(): string[] {
  const registry: { items: { name: string }[] } = JSON.parse(readFileSync(REGISTRY_FILE, "utf8"));
  return registry.items.map((item) => item.name);
}

// Only files shadcn wrote count: a registryOutDir pointing at a source folder by
// mistake must never cost its package.json or tsconfig.json.
function isRegistryItemFile(path: string): boolean {
  try {
    const { $schema } = JSON.parse(readFileSync(path, "utf8"));
    return typeof $schema === "string" && $schema.endsWith("/registry-item.json");
  } catch {
    return false;
  }
}

export function readOrphanOutputs(dir = OUTPUT_DIR, itemNames = registryItemNames()): string[] {
  return orphanOutputs(itemNames, readdirSync(dir)).filter((file) =>
    isRegistryItemFile(join(dir, file)),
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const file of readOrphanOutputs()) {
    rmSync(join(OUTPUT_DIR, file));
    console.log(`removed orphan ${file}`);
  }
}
