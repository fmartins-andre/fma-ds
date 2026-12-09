// apps/web, when the repo has it. packages/ can be brought into another repo by
// git subtree without the site, or with a site of its own that keeps only some of
// its pieces: each test that reads the site skips when the piece it reads is missing.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "@fma-ds/registry/env";

export const WEB_DIR = join(REPO_ROOT, "apps", "web");

/** Whether apps/web has `path` (a file or a folder, relative to apps/web). */
export function hasWebFile(path: string) {
  return existsSync(join(WEB_DIR, path));
}
