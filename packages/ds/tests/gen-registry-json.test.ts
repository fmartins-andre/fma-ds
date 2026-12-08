import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DISTRIBUTION } from "@fma-ds/registry/distribution";
import { describe, expect, it } from "vitest";
import {
  detectNpmDependencies,
  detectRegistryDependencies,
  detectTypePackages,
  discoverModules,
  NAMESPACE,
  packageName,
  processComponent,
  processModule,
  withVersion,
} from "../scripts/gen-registry-json";

const DIR = DISTRIBUTION.installDir;

describe("detectNpmDependencies", () => {
  it("collects real npm package imports", () => {
    const source = `
      import { cn } from "cn";
      import { cva } from "class-variance-authority";
      import { Button } from "react-aria-components";
    `;
    expect(detectNpmDependencies(source)).toEqual(
      expect.arrayContaining(["cn", "class-variance-authority", "react-aria-components"]),
    );
  });

  it("ignores relative imports, the @/ alias, node builtins, react and react-dom", () => {
    const source = `
      import { readFileSync } from "node:fs";
      import { helper } from "./helper";
      import { cn } from "@/lib/utils";
      import type * as React from "react";
      import { flushSync } from "react-dom";
      import { createRoot } from "react-dom/client";
    `;
    expect(detectNpmDependencies(source)).toEqual([]);
  });

  it("de-duplicates repeated imports", () => {
    const source = `
      import { cn } from "cn";
      import { cn as cn2 } from "cn";
    `;
    expect(detectNpmDependencies(source)).toEqual(["cn"]);
  });

  it("ignores import examples inside comments", () => {
    const source = `
      /**
       *   import { addDays } from 'date-fns'
       */
      // import { TZDate } from "@date-fns/tz";
      import { fromDate } from "@internationalized/date";
    `;
    expect(detectNpmDependencies(source)).toEqual(["@internationalized/date"]);
  });
});

describe("detectRegistryDependencies", () => {
  it("finds cross-component @/core/<id>/<id> imports, excluding self-imports", () => {
    const source = `
      import { Button } from "@/core/button/button";
      import { Card } from "@/core/card/card";
    `;
    expect(detectRegistryDependencies(source, "card-with-actions")).toEqual(
      expect.arrayContaining(["button", "card"]),
    );
  });

  it("excludes a self-referencing import", () => {
    const source = `import { Button } from "@/core/button/button";`;
    expect(detectRegistryDependencies(source, "button")).toEqual([]);
  });

  it("finds @/lib/<id>, @/lib/<id>/<sub> and @/hooks/<id> imports, skipping @/lib/utils", () => {
    const source = `
      import { cn } from "@/lib/utils";
      import type { Interval } from "@/lib/types";
      import { cpfMask } from "@/lib/input-masks/cpf-mask";
      import { useIsMobile } from "@/hooks/use-mobile";
    `;
    expect(detectRegistryDependencies(source, "some-component").sort()).toEqual([
      "input-masks",
      "types",
      "use-mobile",
    ]);
  });

  it("finds a block another block builds on, by its folder", () => {
    const source = `
      import { PageHeaderBreadcrumbs } from "@/blocks/page-header/page-header";
      import type { AppSidebar } from "@/blocks/app-sidebar/app-sidebar";
      import { useAppShell } from "./app-shell-context";
    `;
    expect(detectRegistryDependencies(source, "app-shell").sort()).toEqual([
      "app-sidebar",
      "page-header",
    ]);
  });
});

// Built from the real sources: everything installs under the installDir folders and
// depends on other items through the namespace, so a consumer's official
// shadcn components can't overwrite or stand in for ours.
describe("generated items", () => {
  const moduleItem = (id: string) => {
    const module = discoverModules().find((candidate) => candidate.id === id);
    if (!module) throw new Error(`No module ${id}`);
    return processModule(module);
  };

  it("installs components into components/<installDir> with namespaced dependencies", () => {
    const item = processComponent("menubar");
    expect(item?.files).toEqual([
      expect.objectContaining({ target: `components/${DIR}/menubar.tsx` }),
    ]);
    expect(item?.registryDependencies).toEqual([`${NAMESPACE}/dropdown-menu`, `${NAMESPACE}/tone`]);
  });

  it("installs hooks and libs into hooks/<installDir> and lib/<installDir>", () => {
    const hook = moduleItem("use-mask");
    expect(hook.files.map((file) => file.target)).toEqual([`hooks/${DIR}/use-mask.ts`]);
    expect(hook.registryDependencies).toEqual([`${NAMESPACE}/i18n`, `${NAMESPACE}/input-masks`]);

    const lib = moduleItem("input-masks");
    expect(lib.files.map((file) => file.target)).toContain(`lib/${DIR}/input-masks/cpf-mask.ts`);
  });

  it("installs blocks into their own folder under components/<installDir>", () => {
    const block = moduleItem("app-sidebar");
    expect(block.type).toBe("registry:block");
    expect(block.files.map((file) => file.target)).toContain(
      `components/${DIR}/app-sidebar/app-sidebar.tsx`,
    );
    expect(block.registryDependencies).toContain(`${NAMESPACE}/sidebar`);
  });
});

describe("npm dependency versions", () => {
  it("pins dependencies to the package.json range", () => {
    const ranges = { "@tanstack/react-table": "^8.21.3", react: "catalog:" };
    expect(withVersion("@tanstack/react-table", ranges)).toBe("@tanstack/react-table@^8.21.3");
    expect(withVersion("react", ranges)).toBe("react");
    expect(withVersion("unknown", ranges)).toBe("unknown");
  });

  it("adds the @types package of a dependency without its own types", () => {
    const ranges = { "@types/culori": "^4.0.1", "@types/node": "catalog:" };
    expect(detectTypePackages(["culori", "shiki"], ranges)).toEqual(["@types/culori@^4.0.1"]);
    expect(detectTypePackages(["shiki"], ranges)).toEqual([]);
  });

  it("reads package names back from pinned dependencies", () => {
    expect(packageName("@tanstack/react-table@^8.21.3")).toBe("@tanstack/react-table");
    expect(packageName("cn@^0.4.0")).toBe("cn");
    expect(packageName("@internationalized/date")).toBe("@internationalized/date");
  });

  it("ships the data grid with the TanStack Table range it was tested against", () => {
    const range = JSON.parse(readFileSync(join(__dirname, "..", "package.json"), "utf8"))
      .dependencies["@tanstack/react-table"];
    expect(processComponent("data-grid")?.dependencies).toContain(`@tanstack/react-table@${range}`);
  });
});
