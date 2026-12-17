import { beforeAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  compileSkillPatterns,
  matchBashWithReason,
  type CompiledSkillEntry,
} from "../hooks/src/patterns.mts";
import {
  compilePromptSignals,
  matchPromptWithReason,
  normalizePromptText,
  type CompiledPromptSignals,
} from "../hooks/src/prompt-patterns.mts";
import { loadValidatedSkillMap } from "../src/shared/skill-map-loader.ts";

const ROOT = resolve(import.meta.dirname, "..");
const SKILL_DIR = resolve(ROOT, "skills/vercel-postgres");

let signals: CompiledPromptSignals;
let skill: CompiledSkillEntry;
let body: string;

beforeAll(() => {
  const { skills } = loadValidatedSkillMap(resolve(ROOT, "skills"));
  const vercelPostgres = skills["vercel-postgres"];

  expect(vercelPostgres).toBeDefined();
  expect(vercelPostgres.priority).toBe(6);
  expect(vercelPostgres.promptSignals).toBeDefined();

  signals = compilePromptSignals(vercelPostgres.promptSignals!);
  skill = compileSkillPatterns({ "vercel-postgres": vercelPostgres })[0];
  body = readFileSync(resolve(SKILL_DIR, "SKILL.md"), "utf8");
});

function matches(prompt: string): boolean {
  return matchPromptWithReason(normalizePromptText(prompt), signals).matched;
}

describe("vercel-postgres prompt activation", () => {
  test.each([
    // The prompts the dashboard empty states copy for agents.
    "Set up Vercel Postgres in this project (Vercel project: acme/web). Install the skill with `npx skills add vercel/vercel-plugin --skill vercel-postgres` and follow it.",
    "Set up Vercel Postgres in one of my projects (Vercel team: acme). Install the skill with `npx skills add vercel/vercel-plugin --skill vercel-postgres` and follow it.",
    "Connect to my database with vercel psql.",
    "Run my drizzle migrations against Vercel Postgres.",
    "Why can't my function connect to Vercel Postgres?",
    "Use getVercelOidcToken as the postgres password.",
  ])("matches Vercel Postgres intent: %s", (prompt) => {
    expect(matches(prompt)).toBe(true);
  });

  test.each([
    "Migrate off @vercel/postgres.",
    "Replace @vercel/postgres with Neon.",
    "Add a Neon Postgres database to this project.",
    "Set up Supabase for this app.",
    "Install Prisma Postgres from the Vercel Marketplace.",
    "Add a postgres database.",
  ])("leaves other Postgres intent to vercel-storage: %s", (prompt) => {
    expect(matches(prompt)).toBe(false);
  });
});

describe("vercel-postgres bash activation", () => {
  test.each([
    "vercel postgres create",
    "vercel postgres list --json",
    "vc postgres inspect -e production",
    "vercel psql -- -f schema.sql",
    "npx vercel postgres psql --yes -- -c 'select 1'",
    "npx skills add vercel/vercel-plugin --skill vercel-postgres",
  ])("matches bash: %s", (command) => {
    expect(matchBashWithReason(command, skill.compiledBash)).not.toBeNull();
  });

  test.each([
    "psql -h localhost",
    "npm install @vercel/postgres",
    "vercel env pull",
    "npx skills add vercel/vercel-plugin --skill vercel-storage",
  ])("does not match bash: %s", (command) => {
    expect(matchBashWithReason(command, skill.compiledBash)).toBeNull();
  });
});

describe("vercel-postgres content", () => {
  test("separates the product from the sunset @vercel/postgres package", () => {
    expect(body).toContain("It is unrelated to the sunset `@vercel/postgres` package");
    expect(body).not.toMatch(/(npm|pnpm|bun|yarn)\s+(install|i|add)\s+[^\n]*@vercel\/postgres/);
  });

  test("passes the OIDC token as a password callback in runtime code", () => {
    expect(body).toContain("new Pool({ password: getVercelOidcToken })");
    expect(body).toContain("asyncpg.connect(password=get_vercel_oidc_token)");
  });

  test("names every injected connection variable", () => {
    for (const name of ["PGHOST", "PGPORT", "PGUSER", "PGDATABASE", "PGSSLMODE", "PGSSLNEGOTIATION"]) {
      expect(body).toContain(`\`${name}\``);
    }
  });

  test("verifies the server certificate in Prisma 7 URLs", () => {
    // Prisma 7 ignores sslmode=verify-full and accepts invalid certificates by default.
    expect(body).toContain("sslmode=require&sslaccept=strict");
    expect(body).not.toMatch(/datasource:[\s\S]{0,200}sslmode=verify-full/);
  });

  test("tells non-interactive psql runs to pass --yes", () => {
    expect(body).toContain("must pass `--yes`");
  });
});
