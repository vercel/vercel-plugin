# Vercel CLI Onboarding Checklist

Use these verified Vercel CLI commands to deliver a smooth, low-friction setup from any linked or unlinked local repository.

## 1. Check Auth & Project Link

```bash
# Confirm active user and team scope
vercel whoami --format json

# List teams if switching scope is needed
vercel teams ls --format json

# Inspect linked project (or discover projects to link)
vercel project ls --format json
vercel project inspect
```

- If the directory is not linked yet (`.vercel/project.json` absent), show the candidate project(s) from `vercel project ls --format json` and ask the user to confirm before running `vercel link`.
- Use `--scope <team-slug>` when targeting a non-default team (`--team` is deprecated).

## 2. Read-Only Discovery

```bash
# Connectors already attached to this project
vercel connect list --format=json

# Team-wide connectors that can be attached without recreating
vercel connect list --all-projects --format=json

# Marketplace integrations installed on the team
vercel integration installations --format json

# Env var names and targets (table output avoids printing plain-text values into transcripts)
vercel env ls
```

## 3. Create & Attach Approved Connectors

Run only after the user approves the Phase 2 HITL plan:

```bash
# Find the canonical service slug (CLI 64.1.0+)
vercel connect discover <service-query>

# Check supported connection methods and options first
vercel connect create <service> --help

# Create connector (surface any returned OAuth URL and wait for user consent)
vercel connect create <service> --name <project>-admin

# Attach to Production, Preview, and Development (development is required for local vercel env pull OIDC auth)
vercel connect attach <connector-uid> -e production -e preview -e development
```

If the connector needs inbound webhooks (such as a Slack channel for an eve admin agent):

```bash
vercel connect attach <connector-uid> -e production -e preview -e development --triggers --trigger-path /eve/v1/slack
```

If the caller cannot create connectors directly on a Pro or Enterprise team:

```bash
vercel connect requests create --name <connector-name> --data @manifest.json
```

## 4. Pull Dev Context & Test Locally

```bash
# Pull local env vars and short-lived VERCEL_OIDC_TOKEN
vercel env pull
```

- Start the project's local dev server and verify `/admin-agent` loads with the project's schema and connected tools.
- Development OIDC tokens expire; re-run `vercel env pull` whenever local Connect or AI Gateway auth expires.

## 5. Verify Protected Preview Deployment

After pushing the feature branch and opening a draft PR, verify the protected Preview URL using the caller's Vercel auth instead of disabling Deployment Protection:

```bash
# Inspect latest preview deployment URL
vercel list --status READY --format json

# Test the protected admin route with Vercel authentication
vercel curl https://<preview-url>/admin-agent
```

Load ⤳ skill:access-protected-vercel-deployment if automated browser testing or custom domain OIDC verification is needed.
