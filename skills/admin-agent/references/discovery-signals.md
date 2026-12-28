# Discovery Signals Reference

Use this 3-layer map during Phase 1 to infer what a customer project actually runs—across commerce, SaaS, marketplaces, content sites, and APIs—without asking the user to manually inventory their stack.

## Layer 1: Vercel Connect & Marketplace Installations

Run read-only CLI checks first:

```bash
vercel connect list --format=json
vercel connect list --all-projects --format=json
vercel integration installations --format json
```

Common Marketplace & Connect findings:

| Category | Typical Providers | Default Admin Agent Capability |
|---|---|---|
| Relational DB | Neon, Supabase, PlanetScale, Prisma Postgres, Turso | Read-only SQL tool (`SELECT` / `WITH` only, 5s timeout, 200-row cap) |
| KV / Cache / Search | Upstash Redis, Algolia, Meilisearch | Read-only key/index inspection & latency/health checks |
| Auth & Users | Clerk, Auth0, Supabase Auth, Better Auth | Read-only user lookup, org membership & webhook sync inspection |
| Observability | Sentry, Datadog, Axiom, Checkly, Better Stack | Recent error traces, alert triage & deployment correlation |
| Work & Messaging | Slack, Linear, GitHub, Notion, Jira | Scheduled reports, thread Q&A, approval-gated ticket/PR drafts |

## Layer 2: Project Environment Variable Patterns (Names Only)

Inspect **names and target environments only** with `vercel env ls` (table output omits values; avoid raw `vercel env ls --format json` during discovery because plain-text env values can appear in JSON output). Never print or copy secret values into prompts, logs, or committed files.

| Env Var Pattern | Inferred Service | Suggested Read-Only Scope |
|---|---|---|
| `DATABASE_URL`, `POSTGRES_URL`, `MYSQL_URL`, `TURSO_DATABASE_URL` | Primary application database | Read-only SQL wrapper (prefer `DATABASE_URL_READONLY` / replica if present) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe Billing / Payments | Read charges, subscriptions, refunds, failed webhooks |
| `SHOPIFY_*` | Shopify Storefront / Admin | Read orders, inventory counts, fulfillment status |
| `RESEND_API_KEY`, `POSTMARK_*`, `SENDGRID_*` | Transactional Email | Delivery, bounce, and complaint stats |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | Twilio SMS / Voice | Message delivery logs and carrier error codes |
| `POSTHOG_*`, `MIXPANEL_*`, `AMPLITUDE_*` | Product Analytics | Funnel conversion, retention, and active cohort queries |
| `SENTRY_DSN`, `SENTRY_AUTH_TOKEN` | Sentry | Recent unresolved issues and release regressions |
| `DD_API_KEY`, `DATADOG_*` | Datadog | Error logs, monitors, and p95 latency checks |
| `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `AI_GATEWAY_API_KEY` | AI Inference | Route the admin agent itself through Vercel AI Gateway by default |

## Layer 3: Codebase & HTML Inspection

Some of the highest-value tools for ops and product never appear in server env vars because they are embedded in client code, HTML layouts, or webhook routes. Check:

1. **Dependencies (`package.json`):**
   - ORM/schema files (`prisma/schema.prisma`, `drizzle.config.*`, `src/db/schema.*`) → gives the admin agent exact table/column context so read-only SQL queries are accurate on the first try.
   - Analytics/monitoring SDKs (`posthog-js`, `mixpanel-browser`, `@sentry/nextjs`, `@vercel/analytics`, `@segment/analytics-next`).
2. **HTML / Layout entry points (`app/layout.*`, `pages/_document.*`, `index.html`, `src/app.html`):**
   - `gtag('config', 'G-...')` or `googletagmanager.com` → **Google Analytics 4** (flag as *"Detected in codebase — needs Vercel Connect OAuth approval"*).
   - `plausible.io`, `cdn.segment.com`, `intercom`, `zendesk`, `hubspot` → suggest optional Connect / MCP read integrations only if relevant to the user's stated goal.
3. **Webhook & cron routes (`app/api/webhooks/**`, `pages/api/webhooks/**`, `vercel.json` `crons`):**
   - Reveals mission-critical background flows (Stripe billing sync, Clerk user sync, order fulfillment, scheduled jobs) that make great starter debugging skills for the admin agent.

## Prioritization Rule

Do not overwhelm the user with every transitive package in `package.json`. Surface the **top 3–6 high-signal systems** that match the team's goals (usually: 1 primary DB + Vercel Runtime Logs + 1–2 business systems like Stripe/Shopify/Twilio + 1 analytics/observability tool), and let the user toggle any item off during the Phase 2 HITL gate.
