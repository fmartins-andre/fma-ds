import { describe, expect, it } from "vitest";
import { hasWebFile, WEB_DIR } from "./web-dir";

const item = {
  name: "demo",
  type: "registry:style",
  title: "Demo",
  description: "A CSS-only item.",
};

describe.skipIf(!hasWebFile("llms-txt.ts"))("llms.txt", () => {
  it("lists a style item in both files", async () => {
    const { llmsTxt, llmsFullTxt } = await import(`${WEB_DIR}/llms-txt.ts`);
    expect(llmsTxt("https://x.test", [item])).toContain("https://x.test/r/demo.json");
    expect(llmsFullTxt("https://x.test", [item])).toContain("### Demo");
  });
});
