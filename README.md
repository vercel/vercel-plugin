# vercel-plugin

## Getting Started

### Supported Tools

| Tool                                                          | Status    |
| ------------------------------------------------------------- | --------- |
| [Claude Code](https://docs.anthropic.com/en/docs/claude-code) | Supported |
| [Cursor](https://www.cursor.com)                              | Supported |
| [GitHub Copilot CLI](https://github.com/github/copilot-cli)   | Supported |
| [OpenAI Codex](https://openai.com/index/codex/)               | Supported |
| [Grok Build](https://x.ai/news/grok-build-cli)                | Supported |
| [Kimi Code](https://kimi.com)                                 | Supported |
| [OpenCode](https://opencode.ai) 2                             | Supported |

### Prerequisites

- One of the supported AI coding tools listed above
- Node.js 18+
- [Bun](https://bun.sh)

### Installation

```bash
npx plugins add vercel/vercel-plugin
```

That's it. The plugin installs Vercel context, skills, and a lightweight default hook profile.

For OpenCode 2, install it as a native OpenCode plugin:

```bash
opencode plugin add github:vercel/vercel-plugin
```

OpenCode loads the same skills, agents, commands (`/vercel:deploy`, `/vercel:env`, `/vercel:status`, `/vercel:bootstrap`), session context, and Vercel MCP server. Run `/mcps` in OpenCode to sign in to the MCP server. Node.js and Bun are not needed for OpenCode.

For Codex, you can use these commands instead of `npx plugins add`. They install the plugin from this repository, and the install does not need a ChatGPT sign-in:

```bash
codex plugin marketplace add vercel/vercel-plugin
codex plugin add vercel@vercel
```

If Codex already has the plugin, remove that copy first, so the skills do not load twice. Remove a copy from `npx plugins add` with `codex plugin remove vercel-plugin@plugins-cli`, or a copy from OpenAI's catalog with `codex plugin remove vercel@openai-curated`.

Codex loads the plugin's skills and the Vercel MCP server. Run `codex mcp login vercel` to sign in to the MCP server.

## What It Does

This plugin gives AI agents a **relational knowledge graph** of the Vercel ecosystem plus a bundled skill library covering products, libraries, CLI, APIs, and workflows.

## How Do I Use This?

After installing, the plugin keeps automatic behavior lightweight. Session-start activation now only kicks in for empty directories and detected Vercel, Next.js, or eve projects, and Vercel skills are no longer auto-injected on every tool call or every prompt by default. The default post-tool path is now observer-only. The skills remain available for direct use, and the repo still keeps the injection engine for targeted or future opt-in workflows.

### Install or update Vercel CLI

The plugin recommends the standalone CLI on macOS and Linux (x64 or arm64). It does not install the CLI for you. To install the latest version or switch from a package manager, run the installer with Bash, curl, and tar.

```bash
curl -fsSL https://vercel.com/setup.sh | bash
```

Open a new terminal and run `vercel upgrade --dry-run --json`. When `installationType` is `"installer"`, use `vercel upgrade` for later updates. If another copy runs, check `vercel doctor` and the order of directories on `PATH`. On Windows, use [a package manager](https://vercel.com/docs/cli#installing-vercel-cli).

## Vercel MCP connection

The bundled `.mcp.json` connects to `https://mcp.vercel.com`. Authenticate and grant
access to the intended teams before using account tools. MCP supports both reads
and writes, including inspecting projects and logs, creating deployments, and
updating resources. Inspect the tools and schemas exposed by your connection.
Domain registration requires a quote and explicit approval; digital subscriptions,
credits, and add-on purchases are unavailable through MCP.

## Components

### Ecosystem Graph (`vercel.md`)

A text-form relational graph covering:

- All Vercel products and their relationships
- Decision matrices for choosing the right tool
- Common cross-product workflows
- Migration awareness for sunset products

### Skills (41 skills)

| Skill                   | Covers                                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `access-protected-vercel-deployment` | Authenticated CLI and browser access to protected preview and production deployments using `vc curl`, OIDC, and Trusted Sources |
| `ai-gateway`            | Unified model API, provider routing, failover, cost tracking, 100+ models                                                            |
| `ai-sdk`                | AI SDK 7 — text/object generation, streaming, tool calling, agents, MCP, providers, embeddings                                       |
| `auth`                  | Authentication integrations — Clerk, Better Auth, Descope, Auth0 setup for Next.js with Marketplace provisioning                     |
| `bootstrap`             | Project bootstrapping orchestrator — linking, env provisioning, db setup, first-run commands                                         |
| `botid`                 | Vercel BotID in code — `initBotId()` protect list, `checkBotId()` in handlers, verified bots, Deep Analysis, local testing             |
| `build-agents`          | Default eve-first agent builder — create AI agents, agent apps, tools, channels, schedules, and Slack agents                         |
| `cdn-caching`           | Diagnose cache hit rate, stale content, revalidation behavior, per-request cache reasons, and ISR read/write cost across CDN/ISR/PPR |
| `chat-sdk`              | Multi-platform chat bots — Slack, Telegram, Teams, Discord, Google Chat, GitHub, Linear                                              |
| `client-side-security`  | Content Security Policy on Vercel (Next.js, vercel.json, Project Routes) and Page Integrity script and connection monitoring       |
| `create-a-backend`      | Backend product and framework selection — Functions, Services, containers, Workflow, Queues, and databases                          |
| `custom-metrics`        | Emit numeric application and business measurements from Functions and query them with `vc metrics`                                 |
| `daemons`               | Vercel Daemons — long-running Dockerfile-built workers declared under `daemons` in vercel.json, instances per region, SIGTERM, Queues poll mode |
| `deployments-cicd`      | Deployment and CI/CD — deploy, promote, rollback, --prebuilt, CI workflow files                                                      |
| `domains`              | Public domain search and pricing, CLI and Registrar API operations, project domains, DNS, transfers, and renewals                    |
| `env-vars`              | Environment variable management — .env files, vercel env commands, OIDC tokens                                                       |
| `eve`                   | Filesystem-first framework for durable AI agents, agent applications, channels, sandboxes, schedules, evals, and frontend clients    |
| `flags-sdk`             | Flags SDK code in Next.js and SvelteKit — `flag()` declarations, provider adapters, precompute, Flags Explorer endpoint                |
| `is-agentic`            | Score how ready a website, domain, or public MCP endpoint is for AI agents, and act on the Is Agentic report                        |
| `knowledge-update`      | Knowledge update guidance for the plugin                                                                                             |
| `marketplace`           | Integration discovery and installation (`vercel integration add` / `vercel install`), provider agent skills, auto-provisioned env vars, unified billing |
| `microfrontends`        | Multi-zone and microfrontend architecture, routing, deployment boundaries, and shared dependencies                                   |
| `offload-to-sandbox`    | Offload heavy builds, test suites, and parallel agent work to Vercel Sandboxes with the `vercel sandbox` CLI: base snapshots, sharding, cleanup |
| `queues`                | Vercel Queues — durable topics, `@vercel/queue` publish/consume, consumer groups, retries, delays, idempotency, Queues vs Workflows   |
| `react-best-practices`  | React/Next.js performance optimization — 64 rules across 8 categories                                                                |
| `routing-middleware`    | Request interception before cache, rewrites, redirects, personalization — Edge/Node.js/Bun runtimes                                  |
| `runtime-cache`         | Ephemeral per-region key-value cache, tag-based invalidation, shared across Functions/Middleware/Builds                              |
| `vercel-agent`          | Vercel Agent chat (dashboard, Slack), code review, investigations, approved actions, product installation                            |
| `vercel-ci`             | Vercel CI — Turborepo tasks tagged `ci` on every push, `vercel ci enable`/`inspect`/`logs`, task sizing, images, CI env vars, deployment tests, GitHub Actions migration |
| `vercel-cli`            | All CLI commands — deploy, env, dev, domains, cache management, MCP integration, marketplace                                         |
| `vercel-connect`        | Managed OAuth tokens and third-party connections for apps, MCP servers, and eve agents                                               |
| `vercel-firewall`       | DDoS protection, WAF rules, rate limiting, bot management (Bot Protection, AI Bots, bot name/category rules), and IP controls        |
| `vercel-flags`          | Vercel Flags — plan flags, choose an integration, `vercel flags` CLI, rollouts, A/B tests, `@vercel/flags-core`, safe retirement       |
| `vercel-functions`      | Node.js, Bun, Python, and Rust runtimes on Fluid Compute, streaming, WebSockets, legacy Cron Jobs, configuration                  |
| `vercel-sandbox`        | Ephemeral Firecracker microVMs for running untrusted/AI-generated code safely                                                        |
| `vercel-schedules`      | Vercel Schedules — static `schedules` in vercel.json, private `schedule/v1beta` functions, dynamic `@vercel/schedules`, one-time runs, Cron Jobs migration |
| `vercel-services`       | Multiple frontends and backends in one project, with public rewrites and private service bindings                                    |
| `vercel-storage`        | Blob, Global Config (formerly Edge Config), Neon Postgres, Upstash Redis, migration from sunset packages                             |
| `verification`          | Full-story verification — infers user story, verifies end-to-end browser → API → data → response                                     |
| `workflow`              | Workflow SDK — durable execution, WorkflowAgent, steps, Worlds, pause/resume                                                         |

Next.js framework guidance comes from Next.js itself, following the [official agent setup](https://nextjs.org/docs/app/guides/ai-agents): version-matched docs bundled in `node_modules/next/dist/docs/` (with `AGENTS.md` generated by `next dev` on 16.3+), plus workflow skills installed with `npx skills add vercel/next.js`. The plugin points agents there instead of shipping its own Next.js skills.

### Agents (3 specialists)

| Agent                   | Expertise                                                                       |
| ----------------------- | ------------------------------------------------------------------------------- |
| `deployment-expert`     | CI/CD pipelines, deploy strategies, troubleshooting, environment variables      |
| `performance-optimizer` | Core Web Vitals, rendering strategies, caching, asset optimization              |
| `ai-architect`          | AI application design, model selection, streaming architecture, MCP integration |

### Commands (4 commands)

| Command                    | Purpose                                                 |
| -------------------------- | ------------------------------------------------------- |
| `/vercel-plugin:bootstrap` | Bootstrap project — linking, env provisioning, db setup |
| `/vercel-plugin:deploy`    | Deploy to Vercel (preview or production)                |
| `/vercel-plugin:env`       | Manage environment variables                            |
| `/vercel-plugin:status`    | Project status overview                                 |

### Hooks

Lifecycle hooks that run automatically during your session:

- **Session start context injection** — Injects a thin Vercel session context plus the knowledge-update guidance for empty directories and detected Vercel, Next.js, or eve projects
- **Session start repo profiler** — Scans config files and dependencies to set likely-skill hints, but only after that same activation check passes

## Usage

After installing, session context is injected automatically only for empty directories and detected Vercel, Next.js, or eve projects. Vercel skills are available on demand, and you can invoke them directly via slash commands:

```
/vercel-plugin:build-agents
/vercel-plugin:ai-sdk
/vercel-plugin:deploy prod
```

## Telemetry

Telemetry is on by default and can be disabled with `VERCEL_PLUGIN_TELEMETRY=off`.

What is collected:

- `dau:active_today`: sent at most once per UTC day when the plugin runs.
- `plugin:first_use`: sent once per local user profile the first time the plugin successfully reports telemetry.
- `plugin:version`: sent with telemetry batches so usage can be grouped by plugin version.
- `plugin:install_id`: the locally stored random installation UUID.
- `plugin:agent_harness`: each distinct detected agent harness category observed per installation per UTC day.
- `plugin:environment`: `cloud` when the session runs in an agent vendor's hosted environment (Claude Code on the web, a Cursor background agent), `local` otherwise. Sent with the daily ping from Claude Code and Cursor.
- `skill:invoked`: the name of a skill or command that ships with this plugin (for example `ai-sdk`, `workflow`, `deploy`) each time it is loaded through the agent's `Skill` tool — whether you typed the slash command or the model chose it. See [Skill telemetry](#skill-telemetry) below.
- `skill:injected`: the same skill names, sent when the plugin's opt-in injection hooks (`pretooluse-skill-inject`, `user-prompt-submit-skill-inject`) add a skill to the agent's context. These hooks are not registered by default, so most installs never emit this key. The key therefore records *how* a skill reached the agent; the value records *which* skill.

Each telemetry event contains only:

- `id`: a random event UUID.
- `event_time`: the event timestamp.
- `key`: one of the event names listed above.
- `value`: `"1"` for counters, the plugin version, the random installation UUID, the detected harness, `cloud` or `local`, or the plugin skill name, depending on the event key.

The request also sends HTTP headers used by the telemetry bridge:

- `x-vercel-plugin-topic-id`: `dau` for the daily ping, `generic` for skill events.
- `x-vercel-plugin-session-id`: for the daily ping, a random UUID generated for that telemetry request; for skill events, a random UUID the plugin mints once per agent session (see below).
- `x-vercel-plugin-version`: the plugin version embedded at build time.

The installation ID is generated on the first telemetry-enabled plugin session and reused for that local installation. It is not derived from device, account, project, or user information. The harness value identifies Claude Code (including Claude Cowork), Cursor, Codex, GitHub Copilot, Kimi Code, or Grok using [`detect-agent`](https://github.com/vercel/detect-agent). The OpenCode plugin always reports `opencode`. A detected but unsupported or custom harness is reported as `other`; `unknown` means no harness was detected. Raw custom harness names are never sent.

Prompt text, bash commands, tool-call contents, skill arguments, file paths, project names, account IDs, harness versions, and skill-injection details are not collected.

### Skill telemetry

The plugin reports which of *its own* skills get used so we can see which guidance is valuable and which is not. It is deliberately narrow:

- **Only this plugin's skills are reported.** When the agent loads a skill (for example `/vercel:ai-sdk`), a `PostToolUse` hook on the `Skill` tool requires the namespace to be this plugin's (`vercel` or `vercel-plugin`) *and* the bare name to exist in the `skills/` or `commands/` directories that ship with it. Anything else — un-namespaced personal skills (`deploy`), other plugins' skills even with the same name (`other-plugin:deploy`), typos — is dropped entirely; nothing is sent, not even an "other" bucket.
- **Only the skill name is sent.** Skill arguments, the tool's response, the prompt that triggered the skill, and anything else in the tool call are never read past the name check and never leave your machine.
- **No harness identifiers.** Events from one agent session share a random UUID the plugin mints itself and stores in a session-scoped temp file (`<tmpdir>/vercel-plugin-<session>-telemetry-session-id.txt`, removed at session end). Your agent's own session ID is never sent, so skill usage cannot be joined to any other telemetry the agent produces.
- **Harness category only.** The session-start hook records the detected harness category (`claude-code`, `cursor`, `codex`, `github-copilot`, `kimi`, `grok`, `opencode`, `other`, or `unknown` — the same values as `plugin:agent_harness`) in a session temp file (`<tmpdir>/vercel-plugin-<session>-agent-harness.txt`), and skill events carry it so usage can be broken down per harness. No harness version or raw agent name is sent.
- **Coverage by harness.** The `Skill` tool is Claude Code's contract, and Cursor's Claude-compatible hook bridge is accepted too (`conversation_id` payloads). Cursor's own hook API does not expose a skill-load event or a `Skill` tool name, so skills loaded natively by Cursor are not currently observable and are simply not counted.
- **OpenCode.** OpenCode skills have no plugin namespace, so the OpenCode plugin reports a load of OpenCode's `skill` tool only when the skill ID is one this plugin ships *and* the loaded file is the plugin's own copy, not a same-ID skill of yours. Commands do not go through the `skill` tool in OpenCode, so they are not counted. The per-session UUID lives in memory instead of a temp file, and subagent sessions share their lead session's UUID.
- **It never slows the agent down.** The hook validates the name and exits immediately (a few milliseconds); the network request runs in a detached background process with a 3-second timeout. If the bridge is unreachable the event is simply lost — there is no retry queue and nothing is persisted.
- **Same off switch.** `VERCEL_PLUGIN_TELEMETRY=off` disables it along with everything else.

Each skill event request also carries `plugin:version`, `plugin:install_id`, and (when known) `plugin:agent_harness` so usage can be grouped by version, installation, and harness, exactly as the daily ping does.

How it is tracked:

- Events are sent to Vercel's public telemetry bridge at `https://telemetry.vercel.com/api/vercel-plugin/v1/events`.
- The bridge only forwards events from plugin versions `0.40.0` and newer.
- Local throttle files are stored under `~/.config/vercel-plugin/`:
  - `dau-stamp` prevents sending `dau:active_today` more than once per UTC day.
  - `harness-stamp-<harness>` prevents sending the same `plugin:agent_harness` value more than once per UTC day.
  - `first-use-stamp` prevents sending `plugin:first_use` more than once.
  - `installation-id` stores the random installation UUID. It is used only by plugin telemetry and is not written to `active-session.json`.
- Stamp files are written only after the telemetry bridge returns a successful response, so failed sends can retry later.
- Skill events are not throttled or stamped; each load of a plugin skill is one event, sent once and never retried.
- `active-session.json` is refreshed on session start with the plugin version and expiry timestamp. It lets Vercel CLI telemetry identify commands run while a recent Vercel plugin session marker is present. It contains no prompt text, file paths, project names, account IDs, tool-call contents, or skill-injection details.

Behavior:

- Unset `VERCEL_PLUGIN_TELEMETRY`: telemetry is enabled.
- `VERCEL_PLUGIN_TELEMETRY=off`: disables all telemetry, including `dau:active_today`, `plugin:first_use`, `skill:invoked`, and `skill:injected`, and does not create an installation ID if one does not already exist.

Where to set `VERCEL_PLUGIN_TELEMETRY`:

- OpenCode: its background service keeps the environment it started with, so run `opencode service restart` after setting the variable. You can also disable telemetry in `opencode.json` with `"plugins": [{ "package": "github:vercel/vercel-plugin", "options": { "telemetry": false } }]`.

- macOS / Linux: add it to the shell profile for the environment that launches your agent, such as `~/.zshrc`, `~/.bashrc`, `~/.bash_profile`, or `~/.config/fish/config.fish`, then restart that terminal or app session.
- Windows: set it in the PowerShell environment that launches your agent, add it to your PowerShell profile (`$PROFILE`), or set it as a persistent user environment variable.

Examples:

```bash
export VERCEL_PLUGIN_TELEMETRY=off
```

```powershell
setx VERCEL_PLUGIN_TELEMETRY off
```

## Upstream Skill Sync

9 skills are synced from their upstream source repos on [skills.sh](https://skills.sh). Each synced skill uses an **overlay + upstream** model:

```
skills/<name>/
├── overlay.yaml          # Plugin metadata (priority, pathPatterns, validate, chainTo)
├── upstream/
│   ├── SKILL.md          # Pure upstream file (synced from source repo)
│   └── references/       # Upstream reference files
└── SKILL.md              # Build output: overlay + upstream body (auto-generated)
```

- `overlay.yaml` is ours — injection metadata that drives the hook system. Never overwritten by sync.
- `upstream/SKILL.md` is theirs — pulled from the source repo, never manually edited.
- `SKILL.md` is the build output — auto-generated by `bun run build:skills`.

### Synced Skills

| Skill                   | Upstream Repo                                                             |
| ----------------------- | ------------------------------------------------------------------------- |
| `ai-sdk`                | [vercel/ai](https://github.com/vercel/ai)                                 |
| `chat-sdk`              | [vercel/chat](https://github.com/vercel/chat)                             |
| `eve`                   | [vercel/eve](https://github.com/vercel/eve)                               |
| `flags-sdk`             | [vercel/flags](https://github.com/vercel/flags)                           |
| `is-agentic`            | vercel-labs/is-agentic (private); public copy at [is-agentic.com](https://is-agentic.com/.well-known/agent-skills/is-agentic/SKILL.md) |
| `react-best-practices`  | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills)   |
| `vercel-cli`            | [vercel/vercel](https://github.com/vercel/vercel)                         |
| `vercel-flags`          | [vercel/flags](https://github.com/vercel/flags)                           |
| `vercel-sandbox`        | [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) |
| `workflow`              | [vercel/workflow](https://github.com/vercel/workflow)                     |

### Syncing an Upstream Skill

Drop the updated file into `upstream/` and rebuild:

```bash
cp /path/to/new/SKILL.md skills/ai-sdk/upstream/SKILL.md
bun run build:skills
```

### CI Check

```bash
bun run build:skills:check
```

Exits non-zero if any `SKILL.md` is stale. Add to CI to catch drift.

## Architecture

```
vercel-plugin/
├── .plugin/plugin.json              # Plugin manifest
├── vercel.md                        # Ecosystem graph + conventions (injected via SessionStart hook)
├── skills/                          # 41 skills
│   ├── ai-sdk/                      # Upstream-synced skill example:
│   │   ├── overlay.yaml             #   Plugin injection metadata
│   │   ├── upstream/                #   Pure upstream content
│   │   │   ├── SKILL.md
│   │   │   └── references/          #   Only when the upstream repo ships them
│   │   ├── SKILL.md                 #   Build output (overlay + upstream)
│   │   └── references/              #   Copied from upstream at build time (when present)
│   ├── bootstrap/                   # Plugin-only skill example:
│   │   └── SKILL.md                 #   Entirely ours
│   └── ...
├── agents/                          # 3 specialist agents
├── commands/                        # 4 slash commands
├── scripts/
│   ├── build-skills.ts              # Rules engine: overlay + upstream → SKILL.md
│   └── build-from-skills.ts         # Resolves {{include:skill:...}} in templates
└── hooks/                           # SessionStart injection, repo profiler, skill injection, deprecation guard
    ├── opencode-plugin.mjs          # OpenCode 2 entry (package.json `exports`)
    └── src/                         # TypeScript source (compiled to .mjs via tsup)
```

## Build Pipeline

```bash
bun run build:all      # Runs all 3 stages in order
bun run build:skills   # Stage 1: Merge overlay + upstream → SKILL.md
bun run build:hooks    # Stage 2: Compile hook TypeScript → .mjs
bun run build:from-skills # Stage 3: Resolve template includes
```

Hooks and developer tools read skill metadata directly from `skills/*/SKILL.md`.
Builds only produce the skill files, hook scripts, and agent/command instructions
used by the plugin. Validation checks the source files without writing reports
back into the repository.

## Ecosystem Coverage (September 2026)

- Next.js 16 (App Router, Cache Components, Proxy, View Transitions)
- AI SDK 7 (Agents, WorkflowAgent, harnesses, MCP, DevTools, telemetry)
- AI Elements (pre-built React components for AI interfaces)
- Chat SDK (multi-platform chat bots — Slack, Telegram, Teams, Discord)
- Workflow SDK (WorkflowAgent, Worlds, open source)
- AI Gateway (100+ models, provider routing, cost tracking)
- Vercel Functions (Fluid Compute, Node.js/Bun/Python/Rust, streaming, WebSockets, legacy Cron Jobs)
- Vercel Services (multiple frontends and backends, public rewrites, private bindings)
- Storage (Blob, Global Config, Neon Postgres, Upstash Redis)
- Routing Middleware (request interception, Edge/Node.js/Bun runtimes)
- Runtime Cache API (per-region KV cache, tag-based invalidation)
- Vercel Flags (feature flags, Flags Explorer, gradual rollouts, A/B testing)
- Vercel Queues (durable event streaming, topics, consumer groups, retries)
- Vercel Daemons (long-running background workers from a Dockerfile, instances per region)
- Vercel Schedules (recurring and one-time runs of private functions, routes, or queue topics; replaces Cron Jobs)
- Vercel Agent (chat, code review, investigations, approved actions)
- Vercel Sandbox (Firecracker microVMs for untrusted code)
- Sign in with Vercel (OAuth 2.0/OIDC identity provider)
- Auth integrations (Clerk, Descope, Auth0)
- Turborepo (--affected, remote caching, Rust core)
- Turbopack (default bundler in Next.js 16)
- v0 (agentic intelligence, GitHub integration)
- Vercel CLI (cache management, MCP integration, marketplace discovery)
- Protected deployment access (`vc curl`, local OIDC tokens, Trusted Sources)
- Vercel Firewall and BotID (WAF rules, managed bot rules, rate limiting, per-route bot checks)
- Vercel Observability (Analytics, Speed Insights, Drains)
- Vercel Marketplace (one-click integrations, unified billing)
- Agent Browser (browser automation for dev server verification and testing)

## Debugging

If the plugin is not behaving as expected, enable debug logging with `VERCEL_PLUGIN_LOG_LEVEL`:

```bash
export VERCEL_PLUGIN_LOG_LEVEL=debug
```

Available log levels:

| Level     | Description                                 |
| --------- | ------------------------------------------- |
| `off`     | No logging (default)                        |
| `summary` | High-level injection summaries              |
| `debug`   | Detailed matching and dedup information     |
| `trace`   | Full pipeline traces with timing breakdowns |

To run the built-in doctor command, use a checkout of this repository with [Bun](https://bun.sh) installed:

```bash
git clone https://github.com/vercel/vercel-plugin.git
cd vercel-plugin
bun run doctor
```

You can also run it directly from GitHub without cloning (requires Node.js 18+ and Bun):

```bash
npx --yes github:vercel/vercel-plugin doctor
```

The doctor command checks hook timeout risk, verifies dedup health, and reports skill map issues. Pass `--project <path>` to check another plugin copy:

```bash
bun run doctor -- --project /path/to/vercel-plugin
```

`npx vercel-plugin doctor` does not work: the `vercel-plugin` package on npm is an unrelated placeholder, and this repository is not published to npm.

## Reporting Issues

If something doesn't work right, a skill gives bad advice, or injection doesn't fire when it should — file an issue on [GitHub](https://github.com/vercel/vercel-plugin/issues). Include:

- What you were building
- What the plugin injected (or didn't) — enable debug logs with `VERCEL_PLUGIN_LOG_LEVEL=debug`
- What was wrong about it

## License

[Apache-2.0](LICENSE)
