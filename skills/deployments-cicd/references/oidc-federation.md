# OIDC Federation (Secure Backend Access)

Vercel OIDC federation is for **secure backend access** — letting your deployed Vercel functions authenticate with third-party services (AWS, GCP, HashiCorp Vault) without storing long-lived secrets. To authenticate Vercel CLI in CI, see CI-side OIDC below.

**What OIDC does:** Your Vercel function requests a short-lived OIDC token from Vercel at runtime, then exchanges it with an external provider's STS/token endpoint for scoped credentials.

**CI-side OIDC:** To run `vercel pull`/`build`/`deploy` in CI without a stored token, add a Vercel CLI OIDC policy (`vercel oidc-policies create`) and exchange the job's OIDC token for a short-lived `VERCEL_TOKEN`; on GitHub Actions use `vercel/authenticate-cli-action` with `id-token: write`. Some CLI commands still require a user token. See [Authenticate Vercel CLI from CI/CD with OIDC](https://vercel.com/docs/cli/oidc).

**When to use OIDC:**
- Serverless functions that need to call AWS APIs (S3, DynamoDB, SQS)
- Functions authenticating to GCP services via Workload Identity Federation
- Any runtime service-to-service auth where you want to avoid storing static secrets in Vercel env vars
