// `shadcn build` into the distribution's registryOutDir (distribution.json),
// then the prune of items that left src/. Run via `pnpm registry:build`.

import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { DISTRIBUTION, type Distribution } from "@fma-ds/registry/distribution";
import { REPO_ROOT } from "@fma-ds/registry/env";

export function registryBuildArgs(distribution: Distribution, root = REPO_ROOT): string[] {
  return ["build", "--cwd", ".", "--output", join(root, distribution.registryOutDir)];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  execFileSync("pnpm", ["exec", "shadcn", ...registryBuildArgs(DISTRIBUTION)], {
    stdio: "inherit",
  });
  execFileSync("pnpm", ["registry:prune"], { stdio: "inherit" });
}
