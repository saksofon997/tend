import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const webRoot = join(import.meta.dir, "../../..");

const FORM_FILES = [
  "components/forms/auth-form.tsx",
  "components/forms/item-form.tsx",
  "components/forms/forgot-password-form.tsx",
  "components/forms/reset-password-form.tsx",
];

describe("client forms", () => {
  it("posts instead of putting field values in the URL before hydration", () => {
    for (const relativePath of FORM_FILES) {
      const source = readFileSync(join(webRoot, relativePath), "utf8");
      expect(source).toContain('method="post"');
      expect(source).not.toMatch(/<form onSubmit=/);
    }
  });
});
