import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { hasWebFile, WEB_DIR } from "./web-dir";

it("hasWebFile tells a missing piece of the site from a present one", () => {
  expect(hasWebFile("no/such/file.ts")).toBe(false);
  expect(hasWebFile("package.json")).toBe(existsSync(join(WEB_DIR, "package.json")));
});
