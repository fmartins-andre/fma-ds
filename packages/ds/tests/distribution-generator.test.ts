// A distribution with another namespace, install folder and output folder:
// nothing generated may still say fma-ds.

import { join } from "node:path";
import { REPO_ROOT } from "@fma-ds/registry/env";
import { describe, expect, it, vi } from "vitest";

vi.mock("@fma-ds/registry/distribution", async (importOriginal) => {
  const real = await importOriginal<typeof import("@fma-ds/registry/distribution")>();
  const DISTRIBUTION = {
    namespace: "@acme",
    installDir: "acme",
    registryOutDir: "public/r",
    themes: "*" as const,
    textures: "*" as const,
  };
  return { ...real, DISTRIBUTION, namespacedItem: (name: string) => `@acme/${name}` };
});

const { processComponent, processThemes } = await import("../scripts/gen-registry-json");
const { installedImport } = await import("../scripts/story-snippets");
const { OUTPUT_DIR } = await import("../scripts/prune-registry-output");
const { registryBuildArgs } = await import("../scripts/registry-build");
const { DISTRIBUTION } = await import("@fma-ds/registry/distribution");

describe("another distribution", () => {
  it("a fork's namespace and folders reach every generated path", () => {
    const item = processComponent("menubar");
    expect(item?.author).toBe("@acme/ds");
    expect(item?.files?.[0]?.target).toBe("components/acme/menubar.tsx");
    expect(item?.registryDependencies?.length).toBeGreaterThan(0);
    expect(item?.registryDependencies?.every((d) => d.startsWith("@acme/"))).toBe(true);
    expect(JSON.stringify(item)).not.toContain("fma-ds");
  });

  it("theme items carry the fork's author", () => {
    const themes = processThemes(join(import.meta.dirname, ".."), "*");
    expect(themes.length).toBeGreaterThan(0);
    expect(themes.every((item) => item.author === "@acme/ds")).toBe(true);
  });

  it("copyable code imports from the fork's folders", () => {
    expect(installedImport("./badge", "badge", "core")).toBe("@/components/acme/badge");
    expect(installedImport("./app-sidebar", "app-sidebar", "blocks")).toBe(
      "@/components/acme/app-sidebar/app-sidebar",
    );
    expect(installedImport("@/hooks/use-mobile", "x", "core")).toBe("@/hooks/acme/use-mobile");
  });

  it("the registry is built into registryOutDir and pruned there", () => {
    expect(registryBuildArgs(DISTRIBUTION, "/repo")).toEqual([
      "build",
      "--cwd",
      ".",
      "--output",
      "/repo/public/r",
    ]);
    expect(OUTPUT_DIR).toBe(join(REPO_ROOT, "public/r"));
  });
});
