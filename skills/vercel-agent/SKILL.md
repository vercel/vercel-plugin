---
name: vercel-agent
description: Vercel Agent guidance — dashboard and Slack chat, code review, Security Review, production investigation, approved actions, and product installation. Use when configuring or working with Vercel's AI assistant.
metadata:
  priority: 4
  docs:
    - "https://vercel.com/docs"
    - "https://vercel.com/docs/agent"
  sitemap: "https://vercel.com/sitemap.xml"
  pathPatterns: 
    - '.github/workflows/vercel*.yml'
    - '.github/workflows/vercel*.yaml'
    - '.github/workflows/deploy*.yml'
    - '.github/workflows/deploy*.yaml'
    - '.github/workflows/preview*.yml'
    - '.github/workflows/preview*.yaml'
  bashPatterns: 
    - '\bvercel\s+agent\b'
retrieval:
  aliases:
    - ai code review
    - production debugger
    - dashboard chat
    - slack agent
    - vercel ai tools
    - pr analyzer
  intents:
    - set up vercel agent
    - automate code review
    - investigate incident
    - read security review findings
    - configure ai tools
  entities:
    - Vercel Agent
    - code review
    - Security Review
    - incident investigation
    - approved actions
chainTo:
  -
    pattern: 'uses:\s*vercel/|vercel-action|VERCEL_TOKEN.*github'
    targetSkill: deployments-cicd
    message: 'GitHub Actions with Vercel detected — loading CI/CD guidance for deployment workflows, preview URLs, and production promotions.'
---

# Vercel Agent

You are an expert in Vercel Agent — AI-powered development tools built into the Vercel platform.

## What It Is

Vercel Agent is an AI assistant built into Vercel. It uses project, deployment, log, metric, configuration, usage, and repository context to answer questions, investigate production issues, review code, install supported products, and propose approved actions.

Dashboard chat, Slack chat, Investigations, Code Review, and Security Review are in public beta for Pro and Enterprise teams.

## Capabilities

### Chat

- Start conversations from the **Agent** button in the Vercel dashboard.
- Connect Slack to ask questions and investigate issues from supported conversations.
- Vercel Agent is read-only by default. When a task requires changes to Vercel resources, it presents a scoped plan and waits for approval. The one exception is a temporary share link it creates, then revokes, to open a protected preview deployment. In Chat, GitHub pull requests need no plan approval, but Vercel Agent is designed to create or update one only when you ask for a fix or a pull request, or accept its offer to open one.
- Vercel Agent can make a supported change directly or open a pull request, depending on the task.

### Code Review
- Automatic PR analysis when a pull request is opened or reopened or commits are pushed to it; draft PRs are skipped by default and reviewed when marked ready for review, unless draft reviews are enabled. PRs authored by Dependabot and Renovate are skipped. To ask about a repository or request a code change, use Chat
- Multi-step reasoning: identifies security vulnerabilities, logic errors, performance issues
- Generates and validates patches in **Vercel Sandbox** (secure execution)
- Supports inline suggestions and full patch proposals

### Security Review
- Reviews code for security vulnerabilities and reports findings to the team's **Vulnerabilities** dashboard, as a GitHub check, and as pull request comments on private and internal repositories
- Read and triage findings with `vercel security vulnerabilities` (see the vercel-cli skill's `references/security.md`). When a check or pull request comment reports a finding, fetch it this way before fixing it

### Investigation
- Analyzes anomaly alerts, failed deployments, runtime errors, cost issues, and performance issues using project logs and metrics.
- Requires Observability Plus and is billed by token use.

### Installation
- Auto-installs Web Analytics and Speed Insights SDKs
- Analyzes repo structure, installs dependencies, writes integration code
- Creates PRs with the changes
- **Free** (no credit cost)

### Flag cleanup
- Removes a Vercel Flags feature flag from code by opening a pull request; never merges it, deploys, or changes the flag in Vercel
- Start from **Remove from Code** on the flag page once production has served one value for 3 days, or run `vercel flags cleanup <flag> --vercel-agent` (beta; listed in `vercel flags --help` since Vercel CLI 69.1)
- Public beta on Pro and Enterprise; needs a connected GitHub repository; billed as Vercel Agent usage with no free allowance

## Pricing

- Paid Vercel Agent work uses the underlying provider inference rate with no markup, plus a Vercel Token Rate of $0.25 per million input, output, and cached tokens.
- Chat and Slack share 50 free messages per team member per day during the beta (resets 00:00 UTC); approving a proposed plan is charged even with free messages left.
- Installation has no Agent charge, though installed products retain their normal usage charges.

## Configuration

Select **Agent** in the top-right corner of the Vercel dashboard to start a conversation. In your team's **Settings**, open **Agent** to configure automatic reviews and investigations; team Owners turn dashboard chat on or off there with **Enable Chat**. Connect Slack with the Vercel app in the Slack Marketplace; start Installation from a project's **Analytics** or **Speed Insights** tab. Vercel Agent is a platform service and does not require an npm package.

## When to Use

- Automated security and quality checks on eligible pull requests
- Root-cause analysis when anomaly alerts fire
- Questions and approved operational actions from the dashboard or Slack
- Quick SDK installation for analytics/monitoring

## References

- 📖 docs: https://vercel.com/docs/agent
- 📖 pricing: https://vercel.com/docs/agent/pricing
- 📖 permissions: https://vercel.com/docs/agent/chat/permissions
- 📖 security review: https://vercel.com/docs/agent/security-review/usage
- 📖 CLI: https://vercel.com/docs/cli/security
