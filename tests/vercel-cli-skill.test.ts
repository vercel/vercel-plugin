import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");

describe("Vercel CLI output stream guidance", () => {
  test.each(["skills/vercel-cli/SKILL.md", "skills/vercel-cli/upstream/SKILL.md"])(
    "%s points help readers to stdout",
    (path) => {
      const skill = readFileSync(resolve(ROOT, path), "utf8");

      expect(skill).toContain("Parse only stdout for URLs and JSON");
      expect(skill).toContain("`--help` prints usage to stdout and exits 0");
      expect(skill).not.toContain("`--help` print to stderr");
    },
  );
});
