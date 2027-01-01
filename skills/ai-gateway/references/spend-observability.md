# Credits, budgets, reporting, and observability

Use this reference for AI Gateway Credits, spend caps, usage reporting, request logs, and debugging. Read current docs before editing billing or spend controls.

## AI Gateway Credits and pricing

AI Gateway adds no platform markup to provider pricing, and some models are priced below provider list for every team; browse current ones at <https://vercel.com/ai-gateway/models?discount=true>. Volume commitments can negotiate custom discounts with invoice payment. Requests draw on AI Gateway Credits unless BYOK credentials are used. Docs: <https://vercel.com/docs/ai-gateway/pricing/discounts>

- A team needs a valid payment method to unlock free AI Gateway Credits. The gateway returns `customer_verification_required` with an action link when verification is missing.
- Free-tier requests use a subset of models and have lower per-model rate limits. Exceeding one returns `429`; buying credits moves the team to the paid tier and raises limits.
- A request that exceeds the balance fails with `402` and `insufficient_funds`. BYOK requests also require a positive balance so fallback providers remain available.
- Credits support manual top-up and auto top-up. Some opt-in extras bill separately: Custom Reporting writes and queries, Trace Drains, and team-wide compliance or provider-restriction policies.

Check the pricing page for the current free-credit amount and tiers instead of hardcoding it. Docs: <https://vercel.com/docs/ai-gateway/pricing>

## Budgets

A budget caps AI Gateway spend at one of four scopes:

| Scope | Meters |
| --- | --- |
| Team | Every request across the team |
| Project | Requests authenticated by that project's OIDC tokens or by API keys scoped to that project |
| API key | Requests using that one key |
| User | Requests using keys attributed to that member, their personal access tokens, and app tokens issued to them |

Budgets stack. A request must pass every budget in scope, and one exhausted budget rejects it even when the others have room. Exceeded budgets reject further requests with HTTP `402` and type `quota_for_entity_exceeded` until the budget resets or its limit is raised. A budget is a soft cap: the request that crosses the limit completes.

Refresh periods reset at UTC boundaries: daily at midnight, weekly on Monday, monthly on the first of the month. `none` never resets.

### Default budgets

Each of project, API key, and user scopes can have one default that covers every covered resource without its own budget:

- The default applies immediately to existing and future resources in that scope.
- Each covered resource gets its own allowance; the limit is per resource, not split across them.
- A custom budget always wins over the default.
- Removing a default lifts the cap from every covered resource; only a wider team budget still applies.

### Spend alerts

Budgets, including defaults, can email on 50%, 75%, or 100% of the limit, at most once per period per threshold. Spend alerts are off by default. Recipients depend on scope: team and project budgets email team owners, members with the Billing or Security role, and members with the Usage Viewer permission; an API key budget emails the key's creator; and a user budget emails that member. Alerts are informational; a threshold below 100% never blocks requests.

A default budget carries a limit, a refresh period, and optional spend alerts.

BYOK spend is metered separately and does not count toward budgets by default; `vercel ai-gateway api-keys create --include-byok` counts it toward that key's quota. The exception is the BYOK-without-fallback fee: it is deducted from AI Gateway Credits, counts toward the budgets of the key or token that made the request, and can exhaust a budget on its own. An exceeded budget still rejects BYOK requests in its scope with HTTP `402`.

### CLI and API

The Vercel CLI manages budgets per scope. `set` creates or updates, `list` shows every scope's limit and spend, `inspect` shows one scope, and `remove` lifts a cap (falling back to the scope's default when one exists). Target a scope's default with `--default` on `set`, `inspect`, or `remove`, and list defaults with `list --defaults` (Vercel CLI 59.13+; the older `budgets defaults` group is deprecated):

```bash
vercel ai-gateway budgets set team --amount 500 --refresh-period monthly
vercel ai-gateway budgets set project my-project --amount 200
vercel ai-gateway budgets set api-key my-key --amount 50
vercel ai-gateway budgets set api-key --default --amount 50 --refresh-period monthly
vercel ai-gateway budgets inspect team
vercel ai-gateway budgets list
```

Check `vercel ai-gateway budgets set --help` for the current flag set before scripting; `--amount` needs Vercel CLI 65.4+, and older CLIs use `--limit`.

Budget changes take effect after a short delay, typically tens of seconds and up to about 5 minutes for an actively used key.

Docs: <https://vercel.com/docs/ai-gateway/observability-and-spend/budgets> and <https://vercel.com/docs/cli/ai-gateway#budgets>

## Request authentication

Team budgets count every request. Project budgets apply to OIDC-authenticated requests from that project's deployments and to API keys scoped to that project (`projectId`); an unscoped key used in a project's deployment does not count toward that project's budget. API key budgets apply to that key; user budgets apply to member-attributed keys, personal access tokens, and app tokens issued to the member. BYOK provider-key spend is metered but not counted against a limit, except in the quota of a key created with `--include-byok`; the BYOK-without-fallback fee always counts toward budgets. Read the budgets page before changing attribution or defaults; re-creating a deleted budget does not reset it, because it comes back with the spend it had already counted in the current period.

### Spend attribution and permissions

Each API key is attributed to the team or to the member who created it. Member-attributed keys, the member's personal access tokens, and app tokens issued to them count toward a user budget; OIDC tokens and app tokens that act as the app itself never do. Attribution is editable: <https://vercel.com/docs/ai-gateway/authentication-and-byok/api-keys#spend-attribution>

Every team role except Contributor can view budgets. An Owner can grant a member the AI Gateway Budget Manager permission, which covers budget writes at every scope except API key budgets, which follow key-editing permission.

## Observability

The AI Gateway Overview shows usage, spend, time to first token, and token counts by model, plus request summaries by project and API key. AI Traces and Trace Drains cover OpenTelemetry tracing and export for Pro and Enterprise (<https://vercel.com/docs/ai-gateway/observability-and-spend/trace-drains>).

For individual requests, use the Logs page. It lists every request and asynchronous job newest first with status, model, provider, usage, cost, duration, and authentication, and supports filters for status, model, provider, authentication, routing, modality, latency, tokens, cost, and date range. Filters live in the URL, so a filtered view can be shared. Live mode tails new requests as they arrive; requests take about 90 seconds to fully ingest. Logs also exist at project scope under `/[team]/[project]/ai-gateway/logs`, and the page copies visible rows or exports loaded rows as CSV or JSON.

One request's details panel shows every provider attempt, including retries, credential source, time to first token, timing spans, status, and provider response, plus usage and cost breakdowns. Routing attempt details are kept for 30 days; the list allows up to 36 days.

Docs: <https://vercel.com/docs/ai-gateway/observability-and-spend/logs> and <https://vercel.com/docs/ai-gateway/observability-and-spend/observability>

## Custom Reporting

The Custom Reporting API aggregates usage by model, user, tag, provider, credential type, ZDR status, or API key name, with filters for each dimension and day- or hour-level granularity. It requires a Pro or Enterprise plan and bills writes and queries.

Attach `user` and/or `tags` to requests through `providerOptions.gateway` (AI SDK) or `extra_body.providerOptions.gateway` (Python SDKs), or through the `ai-reporting-user` and `ai-reporting-tags` headers when a proxy stamps context without changing application code.

```bash
curl "https://ai-gateway.vercel.sh/v1/report?start_date=2026-01-01&end_date=2026-01-31&group_by=model" \
  -H "Authorization: Bearer $AI_GATEWAY_API_KEY"
```

Results can take a few minutes to appear. The AI SDK exposes equivalent helpers, such as `gateway.getSpendReport()` and `gateway.getGenerationInfo()`; confirm names against the installed package.

Docs: <https://vercel.com/docs/ai-gateway/observability-and-spend/custom-reporting>

## Usage and billing endpoints

Two REST endpoints cover balance and per-request cost without opening the dashboard:

- `GET /v1/credits` returns the team's remaining credit balance and lifetime spend.
- `GET /v1/generation` returns cost, latency, finish reason, and token usage for one generation.

Every response carries its generation ID: the `id` field on a chat completion, injected into the first chunk of a stream, and `providerMetadata.gateway.generationId` in the AI SDK. Capture it when the application may need a cost lookup later.

Docs: <https://vercel.com/docs/ai-gateway/observability-and-spend/usage> and the REST API reference at <https://vercel.com/docs/ai-gateway/sdks-and-apis/rest-api>

## Debugging checklist

1. Find the request in AI Gateway Logs by request ID, model, status, or time range.
2. Check authentication: the row names the API key, OIDC project, app token, or personal access token used.
3. Read the routing cards for every provider attempt and their statuses.
4. Compare usage and cost against the budget and credit balance.
5. For a failed request, match the status against the first-request error table before changing routing or credentials.
6. For recurring spend patterns, query Custom Reporting by model, tag, user, or credential type rather than reading individual logs one at a time.
