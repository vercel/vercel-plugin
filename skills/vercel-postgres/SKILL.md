---
name: vercel-postgres
description: "Vercel Postgres (beta) guidance: a new first-party Postgres database for each environment of a Vercel project, authenticated with the project's OIDC token instead of a password. Unrelated to the sunset `@vercel/postgres` package. Covers creating databases (dashboard, `vercel postgres create`, Vercel MCP, or first connection), connecting from code with `pg` or `asyncpg` and `@vercel/oidc`, the injected `PG*` environment variables, local development with `vercel env pull`, migrations with `drizzle.config.ts` or `prisma.config.ts`, running SQL with `vercel postgres psql`, checking status with `vercel postgres list`/`inspect`, and beta limits. Use when adding, connecting to, or debugging Vercel Postgres. Not for the sunset `@vercel/postgres` package or Marketplace Postgres providers (Neon, Prisma Postgres, Supabase): use `vercel-storage`."
summary: "Vercel Postgres (beta) is new and unrelated to the sunset `@vercel/postgres` package. Production has its own database; Preview and local development share the Preview database. Connect with any Postgres driver: deployments get PGHOST, PGPORT, PGUSER, PGDATABASE, PGSSLMODE and PGSSLNEGOTIATION (locally from `vercel env pull`), and the password is the project's OIDC token passed as a callback, `new Pool({ password: getVercelOidcToken })` from `@vercel/oidc`. Never log the token. Create with `vercel postgres create`, check with `vercel postgres inspect`, run SQL with `vercel postgres psql -- -f schema.sql`."
metadata:
  priority: 6
  docs:
    - "https://vercel.com/docs/postgres"
    - "https://vercel.com/docs/oidc"
    - "https://vercel.com/docs/cli/project"
  sitemap: "https://vercel.com/sitemap.xml"
  bashPatterns:
    - '\b(vercel|vc)\s+(postgres|psql)\b'
    - '\bskills\s+(use|add)\s+vercel/vercel-plugin\b[^\n]*--skill\s+vercel-postgres\b'
  promptSignals:
    phrases:
      - "vercel postgres"
      - "vercel-postgres"
      - "vercel psql"
      - "vc psql"
      - "vercel postgres psql"
    allOf:
      - [postgres, vercel, oidc]
      - [postgres, getVercelOidcToken]
      - [psql, vercel, project]
    anyOf:
      - "database"
      - "postgres"
      - "psql"
      - "migration"
      - "oidc"
    noneOf:
      - "@vercel/postgres"
      - "neon"
      - "supabase"
      - "prisma postgres"
    minScore: 6
retrieval:
  aliases:
    - vercel postgres
    - vercel psql
    - vercel db
  intents:
    - add vercel postgres
    - create a vercel postgres database
    - connect to vercel postgres
    - run sql against vercel postgres
    - run migrations on vercel postgres
  entities:
    - Vercel Postgres
    - OIDC
    - psql
---

# Vercel Postgres

Vercel Postgres is a **new** first-party Postgres database built into Vercel projects. It is in **beta**.

**It is unrelated to the sunset `@vercel/postgres` package** and the original Vercel Postgres stores that moved to Neon. They only share a name. Never install `@vercel/postgres`, `@neondatabase/serverless` or `POSTGRES_URL`-style setup for it: use a standard Postgres driver with the `PG*` variables and OIDC, as below. Guidance about `@vercel/postgres` being sunset does not apply to this product.

## How databases map to environments

| Environment | Database |
| --- | --- |
| Production | The Production database |
| Everything else: Preview deployments, custom environments, local development (`vercel env pull`, `vercel dev`, `next dev`), `vercel postgres psql` | The Preview database |

The environment of the OIDC token picks the database, so the same code reaches the right database in each environment. Every database starts empty: create tables with your existing migration tool (see [Migrations](#migrations)).

## Create the database

Creation is optional: Vercel creates each database the first time code connects to it. To create them ahead of time, use one of:

- **CLI** (Vercel CLI `<CLI_VERSION>` or later): `vercel postgres create` creates the Preview database, and the Production database when you can deploy to Production. It waits until they are ready (`--timeout`, default `2m`), or returns at once with `--no-wait`. Databases that already exist are left as they are, so it is safe to run again. The result is `created`, `unchanged` or `accepted`, and it warns when Production wasn't created.
- **Dashboard**: `https://vercel.com/<team-slug>/<project-slug>/stores/postgres`.
- **Vercel MCP**: `create_postgres_database` (see [Vercel MCP](#vercel-mcp)).

Pass `--project <name>` (`-p`) to act on a project other than the linked one.

## Connect from code

Deployments get `PGHOST`, `PGPORT`, `PGUSER`, `PGDATABASE`, `PGSSLMODE` and `PGSSLNEGOTIATION`. `pg` and `asyncpg` read them automatically, so don't hardcode connection settings or build a connection string. The password is the project's OIDC token: pass it as a **callback** so each new connection gets a fresh token.

Node.js 20+:

```bash
npm install pg @vercel/oidc
```

```ts
import { Pool } from 'pg';
import { getVercelOidcToken } from '@vercel/oidc';

export const pool = new Pool({ password: getVercelOidcToken });

export async function GET() {
  const { rows } = await pool.query('SELECT 1 AS value');
  return Response.json(rows[0]);
}
```

Python 3.12+:

```bash
uv add asyncpg vercel
```

```python
import asyncpg
from vercel.oidc.aio import get_vercel_oidc_token

async def query():
    connection = await asyncpg.connect(password=get_vercel_oidc_token)
    try:
        return await connection.fetchval("SELECT 1 AS value")
    finally:
        await connection.close()
```

Drizzle (`drizzle-orm/node-postgres`) and Kysely (`PostgresDialect`) take the same `pg` pool: `drizzle({ client: pool })`, `new PostgresDialect({ pool })`.

Rules:

- Never hardcode the token or log it. In runtime code, pass `getVercelOidcToken` as the password callback instead of a fixed string: each new connection then gets a valid token, so a long-running pool keeps connecting.
- `getVercelOidcToken()` returns a token from the environment or request, so can be used at module load, build time, or during a request.
- Vercel closes each connection after **30 minutes**, and connections idle in a transaction after **5 minutes**. Let the pool reconnect, and keep transactions short.
- If a query fails with `database is being created; retry the connection`, the database is still being created on first use. Retry after a few seconds.

## Local development

Once the project has a database, `vercel env pull` writes the `PG*` variables and `VERCEL_OIDC_TOKEN` to `.env.local`. `vercel dev` and framework dev servers such as `next dev` then connect to the **Preview** database with the same code. In development, `getVercelOidcToken()` refreshes an expired token using the linked project, so long-running dev servers keep working.

If the database was created after the last pull, run `vercel env pull` again.

## Migrations

Use your existing migration tool. Its config gets the password from `@vercel/oidc` and the connection settings from the `PG*` variables, which can be loaded from `.env.local` locally and the build environment provides on Vercel.

- **Preview**: run migrations from your machine. Local tokens reach the Preview database.
- **Production**: local tokens can't connect to the Production database, so run migrations during the production deployment's build, before the app build:

```json
{
  "scripts": {
    "build": "drizzle-kit migrate && next build"
  }
}
```

Use `prisma migrate deploy && next build` for Prisma. Preview deployments run the same build command against the shared Preview database.

**drizzle-kit 1.0 (RC) or later** supports top-level await in `drizzle.config.ts`. It does not read `PG*` on its own: pass `host` and `database`.

```bash
npm install -D drizzle-kit dotenv
```

```ts
// drizzle.config.ts
import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';
import { getVercelOidcToken } from '@vercel/oidc';

config({ path: '.env.local', quiet: true });

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    host: process.env.PGHOST!,
    port: Number(process.env.PGPORT ?? 5432),
    user: process.env.PGUSER,
    database: process.env.PGDATABASE!,
    password: await getVercelOidcToken(),
    ssl: 'verify-full',
  },
});
```

**drizzle-kit 0.31** fails on top-level await (`Top-level await is currently not supported with the "cjs" output format`) and rejects an async config. Use the same config with `password: process.env.VERCEL_OIDC_TOKEN`, and locally run `vercel env pull` again when the token expires.

**Prisma 7** supports top-level await in `prisma.config.ts`. It takes only a URL and doesn't read `PG*`, so build the URL from them. Use `sslmode=require&sslaccept=strict`: Prisma 7 ignores `sslmode=verify-full` and, by default, doesn't verify the server certificate.

```ts
// prisma.config.ts
import { config } from 'dotenv';
import { defineConfig } from 'prisma/config';
import { getVercelOidcToken } from '@vercel/oidc';

config({ path: '.env.local', quiet: true });

const password = encodeURIComponent(await getVercelOidcToken());
const { PGUSER, PGHOST, PGPORT = '5432', PGDATABASE } = process.env;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: `postgresql://${PGUSER}:${password}@${PGHOST}:${PGPORT}/${PGDATABASE}?sslmode=require&sslaccept=strict`,
  },
});
```

For the Prisma Client at runtime, don't use this URL: pass the `pg` pool from [Connect from code](#connect-from-code) to the driver adapter, `new PrismaClient({ adapter: new PrismaPg(pool) })` with `PrismaPg` from `@prisma/adapter-pg`.

**Prisma 8** connects through `pg`, so `db.connection` needs only the token and reads the rest from `PG*`, including `PGSSLMODE`:

```ts
db: { connection: `postgresql://:${encodeURIComponent(await getVercelOidcToken())}@/` },
```

## Run SQL

`vercel postgres psql` (shortcut: `vercel psql`) runs `psql` connected to the linked project's **Preview** database. It fills in the host, user, password and database and signs in with a short-lived development token:

```bash
vercel postgres psql                          # interactive shell
vercel postgres psql -- -c 'select now()'     # one query
vercel postgres psql -- -f schema.sql         # run a SQL file
vercel postgres psql --project my-app -- -f schema.sql
```

- Options for `psql` go after `--`. Options that set the host, port, user, password or database are ignored with a warning, as are the same settings in a connection string or `PG*` environment variables.
- If the project has no database, it asks before creating one. Non-interactive runs, including agents, must pass `--yes`.
- It needs `psql` 16 or later to check the server certificate against the system's trusted roots, or `PGSSLROOTCERT` set to a CA bundle.
- The token is not renewed. After it expires, a dropped connection or `\connect` fails: quit and run the command again.

## Check status

```bash
vercel postgres list                      # Production and Preview databases
vercel postgres list -e preview --json
vercel postgres inspect                   # the Preview database
vercel postgres inspect -e production
vercel postgres inspect vdb_XXXXXXXXXXXXXXXX
```

`list` (`ls`) is the default subcommand and supports `--limit` (`-n`) and `--next`. `inspect` picks a database by `vdb_…` ID or `--environment` (default `preview`; don't pass both), and ends with the `psql` command that connects to it. Every command except `psql` supports `--json`, and agents get JSON automatically in non-interactive runs. Errors in JSON carry a `reason` and a `next` command to run.

Database statuses: `creating` (wait), `ready` (connect), and `error`, `freezing`, `frozen` and `restoring` (not ready). `psql` can only connect to a `ready` database.

**Idle Hobby databases are frozen.** The next connection to a `frozen` database thaws it, so that first connection takes longer than usual. Keep connection timeouts generous and retry instead of treating the delay as an outage.

## Vercel MCP

The Vercel MCP server has two tools that manage databases without the CLI:

| Tool | What it does |
| --- | --- |
| `create_postgres_database` | Creates the Production and Preview databases together and returns existing ones unchanged. Requires permission to deploy to Production. Does not wait for `ready`. |
| `inspect_postgres_database` | Lists the project's databases with `id`, `environment`, `status`, `region`, `createdAt`. Optional `environment`: `production` or `preview`. Returns an empty `databases` array when none match. |

Both take an explicit `teamId` (a `team_…` ID, not the slug) and `projectId` (ID or name); they never use a local project link. After a create, poll `inspect_postgres_database` until each database is `ready`, and inspect before retrying a create whose result is uncertain. Neither tool runs SQL or reads tables: use `vercel postgres psql` for SQL.

## Region

Databases run in `iad1` (Washington, D.C., USA). Deploy functions that use the database in or near `iad1`.
