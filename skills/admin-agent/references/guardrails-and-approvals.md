# Guardrails & Human-in-the-Loop (HITL) Approvals

An internal admin agent sits close to production data and credentials. Trust depends on making access scope unmistakable before setup and keeping blast radius small by default.

## 1. Phase 2 HITL Approval Template

Always present a concise plan matching this shape before creating connectors or writing code:

```markdown
### Proposed Admin Agent Plan for `<project>`

**1. Inherited from project (read-only by default)**
- `<DB / Storage>` — Read-only SQL (`SELECT` / `WITH` only, 5s timeout, max 200 rows)
- `<Env-var service>` — Read-only API calls (e.g., Stripe refunds/orders, Resend delivery stats)
- `Vercel Runtime Logs` — Deployment metadata and runtime error inspection

**2. New connections requested via Vercel Connect**
- `<Service>` (detected at `<file:line>` or requested)
  - Scope requested: `<exact read-only or channel-post scope>`
  - Explicitly excluded: `<write / admin scopes not requested>`

**3. Access & budget defaults**
- Route: `/admin-agent` (protected by Vercel Authentication / team-only auth — never public)
- Writes: All mutations (draft PRs, tickets, outbound messages) pause for explicit human approval
- Budget: Vercel AI Gateway with `maxSteps: 12` and tool-call audit logging

Reply with any services to remove, confirm co-located PR vs. companion project, and tell me if you want Slack or a daily report included.
```

## 2. Read-Only Database Tool Invariants

When giving the admin agent access to the project's database, enforce all four layers—never rely on prompt instructions alone:

1. **Prefer a read-only role or replica:** If the project already has a read-only connection string (e.g., `DATABASE_URL_READONLY` or a Neon/PlanetScale read replica), bind the tool to that variable instead of the primary read-write credential.
2. **Enforce read-only transactions at the driver level:** Wrap every execution in `BEGIN TRANSACTION READ ONLY` (Postgres) / `SET TRANSACTION READ ONLY` (MySQL) and `ROLLBACK` at the end.
3. **Allowlist statements & bound outputs:** Reject any query that does not start with `SELECT` or `WITH` (after stripping leading comments/whitespace), reject multi-statement semicolons, apply a hard timeout (default `5000ms`), and enforce a row cap (default `200` rows).
4. **Never return raw secrets or credential columns:** Instruct the tool and schema prompt to omit sensitive columns (`password_hash`, `api_key`, `access_token`, `refresh_token`, `session_token`) unless explicitly projected for authorized debugging.

## 3. Route Protection & Identity

- **Never ship an unauthenticated `/admin-agent` route.**
- For Pro teams using a dedicated preview/admin deployment or protected route, keep **Vercel Authentication / Deployment Protection** enabled and verify the authenticated team member server-side before streaming any agent turn or invoking tools.
- Never trust a user ID, email, or team slug passed from a client request body when requesting `@vercel/connect` user tokens; derive identity solely from the verified server session.

## 4. Write-Action Approval Gate

- Keep all default tools read-only.
- Any side-effecting tool (opening a PR, creating a Linear/GitHub issue, posting to an external Slack channel, issuing a refund, sending customer email) must require an explicit human approval confirmation showing the exact target and payload before execution.
- Record every executed tool call (actor, timestamp, tool name, arguments summary, duration) so operators can audit what the agent queried or proposed.
