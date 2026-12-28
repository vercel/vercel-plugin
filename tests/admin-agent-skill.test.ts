import { beforeAll, describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadValidatedSkillMap } from "../src/shared/skill-map-loader.ts";
import {
  compilePromptSignals,
  matchPromptWithReason,
  normalizePromptText,
  type CompiledPromptSignals,
} from "../hooks/src/prompt-patterns.mts";

const ROOT = resolve(import.meta.dirname, "..");
const SKILL_DIR = resolve(ROOT, "skills/admin-agent");
const SKILL_PATH = resolve(SKILL_DIR, "SKILL.md");

let skill: string;
let compiledSignals: CompiledPromptSignals;

beforeAll(() => {
  const { skills } = loadValidatedSkillMap(resolve(ROOT, "skills"));
  expect(skills["admin-agent"]).toBeDefined();
  expect(skills["admin-agent"].promptSignals).toBeDefined();
  compiledSignals = compilePromptSignals(skills["admin-agent"].promptSignals!);
  skill = readFileSync(SKILL_PATH, "utf8");
});

describe("admin-agent skill", () => {
  test("ships all referenced supporting files", () => {
    for (const rel of [
      "references/discovery-signals.md",
      "references/guardrails-and-approvals.md",
      "references/cli-onboarding-checklist.md",
    ]) {
      expect(existsSync(resolve(SKILL_DIR, rel))).toBe(true);
      expect(skill).toContain(rel);
    }
  });

  test("enforces HITL approval, read-only DB defaults, and verified Vercel CLI flow", () => {
    expect(skill).toContain("Phase 1: Auto-Discover Project Context");
    expect(skill).toContain("Phase 2: Present the HITL Approval Plan");
    expect(skill).toContain("vercel connect list --format=json");
    expect(skill).toContain("vercel connect attach <connector-uid> -e production -e preview -e development");
    expect(skill).toContain("vercel env ls\n");
    const bashFences = [...skill.matchAll(/```bash\n([\s\S]*?)```/g)].map((m) => m[1]);
    for (const fence of bashFences) {
      expect(fence).not.toContain("vercel env ls --format json");
    }
    expect(skill).toContain("vercel env pull");
    expect(skill).toContain("vercel curl");
    expect(skill).toMatch(/read-only/i);
    expect(skill).toMatch(/Never print.*raw env var values/i);
  });

  test("matches admin-agent prompts without misfiring on user-agent or vercel-agent code review", () => {
    const positivePrompts = [
      "Deploy a private admin agent alongside my Vercel project",
      "Help me build an internal ops agent wired to my project's Postgres and Stripe",
      "Scaffold an admin eve agent using the Vercel CLI",
    ];
    for (const prompt of positivePrompts) {
      const result = matchPromptWithReason(normalizePromptText(prompt), compiledSignals);
      expect(result.matched).toBe(true);
    }

    const negativePrompts = [
      "How do I parse the User-Agent header in middleware?",
      "Configure Vercel Agent code review on my GitHub pull requests",
      "Read Vercel Agent security review vulnerabilities",
    ];
    for (const prompt of negativePrompts) {
      const result = matchPromptWithReason(normalizePromptText(prompt), compiledSignals);
      expect(result.matched).toBe(false);
    }
  });
});
