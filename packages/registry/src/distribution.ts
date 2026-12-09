// The identity of this distribution of the registry, from distribution.json at
// the repo root (outside packages/, so a repo that brings packages/ in by git
// subtree keeps its own). With fma-ds's file the generated registry is the same
// as before the file existed. Browser-safe: it only imports JSON.

import { z } from "zod";
import file from "../../../distribution.json" with { type: "json" };

const FOLDER = /^[a-z0-9][a-z0-9-]*$/;

export const DistributionSchema = z.object({
  namespace: z
    .string()
    .regex(/^@[a-z0-9][a-z0-9-]*$/, "must look like @name")
    .describe("registry namespace consumers install from: shadcn add <namespace>/button"),
  installDir: z
    .string()
    .regex(FOLDER, "must be a plain folder name")
    .describe("folder items install into: components/<installDir>/, lib/<installDir>/, ..."),
  registryOutDir: z
    .string()
    .refine(
      (dir) => dir.split("/").every((part) => part !== "" && part !== "." && part !== ".."),
      "must be a folder path relative to the repo root (no leading /, ., .. or empty parts)",
    )
    .describe("where `shadcn build` writes the published <item>.json files"),
  themes: z
    .union([
      z.literal("*"),
      z
        .array(z.string().regex(FOLDER))
        .nonempty("must list at least one theme")
        .refine((names) => names.includes("default"), "must include default"),
    ])
    .describe('"*" or the names of the src/themes/*.json to publish (always with default)'),
  textures: z
    .union([z.literal("*"), z.array(z.string().regex(FOLDER)).nonempty()])
    .default("*")
    .describe('"*" or the names of the src/textures/*.svg to publish'),
});

export type Distribution = z.infer<typeof DistributionSchema>;

/** Validates a distribution.json value; one error lists every problem. */
export function parseDistribution(value: unknown): Distribution {
  const result = DistributionSchema.safeParse(value);
  if (result.success) return result.data;
  const problems = result.error.issues.map(
    (issue) => `  - ${issue.path.join(".") || "(root)"} ${issue.message}`,
  );
  throw new Error(["Invalid distribution.json:", ...problems].join("\n"));
}

export const DISTRIBUTION: Distribution = parseDistribution(file);

/** "button" → "@fma-ds/button" (the namespace of this distribution). */
export const namespacedItem = (name: string) => `${DISTRIBUTION.namespace}/${name}`;
