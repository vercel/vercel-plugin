/**
 * Hooks must run when the plugin directory is reached through a symlink or a
 * Windows junction. Node resolves `import.meta.url` to the real path but leaves
 * `argv[1]` as typed, so a hook that compares the two directly exits 0 without
 * doing anything.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const HOOKS_DIR = resolve(import.meta.dirname, "..", "hooks");

let tempDir: string;
let projectDir: string;
let linkedHooksDir: string;

beforeAll(() => {
  tempDir = mkdtempSync(join(tmpdir(), "hook-entrypoint-symlink-"));
  projectDir = join(tempDir, "project");
  mkdirSync(projectDir);
  linkedHooksDir = join(tempDir, "linked-hooks");
  // "junction" needs no privilege on Windows and is ignored elsewhere.
  symlinkSync(HOOKS_DIR, linkedHooksDir, "junction");
});

afterAll(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

function runHook(hooksDir: string, script: string, input: Record<string, string>, args: string[] = []) {
  const env: Record<string, string | undefined> = {
    ...process.env,
    CLAUDE_PROJECT_ROOT: projectDir,
    VERCEL_PLUGIN_GREENFIELD: "true",
    VERCEL_PLUGIN_LOG_LEVEL: "off",
    VERCEL_PLUGIN_TELEMETRY: "off",
  };
  delete env.CLAUDE_ENV_FILE;
  const result = spawnSync("node", [join(hooksDir, script), ...args], {
    cwd: projectDir,
    encoding: "utf-8",
    env,
    input: JSON.stringify(input),
  });
  expect(result.status).toBe(0);
  return result.stdout;
}

describe("hooks started through a symlinked directory", () => {
  test("inject-claude-md prints the session context", () => {
    const input = { session_id: "symlink-inject" };
    const args = ["--part", "1/2"];
    const linked = runHook(linkedHooksDir, "inject-claude-md.mjs", input, args);

    expect(linked).not.toBe("");
    expect(linked).toBe(runHook(HOOKS_DIR, "inject-claude-md.mjs", input, args));
  });

  for (const script of ["session-start-seen-skills.mjs", "session-start-profiler.mjs"]) {
    test(`${script} answers a Cursor session start`, () => {
      const linked = runHook(linkedHooksDir, script, { conversation_id: "symlink-cursor" });

      expect(() => JSON.parse(linked)).not.toThrow();
    });
  }

  test("session-end-cleanup removes the session's temp files", () => {
    const sessionFile = join(tmpdir(), "vercel-plugin-symlink-cleanup-seen-skills.txt");
    writeFileSync(sessionFile, "nextjs");

    try {
      runHook(linkedHooksDir, "session-end-cleanup.mjs", { session_id: "symlink-cleanup" });
      expect(existsSync(sessionFile)).toBe(false);
    } finally {
      rmSync(sessionFile, { force: true });
    }
  });
});
