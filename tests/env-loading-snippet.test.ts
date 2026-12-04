import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// `source <(grep -v '^#' .env.local | sed 's/^/export /')` turns blank lines
// into a bare `export`, which prints every exported variable in zsh/bash 4+,
// and loads nothing on macOS bash 3.2. Docs must use `set -a; . ./.env.local`.

const ROOT = resolve(import.meta.dirname, "..");
const FILES = [
  "skills/vercel-storage/SKILL.md",
  "skills/env-vars/SKILL.md",
  "commands/env.md",
];

describe("env.local loading snippet", () => {
  for (const file of FILES) {
    test(`${file} loads .env.local without a bare export`, () => {
      const text = readFileSync(resolve(ROOT, file), "utf8");
      expect(text).not.toContain("sed 's/^/export /'");
      expect(text).toContain("set -a; . ./.env.local; set +a;");
    });
  }
});
