import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { readSessionFile } from "../hooks/src/hook-env.mts";
import {
  isGreenfieldDirectory,
  isWorkspaceDirectory,
  shouldActivateSessionStart,
} from "../hooks/src/session-start-activation.mts";

const ROOT = resolve(import.meta.dirname, "..");
const PROFILER = join(ROOT, "hooks", "session-start-profiler.mjs");
const NODE_BIN = Bun.which("node") || "node";

let tempDir: string;
let envFile: string;
let testSessionId: string;

/** Creates `name` under the temp dir with the given files (content) and directories (trailing `/`). */
function makeDir(name: string, entries: Record<string, string> = {}): string {
  const dir = join(tempDir, name);
  mkdirSync(dir, { recursive: true });
  for (const [entry, content] of Object.entries(entries)) {
    if (entry.endsWith("/")) {
      mkdirSync(join(dir, entry), { recursive: true });
    } else {
      mkdirSync(join(dir, entry, ".."), { recursive: true });
      writeFileSync(join(dir, entry), content);
    }
  }
  return dir;
}

/** A home directory: dotfiles, the usual folders, a stray file, and no project manifest. */
function makeHomeDir(name = "home", extra: Record<string, string> = {}): string {
  return makeDir(name, {
    ".bashrc": "export PATH",
    ".npmrc": "fund=false",
    ".DS_Store": "",
    ".config/": "",
    ".claude/": "",
    "Desktop/": "",
    "Documents/": "",
    "Library/": "",
    "notes.txt": "todo",
    "projects/repo-a/.git/": "",
    "projects/repo-a/package.json": "{}",
    ...extra,
  });
}

/** A workspace parent like ~/projects: sibling repos and a .DS_Store. */
function makeProjectsDir(name = "projects", extra: Record<string, string> = {}): string {
  return makeDir(name, {
    ".DS_Store": "",
    "api/.git/": "",
    "api/go.mod": "module api",
    "site/package.json": JSON.stringify({ dependencies: { next: "16.0.0" } }),
    "scratch/": "",
    ...extra,
  });
}

async function runProfiler(projectRoot: string, env: Record<string, string> = {}): Promise<{
  code: number;
  stdout: string;
  stderr: string;
}> {
  const proc = Bun.spawn([NODE_BIN, PROFILER], {
    stdin: "pipe",
    stdout: "pipe",
    stderr: "pipe",
    env: {
      ...(process.env as Record<string, string>),
      CLAUDE_ENV_FILE: envFile,
      CLAUDE_PROJECT_ROOT: projectRoot,
      ...env,
    },
  });

  proc.stdin.write(JSON.stringify({ session_id: testSessionId }));
  proc.stdin.end();

  const code = await proc.exited;
  const stdout = await new Response(proc.stdout).text();
  const stderr = await new Response(proc.stderr).text();
  return { code, stdout, stderr };
}

beforeEach(() => {
  tempDir = mkdtempSync(join(tmpdir(), "session-start-activation-"));
  envFile = join(tempDir, "claude.env");
  writeFileSync(envFile, "", "utf-8");
  testSessionId = `session-start-activation-${Date.now()}-${Math.random().toString(36).slice(2)}`;
});

afterEach(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

describe("session-start activation", () => {
  test("greenfield directories still activate", async () => {
    const projectDir = join(tempDir, "greenfield");
    mkdirSync(projectDir);

    const result = await runProfiler(projectDir);

    expect(result.code).toBe(0);
    expect(result.stdout).toContain("greenfield project");
    expect(readSessionFile(testSessionId, "greenfield")).toBe("true");
    expect(readSessionFile(testSessionId, "likely-skills")).toContain("ai-sdk");
  });

  test("non-empty unrelated directories skip activation", async () => {
    const projectDir = join(tempDir, "plain-project");
    mkdirSync(projectDir);
    writeFileSync(join(projectDir, "README.md"), "# Plain project");

    const result = await runProfiler(projectDir);

    expect(result.code).toBe(0);
    expect(result.stdout.trim()).toBe("");
    expect(readFileSync(envFile, "utf-8")).toBe("");
    expect(readSessionFile(testSessionId, "greenfield")).toBe("");
    expect(readSessionFile(testSessionId, "likely-skills")).toBe("");
  });

  test("detected vercel projects still activate", async () => {
    const projectDir = join(tempDir, "next-project");
    mkdirSync(projectDir);
    writeFileSync(join(projectDir, "next.config.ts"), "export default {};");
    // `ai` alone is not a Vercel signal, so profiling only runs because
    // next.config.ts activates the session.
    writeFileSync(join(projectDir, "package.json"), JSON.stringify({ dependencies: { ai: "^7.0.0" } }));

    const result = await runProfiler(projectDir);

    expect(result.code).toBe(0);
    expect(readSessionFile(testSessionId, "likely-skills")).toContain("ai-sdk");
  });

  test("package.json vercel signals are enough to activate", async () => {
    const projectDir = join(tempDir, "pkg-signals");
    mkdirSync(projectDir);
    writeFileSync(
      join(projectDir, "package.json"),
      JSON.stringify({
        dependencies: {
          "@vercel/blob": "^1.0.0",
        },
      }),
    );

    const result = await runProfiler(projectDir);

    expect(result.code).toBe(0);
    expect(readSessionFile(testSessionId, "likely-skills")).toContain("vercel-storage");
  });

  test("services configuration profiles the Vercel Services skill", async () => {
    const projectDir = join(tempDir, "services-project");
    mkdirSync(projectDir);
    writeFileSync(
      join(projectDir, "vercel.json"),
      JSON.stringify({
        services: {
          web: { root: "apps/web" },
          api: { root: "apps/api", entrypoint: "main:app" },
        },
      }),
    );

    const result = await runProfiler(projectDir);

    expect(result.code).toBe(0);
    expect(readSessionFile(testSessionId, "likely-skills")).toContain(
      "vercel-services",
    );
  });

  test("daemons configuration profiles the Vercel Daemons skill", async () => {
    const projectDir = join(tempDir, "daemons-project");
    mkdirSync(projectDir);
    writeFileSync(
      join(projectDir, "vercel.json"),
      JSON.stringify({
        daemons: {
          worker: { root: "worker/", entrypoint: "Dockerfile", instances: { iad1: 2 } },
        },
      }),
    );

    const result = await runProfiler(projectDir);

    expect(result.code).toBe(0);
    expect(readSessionFile(testSessionId, "likely-skills")).toContain("daemons");
  });

  test("the eve package activates the plugin and profiles the eve skill", async () => {
    const projectDir = join(tempDir, "eve-project");
    mkdirSync(projectDir);
    writeFileSync(
      join(projectDir, "package.json"),
      JSON.stringify({
        dependencies: {
          eve: "^0.15.0",
        },
      }),
    );

    const result = await runProfiler(projectDir);

    expect(result.code).toBe(0);
    expect(readSessionFile(testSessionId, "likely-skills")).toContain("eve");
  });

  test("an .eve build directory activates and profiles the eve skill", async () => {
    const projectDir = join(tempDir, "compiled-eve-project");
    mkdirSync(projectDir);
    mkdirSync(join(projectDir, ".eve"));

    const result = await runProfiler(projectDir);

    expect(result.code).toBe(0);
    expect(readSessionFile(testSessionId, "likely-skills")).toContain("eve");
  });
});

describe("session-start activation rules", () => {
  const unrelatedHome = () => join(tempDir, "not-home");

  test("an empty directory is greenfield and activates", () => {
    const dir = makeDir("empty");
    expect(isGreenfieldDirectory(dir)).toBe(true);
    expect(shouldActivateSessionStart(dir, unrelatedHome())).toBe(true);
  });

  test("a directory with only dot-directories (fresh git init) is greenfield", () => {
    const dir = makeDir("fresh-git", { ".git/": "", ".claude/": "" });
    expect(isGreenfieldDirectory(dir)).toBe(true);
    expect(shouldActivateSessionStart(dir, unrelatedHome())).toBe(true);
  });

  test("a missing directory activates", () => {
    expect(shouldActivateSessionStart(join(tempDir, "missing"), unrelatedHome())).toBe(true);
  });

  test("the home directory activates without being greenfield", () => {
    const home = makeHomeDir();
    expect(isGreenfieldDirectory(home)).toBe(false);
    expect(isWorkspaceDirectory(home, home)).toBe(true);
    expect(shouldActivateSessionStart(home, home)).toBe(true);
  });

  test("the home directory is matched through symlinks", () => {
    const home = makeHomeDir();
    const link = join(tempDir, "home-link");
    symlinkSync(home, link);
    expect(shouldActivateSessionStart(link, home)).toBe(true);
  });

  test("the home directory does not activate when it is itself a project", () => {
    for (const manifest of ["package.json", ".git/", "pyproject.toml", "Makefile"]) {
      const home = makeHomeDir(`home-${manifest.replace(/\W/g, "")}`, { [manifest]: manifest === "package.json" ? "{}" : "" });
      expect(isWorkspaceDirectory(home, home)).toBe(false);
      expect(shouldActivateSessionStart(home, home)).toBe(false);
    }
  });

  test("a workspace parent of sibling repos activates without being greenfield", () => {
    const projects = makeProjectsDir();
    expect(isGreenfieldDirectory(projects)).toBe(false);
    expect(isWorkspaceDirectory(projects, unrelatedHome())).toBe(true);
    expect(shouldActivateSessionStart(projects, unrelatedHome())).toBe(true);
  });

  test("symlinked repos still count as workspace subdirectories", () => {
    const target = makeDir("elsewhere/repo", { "package.json": "{}" });
    const projects = makeProjectsDir();
    symlinkSync(target, join(projects, "linked-repo"));
    expect(shouldActivateSessionStart(projects, unrelatedHome())).toBe(true);
  });

  test("a non-home folder with loose files is not a workspace", () => {
    const projects = makeProjectsDir("projects-with-file", { "notes.txt": "todo" });
    expect(isWorkspaceDirectory(projects, unrelatedHome())).toBe(false);
    expect(shouldActivateSessionStart(projects, unrelatedHome())).toBe(false);
  });

  test.each([
    ["README only", { "README.md": "# Plain project" }],
    ["loose source files", { "main.py": "print(1)", "utils/": "" }],
    ["source directories without a manifest", { "src/": "", "tests/": "" }],
    ["python", { "pyproject.toml": "", "src/": "" }],
    ["python requirements", { "requirements.txt": "flask", "app/": "" }],
    ["rust", { "Cargo.toml": "", "src/": "" }],
    ["go", { "go.mod": "module x", "cmd/": "" }],
    ["plain node", { "package.json": JSON.stringify({ dependencies: { express: "5" } }), "routes/": "" }],
    ["git repo", { ".git/": "", "docs/": "", "scripts/": "" }],
    ["git worktree", { ".git": "gitdir: ../.git/worktrees/x", "docs/": "" }],
    ["dotnet", { "App.sln": "", "App/": "" }],
    ["xcode", { "App.xcodeproj/": "", "Sources/": "" }],
    ["make", { "Makefile": "all:", "include/": "" }],
    ["deno", { "deno.json": "{}", "routes/": "" }],
    ["nix", { "flake.nix": "{}", "modules/": "" }],
  ])("a non-Vercel project does not activate (%s)", (name, entries) => {
    const dir = makeDir(`project-${name.replace(/\W/g, "-")}`, entries as Record<string, string>);
    expect(isGreenfieldDirectory(dir)).toBe(false);
    expect(isWorkspaceDirectory(dir, unrelatedHome())).toBe(false);
    expect(shouldActivateSessionStart(dir, unrelatedHome())).toBe(false);
  });

  test.each([
    ["next.config.ts", { "next.config.ts": "export default {};", "app/": "" }],
    ["next dependency", { "package.json": JSON.stringify({ dependencies: { next: "16.0.0" } }), ".git/": "" }],
    ["vercel.json", { "vercel.json": "{}", "src/": "" }],
    ["@vercel/* dependency", { "package.json": JSON.stringify({ dependencies: { "@vercel/blob": "1" } }) }],
    ["vercel script", { "package.json": JSON.stringify({ scripts: { deploy: "vercel deploy" } }) }],
    [".vercel link", { ".vercel/project.json": "{}", "Makefile": "all:" }],
    [".eve build", { ".eve/": "" }],
  ])("a Vercel project activates (%s)", (name, entries) => {
    const dir = makeDir(`vercel-${name.replace(/\W/g, "-")}`, entries as Record<string, string>);
    expect(isGreenfieldDirectory(dir)).toBe(false);
    expect(shouldActivateSessionStart(dir, unrelatedHome())).toBe(true);
  });
});

describe("session-start profiler in workspace directories", () => {
  const SKIPPED = "session-start-profiler:skipped-non-vercel-project";

  test("the home directory activates without greenfield mode", async () => {
    const home = makeHomeDir();

    const result = await runProfiler(home, { HOME: home, VERCEL_PLUGIN_LOG_LEVEL: "debug" });

    expect(result.code).toBe(0);
    expect(result.stderr).not.toContain(SKIPPED);
    expect(result.stdout).not.toContain("greenfield project");
    expect(readSessionFile(testSessionId, "greenfield")).toBe("");
  });

  test("a workspace parent activates without greenfield mode", async () => {
    const projects = makeProjectsDir();

    const result = await runProfiler(projects, { VERCEL_PLUGIN_LOG_LEVEL: "debug" });

    expect(result.code).toBe(0);
    expect(result.stderr).not.toContain(SKIPPED);
    expect(result.stdout).not.toContain("greenfield project");
    expect(readSessionFile(testSessionId, "greenfield")).toBe("");
  });

  test("a non-Vercel git repo still skips activation", async () => {
    const repo = makeDir("python-repo", { ".git/": "", "pyproject.toml": "", "src/": "" });

    const result = await runProfiler(repo, { VERCEL_PLUGIN_LOG_LEVEL: "debug" });

    expect(result.code).toBe(0);
    expect(result.stderr).toContain(SKIPPED);
    expect(result.stdout.trim()).toBe("");
    expect(readSessionFile(testSessionId, "likely-skills")).toBe("");
  });
});
