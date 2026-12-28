---
name: admin-agent
description: "Guided workflow for scaffolding and tuning a private internal admin agent alongside an existing Vercel project using eve, Vercel Connect, and the Vercel CLI. Use when a user wants an internal ops, product, support, or developer agent wired to their project's existing databases, analytics, payments, logs, and third-party services—with auto-discovery, polished human-in-the-loop (HITL) connection approvals, read-only defaults, and protected routes. Do not use for platform Vercel Agent features (PR Code Review, Security Review, or Investigations)."
summary: "Build a private internal eve admin agent alongside an existing Vercel project with CLI auto-discovery, HITL Vercel Connect approvals, read-only defaults, and protected routes."
metadata:
  priority: 7
  docs:
    - "https://eve.dev/docs"
    - "https://vercel.com/docs/connect"
    - "https://vercel.com/docs/deployment-protection"
    - "https://vercel.com/docs/cli/connect"
  sitemap: "https://vercel.com/sitemap.xml"
  pathPatterns:
    - "**/admin-agent/**"
    - "agent/tools/readonly-db.*"
  bashPatterns: []
  importPatterns: []
  promptSignals:
    phrases:
      - "admin agent"
      - "internal agent"
      - "ops agent"
      - "project admin agent"
      - "deploy an admin agent"
      - "build an admin agent"
      - "add an admin agent"
      - "scaffold an admin agent"
      - "private admin agent"
      - "internal ops agent"
      - "internal tooling agent"
      - "admin eve agent"
    allOf:
      - [admin, agent]
      - [internal, agent]
      - [ops, agent]
      - [internal, tooling, agent]
      - [project, ops, agent]
    anyOf:
      - "vercel connect"
      - "eve"
      - "read-only"
      - "dashboard"
      - "daily report"
      - "protected route"
      - "marketplace"
      - "mcp"
      - "cli"
    noneOf:
      - "user agent"
      - "user-agent"
      - "vercel agent"
      - "code review"
      - "security review"
    minScore: 6
retrieval:
  aliases:
    - admin agent
    - internal agent
    - project admin agent
    - internal ops agent
    - internal tooling agent
    - companion admin agent
  intents:
    - deploy a private admin agent alongside an existing Vercel project
    - auto-discover a project's databases, env vars, and analytics tags to wire into an agent
    - guide human-in-the-loop Vercel Connect setup for an internal agent
    - scaffold an eve internal agent with read-only defaults and protected routes
    - add scheduled daily reports or on-demand dashboards to a project's internal agent
  entities:
    - admin agent
    - eve
    - Vercel Connect
    - Deployment Protection
    - Vercel CLI
    - AI Gateway
    - read-only SQL
  examples:
    - add a private admin agent to my Vercel project so ops can query orders and Stripe
    - turn my project's connected services into an internal agent with daily Slack reports
    - scaffold an eve admin agent on a protected route using the Vercel CLI
    - inspect what my Vercel app connects to and wire up an internal ops agent
chainTo:
  -
    pattern: "from\\s+['\"]@vercel/connect/eve['\"]"
    targetSkill: vercel-connect
    message: "Vercel Connect + eve helper detected — loading vercel-connect guidance for connector lifecycle, scopes, and channel credentials."
  -
    pattern: "\\bdefineAgent\\b|from\\s+['\"]eve['\"]"
    targetSkill: eve
    message: "eve runtime detected — loading eve framework guidance for durable sessions, tools, skills, schedules, and channels."
---

# Admin Agent

Guide a user from an existing Vercel project to a private, co-located **internal admin agent** powered by **eve**, **Vercel Connect**, **Deployment Protection**, and **Vercel AI Gateway**—with minimal manual plumbing and explicit human-in-the-loop (HITL) approval before any external service is connected or any code is written.

## When to Use This Skill

Use this workflow when a team wants an internal agent that owns and operates *their* product alongside their existing Vercel project—answering live ops/product questions, sending scheduled reports, building ad-hoc internal views, or triaging customer issues across the services their app already talks to.

**Boundaries:**
- Do **not** confuse this with platform **Vercel Agent** (PR Code Review, Security Review, Investigations — use ⤳ skill:vercel-agent for those).
- Default to **eve** as the agent runtime (load ⤳ skill:eve and read `node_modules/eve/docs/README.md` once installed).
- Use **Vercel Connect** (`@vercel/connect/eve` and `vercel connect`) for third-party APIs, OAuth, MCP servers, and Slack/GitHub/Linear channels instead of asking users to paste long-lived tokens into env vars (load ⤳ skill:vercel-connect).

---

## End-to-End Workflow

Execute these five phases in order. Keep the surface area small: do discovery silently first, present **one clear HITL approval plan**, wire only approved connectors, scaffold into a reviewable branch/PR, and verify on a protected Preview deployment.

### Phase 1: Auto-Discover Project Context (Read-Only)

Run read-only discovery across both **Vercel project metadata** (via the Vercel CLI) and the **local codebase** before asking the user to list their stack. See `references/discovery-signals.md` and `references/cli-onboarding-checklist.md` for full signal tables and CLI fallbacks.

1. **Verify CLI auth and project link:**
   ```bash
   vercel whoami --format json
   ```
   - If `.vercel/project.json` is missing, inspect candidates with `vercel project ls --format json` (or `vercel teams ls --format json`) and ask the user which project to link before running `vercel link`.
   - Never assume a team or link a project without confirmation when multiple candidates exist.

2. **Inspect existing Vercel connections and metadata (never print secret values):**
   ```bash
   vercel project inspect
   vercel connect list --format=json
   vercel connect list --all-projects --format=json
   vercel integration installations --format json
   vercel env ls
   ```
   - Use table output (`vercel env ls`) rather than `--format json` during discovery—`vercel env ls --format json` can return plain-text variable values into the agent transcript before user approval. Record **variable names and target environments only**, and never print, log, or commit raw env var values.
   - Note which connectors are already attached to the project vs. available at the team level (`--all-projects`).

3. **Scan the codebase & HTML for unlinked services:**
   - Inspect `package.json`, framework config, layout/HTML entry files, and API/webhook routes for services that do not appear in Vercel Connect or env vars—for example client-side analytics tags (`gtag`, PostHog, Mixpanel, Segment), error tracking (`Sentry.init`), auth/commerce SDKs, or webhook handlers (`/api/webhooks/*`).
   - Identify the project's framework and runtime (Next.js App Router/Pages, SvelteKit, Nuxt, Remix, Astro, Node backend, or static/non-JS) to pick the right co-location strategy in Phase 4.

---

### Phase 2: Present the HITL Approval Plan (Mandatory Gate)

**Stop and present a single, scannable approval summary** before creating any Vercel Connect connector, changing project links, or writing code. Every item must make clear *what* the admin agent will access, *why* it was detected, and *what scope* is requested.

Use this structure (see `references/guardrails-and-approvals.md` for the full checklist):

1. **Inherited from project (read-only by default):**
   - List Marketplace databases, Vercel runtime/build logs, and detected project services with their exact guardrail (e.g., read-only SQL transaction with 5s timeout and 200-row cap; read-only API calls).
2. **New connections requested via Vercel Connect:**
   - List each service discovered in code or requested by the user that is not yet connected (e.g., GA4, PostHog, Sentry, Slack, Linear), naming the exact read-only or channel-post scopes needed and what is explicitly excluded.
3. **Access & safety defaults:**
   - **Route & auth:** Co-located on a protected route (default `/admin-agent`) behind **Vercel Authentication / Deployment Protection** (or existing team-only auth), never publicly reachable.
   - **Write actions:** Paused for explicit human approval per action (or delivered as draft PRs only).
   - **Model & budget:** Routed through **Vercel AI Gateway** with bounded step limits (`maxSteps`) and tool-call audit logging.
4. **Target delivery:**
   - Ask the user to confirm: (a) which detected services to include or skip, (b) whether to co-locate inside this repo on a feature branch/PR or create a companion eve project, and (c) optional surfaces (web console only, Slack channel, and/or daily scheduled report).

Wait for explicit user approval before moving to Phase 3.

---

### Phase 3: Wire Approved Connections via Vercel Connect CLI

For each approved service that needs a connector, use the real `vercel connect` lifecycle—creating and attaching are separate steps:

```bash
# 1. Discover exact service slug if unsure (CLI 64.1.0+)
vercel connect discover <query>

# 2. Inspect supported methods (oauth, mcp, api-key) and flags before creating
vercel connect create <service> --help

# 3. Create the connector (opens or prints OAuth URL when browser consent is needed)
vercel connect create <service> --name <project>-admin

# 4. Attach to the linked project (include development when testing locally via vercel env pull)
vercel connect attach <connector-uid> -e production -e preview -e development
```

- When `vercel connect create` or authorization prints a browser URL, **show the URL to the user and wait** for them to complete provider consent. Never invent flags or bypass consent.
- For team-level connectors found in Phase 1 (`--all-projects`), skip `create` and run `vercel connect attach <connector-uid> -e production -e preview -e development` (omit `-e production` or use separate connectors when isolating non-production from production).
- If the user lacks permission to create connectors on a Pro/Enterprise team, offer `vercel connect requests create --name <name> --data @manifest.json` (CLI 68.3.0+) so a team admin can approve it.
- Keep production and preview provider credentials isolated when the external service has separate staging/prod workspaces.

---

### Phase 4: Scaffold the Eve Admin Agent

Choose the placement that fits the existing project:
- **Co-located in the project repo (default for Next.js / TypeScript web apps):** Mount the protected UI and API route beside the app (for example `app/admin-agent/page.tsx` and `app/api/admin-agent/`), with agent files in `agent/` (`agent/agent.ts`, `agent/instructions.md`, `agent/connections/`, `agent/tools/`, `agent/skills/`). This lets the agent share types, Drizzle/Prisma schemas, and project env vars directly.
- **Companion eve project (for static sites, non-JS backends, or strict dependency isolation):** Scaffold with `npx eve@latest init <project>-admin` in a sibling directory or workspace package and attach the same Vercel Connect connectors and read-only DB credentials.

Implementation rules:
1. **Read installed eve docs first:** Once `eve` is installed, read `node_modules/eve/docs/README.md` before writing agent/channel/schedule APIs—never guess eve exports from memory.
2. **Wire Connect MCPs and channels via `@vercel/connect/eve`:**
   - Use `connect("<connector-uid>")` inside `agent/connections/*.ts` for MCP servers and third-party APIs.
   - If the user opted into Slack, use `connectSlackCredentials("<slack-connector-uid>")` in `agent/channels/slack.ts` so no `SLACK_BOT_TOKEN` or `SLACK_SIGNING_SECRET` env vars are needed.
3. **Enforce read-only database access by default:**
   - Prefer a dedicated read-only DB user or read replica if the provider offers one.
   - Wrap every SQL tool in a read-only transaction with statement allowlisting (`SELECT` / `WITH` only), a strict query timeout (e.g., 5s), and a row cap (e.g., 200 rows). See `references/guardrails-and-approvals.md`.
4. **Lock down the admin route:**
   - Never expose `/admin-agent` or `/api/admin-agent` without authentication. Enforce Vercel Authentication / Deployment Protection or verify team membership server-side on every request.
   - Never commit secrets, raw tokens, or production data dumps.
5. **Seed practical starter skills & optional schedules:**
   - Add 1–2 small domain skills in `agent/skills/` tailored to what Phase 1 actually discovered (e.g., checkout/order debugging for commerce, trial-usage insights for SaaS, webhook/error triage for APIs).
   - If the user requested a daily digest (e.g., morning Slack summary), configure an eve schedule rather than an ad-hoc external cron.

---

### Phase 5: Preview, Local Iterate & Ship Loop

Deliver the scaffold so the user can test safely on Preview and continue iterating locally or in chat:

1. **Local verification with pulled project context:**
   ```bash
   vercel env pull
   ```
   Run the project's typecheck and dev server to verify the admin agent loads cleanly with the project's development OIDC token (`VERCEL_OIDC_TOKEN`). Remind the user that dev OIDC tokens expire and can be refreshed with `vercel env pull`.
2. **Open a draft PR and deploy a Preview:**
   - Keep all generated files on a dedicated feature branch (e.g., `feat/admin-agent`) and open a **draft PR** summarizing discovered systems, attached connectors, and guardrails.
   - Do not merge to `main` or deploy directly to production without explicit user approval.
3. **Verify the protected Preview URL:**
   - Because `/admin-agent` is protected, test it with `vercel curl` instead of raw `curl` (load ⤳ skill:access-protected-vercel-deployment when verifying protected Preview or Production routes).
   - Share the Preview URL and local checkout command so the user can tune prompts, skills, and tools before merging to production.

---

## References

- `references/discovery-signals.md` — 3-layer discovery catalog (Marketplace/Connect, env var patterns, codebase/HTML tags)
- `references/guardrails-and-approvals.md` — HITL approval template, read-only SQL invariants, route auth, and write-gate patterns
- `references/cli-onboarding-checklist.md` — Vercel CLI command sequence, error handling, and Preview verification runbook
- 📖 eve docs: https://eve.dev/docs
- 📖 Vercel Connect: https://vercel.com/docs/connect
- 📖 Deployment Protection: https://vercel.com/docs/deployment-protection
