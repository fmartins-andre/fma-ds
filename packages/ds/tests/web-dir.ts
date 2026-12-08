// apps/web, when the repo has it. packages/ can be brought into another repo by
// git subtree without the site: tests that read the site skip there.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "@fma-ds/registry/env";

export const WEB_DIR = join(REPO_ROOT, "apps", "web");
export const HAS_WEB = existsSync(WEB_DIR);
