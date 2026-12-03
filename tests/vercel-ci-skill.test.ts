import { beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { loadSkills, matchSkills } from "../hooks/pretooluse-skill-inject.mjs";
import {
  compileSkillPatterns,
  matchBashWithReason,
  matchPathWithReason,
  type CompiledSkillEntry,
} from "../hooks/src/patterns.mts";
import {
  compilePromptSignals,
  matchPromptWithReason,
  normalizePromptText,
  type CompiledPromptSignals,
} from "../hooks/src/prompt-patterns.mts";
import { explain } from "../src/cli/explain.ts";
import { loadValidatedSkillMap } from "../src/shared/skill-map-loader.ts";

const ROOT = resolve(import.meta.dirname, "..");
const SKILL_DIR = resolve(ROOT, "skills/vercel-ci");

let signals: CompiledPromptSignals;
let skill: CompiledSkillEntry;
let body: string;

beforeAll(() => {
  const { skills } = loadValidatedSkillMap(resolve(ROOT, "skills"));
  const vercelCi = skills["vercel-ci"];

  expect(vercelCi).toBeDefined();
  expect(vercelCi.priority).toBe(6);
  expect(vercelCi.promptSignals).toBeDefined();

  signals = compilePromptSignals(vercelCi.promptSignals!);
  skill = compileSkillPatterns({ "vercel-ci": vercelCi })[0];
  body = readFileSync(resolve(SKILL_DIR, "SKILL.md"), "utf8");
});

function matches(prompt: string): boolean {
  return matchPromptWithReason(normalizePromptText(prompt), signals).matched;
}

describe("vercel-ci prompt activation", () => {
  test.each([
    "Set up Vercel CI for this repository.",
    "Why did my Vercel CI run fail?",
    "Why is my CI check failing on Vercel?",
    "Why is CI failing on Vercel?",
    "Where do I see my CI check on Vercel?",
    "Move our lint and test jobs from GitHub Actions to Vercel.",
    "Migrate this repo's GitHub Actions checks to Vercel.",
    "Can we run our tests on Vercel instead of GitHub Actions?",
    "replace github actions with vercel",
    "Add the ci tag to the test task in turbo.json.",
    "Give the e2e task more memory with ci:cpus.",
    "Run CI on Vercel for my Turborepo.",
    "Show me the failed task logs with vc ci.",
  ])("matches Vercel CI intent: %s", (prompt) => {
    expect(matches(prompt)).toBe(true);
  });

  test.each([
    "Deploy to Vercel from GitHub Actions.",
    "Set up Vercel CI/CD with GitHub Actions and --prebuilt.",
    "Decide which specific config to deploy on Vercel.",
    "Why did my specific check fail on Vercel?",
    "Why is my CircleCI check failing on Vercel?",
    "Why is my deployment check failing on Vercel?",
    "Configure CircleCI to run my tests.",
    "Add a turbo.json pipeline for my monorepo.",
  ])("does not match unrelated intent: %s", (prompt) => {
    expect(matches(prompt)).toBe(false);
  });
});

describe("vercel-ci artifact activation", () => {
  test.each(["turbo.json", "apps/web/turbo.json", "vercel.json"])("matches path: %s", (path) => {
    expect(matchPathWithReason(path, skill.compiledPaths)).not.toBeNull();
  });

  test.each([
    "vercel ci enable",
    "vercel ci enable --remote origin --scope my-team",
    "vc ci logs --failed",
    "npx vercel ci inspect --wait",
    "npx skills use vercel/ci@setup",
  ])("matches bash: %s", (command) => {
    expect(matchBashWithReason(command, skill.compiledBash)).not.toBeNull();
  });

  test.each(["vercel deploy --prod", "vercel cicd", "npm run ci"])("does not match bash: %s", (command) => {
    expect(matchBashWithReason(command, skill.compiledBash)).toBeNull();
  });
});

describe("vercel-ci turbo.json ci-tag gating", () => {
  const plainTurbo = JSON.stringify({
    globalEnv: ["CI"],
    tasks: {
      build: { dependsOn: ["^build"], outputs: ["dist/**"] },
      ci: { dependsOn: ["lint", "test"] },
      test: { env: ["CI"], tags: ["unit", "slow"] },
    },
  }, null, 2);

  const commentedOutCiTurbo = `{
  "$schema": "https://turborepo.dev/schema.json",
  "tasks": {
    "test": {
      // "tags": ["ci"]
      /* "tags": ["ci:cpus:16"] */
      "dependsOn": ["build"]
    }
  }
}`;

  const taggedTurbo = JSON.stringify({
    tasks: {
      build: { dependsOn: ["^build"] },
      test: { tags: ["ci"] },
    },
  }, null, 2);

  function matched(toolName: string, toolInput: Record<string, unknown>): string[] {
    const { compiledSkills } = loadSkills(ROOT)!;
    return [...matchSkills(toolName, toolInput, compiledSkills)!.matched];
  }

  test("ignores turbo.json without a ci tag", () => {
    expect(matched("Write", { file_path: "turbo.json", content: plainTurbo })).not.toContain("vercel-ci");
    expect(matched("Write", { file_path: "apps/web/turbo.json", content: plainTurbo })).not.toContain("vercel-ci");
    expect(matched("Write", { file_path: "turbo.json", content: commentedOutCiTurbo })).not.toContain("vercel-ci");
    expect(matched("Read", { file_path: "/nonexistent/turbo.json" })).not.toContain("vercel-ci");
  });

  test("gates Windows-style turbo.json paths the same way", () => {
    expect(matched("Write", { file_path: "C:\\repo\\turbo.json", content: plainTurbo })).not.toContain("vercel-ci");
    expect(matched("Write", { file_path: "C:\\repo\\apps\\web\\turbo.json", content: taggedTurbo })).toContain("vercel-ci");
  });

  test.each([
    ["ci", '{"tasks":{"test":{"tags":["ci"]}}}'],
    ["!ci", '{"extends":["//"],"tasks":{"dev":{"tags":["!ci"]}}}'],
    ["ci:cpus", '{"extends":["//"],"tasks":{"test":{"tags":["$TURBO_EXTENDS$","ci:cpus:16"]}}}'],
    ["ci:os", '{"extends":["//"],"tags":["ci:os:ubuntu"]}'],
    ["ci:oidc", '{"tasks":{"e2e":{"tags":["ci","ci:oidc:deployments"]}}}'],
  ])("matches turbo.json with %s tag", (_label, content) => {
    expect(matched("Write", { file_path: "turbo.json", content })).toContain("vercel-ci");
  });

  test("reads turbo.json on disk for Read and Edit, but uses content for Write", () => {
    const dir = mkdtempSync(join(tmpdir(), "vercel-plugin-turbo-"));
    try {
      mkdirSync(join(dir, "apps", "web"), { recursive: true });
      const plain = join(dir, "turbo.json");
      const tagged = join(dir, "apps", "web", "turbo.json");
      writeFileSync(plain, plainTurbo);
      writeFileSync(tagged, taggedTurbo);

      expect(matched("Read", { file_path: plain })).not.toContain("vercel-ci");
      expect(matched("Edit", { file_path: plain, old_string: '"^build"', new_string: '"^compile"' })).not.toContain("vercel-ci");
      expect(matched("Edit", { file_path: plain, old_string: '"tags": ["unit", "slow"]', new_string: '"tags": ["ci"]' })).toContain("vercel-ci");

      expect(matched("Read", { file_path: tagged })).toContain("vercel-ci");
      expect(matched("Edit", { file_path: tagged, old_string: '"^build"', new_string: '"^compile"' })).toContain("vercel-ci");
      expect(matched("Write", { file_path: tagged, content: plainTurbo })).not.toContain("vercel-ci");

      expect(explain(plain, ROOT).matches.map((m) => m.skill)).not.toContain("vercel-ci");
      expect(explain(tagged, ROOT).matches.map((m) => m.skill)).toContain("vercel-ci");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("vercel-ci content", () => {
  test("every linked reference exists", () => {
    const links = [...body.matchAll(/\]\((references\/[^)#]+)/g)].map((m) => m[1]);
    expect(links).toContain("references/test-recipes.md");
    expect(links).toContain("references/github-actions-migration.md");
    for (const link of links) {
      expect(existsSync(resolve(SKILL_DIR, link))).toBe(true);
    }
  });

  test("states the version minimums", () => {
    expect(body).toContain("Turborepo 2.11.7 or later");
    expect(body).toContain("Vercel CLI 64.3.1 or later");
  });

  test("enables Vercel CI before the setup branch is pushed", () => {
    expect(body).toContain("enable Vercel CI before you push the setup branch");
    expect(body.indexOf("vercel ci enable")).toBeLessThan(body.indexOf("Push the branch"));
  });

  test("never opts in persistent tasks", () => {
    expect(body).toContain("Never tag a persistent task");
  });

  test("keeps the root ci tag when a package overrides tags", () => {
    expect(body).toContain("$TURBO_EXTENDS$");
  });

  test("vercel.json ci examples include the required installEnv", () => {
    const examples = [...body.matchAll(/```json filename="vercel.json"\n([\s\S]*?)```/g)].map((m) =>
      JSON.parse(m[1]),
    );
    expect(examples.length).toBeGreaterThan(0);
    for (const example of examples) {
      if (example.ci?.bootstrapping) {
        expect(example.ci.bootstrapping.installEnv).toBeDefined();
      }
    }
  });
});
