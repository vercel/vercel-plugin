import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const SKILL = readFileSync(join(ROOT, "skills", "v0-dev", "SKILL.md"), "utf8");

describe("v0-dev skill content contract", () => {
  test("documents separate v2 current-chat and v1 version-specific downloads", () => {
    expect(SKILL).toContain("v0.chats.downloadFiles({ chatId })");
    expect(SKILL).toContain("/v2/chats/{chatId}/files/download");
    expect(SKILL).toContain("/v1/chats/{chatId}/versions/{versionId}/download");
    expect(SKILL).toContain("API v2 cannot operate on older API v1 chats");
    expect(SKILL).toContain("filesStatus");
  });

  test("keeps OAuth MCP access separate from API-key downloads", () => {
    expect(SKILL).toContain("https://v0.app/api/mcp");
    expect(SKILL).toContain("OAuth");
    expect(SKILL).toContain("Do not put `V0_API_KEY`");
    expect(SKILL).toContain("does not expose binary downloads");
    expect(SKILL).toContain("chats.getFiles");
  });

  test("does not reintroduce the retired v0 SDK or MCP endpoint guidance", () => {
    expect(SKILL).not.toMatch(/(?:npm|pnpm|yarn|bun)\s+(?:install|add)\s+v0-sdk\b/);
    expect(SKILL).not.toContain("downloadVersion");
    expect(SKILL).not.toContain("latestVersion");
    expect(SKILL).not.toContain("mcp.v0.dev");
  });
});
