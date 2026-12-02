# Vercel CI test recipes

Complete setups from the [Vercel CI guides](https://vercel.com/docs/ci/guides). Each assumes Vercel CI is already enabled for the repository.

## End-to-end tests against the commit's deployment (Playwright)

From [Running end-to-end tests](https://vercel.com/docs/ci/guides/end-to-end-tests). Assumes a web app at `apps/web` named `web`, a Vercel project connected to the repository with root directory `apps/web`, and `@playwright/test` in the app's `devDependencies`.

`apps/web/turbo.json`:

```json
{
  "extends": ["//"],
  "tasks": {
    "e2e:ci": {
      "dependsOn": ["web#deployment"],
      "tags": ["ci", "ci:cpus:8", "ci:oidc:deployments"],
      "passThroughEnv": ["VERCEL_DEPLOYMENT_URLS"]
    }
  }
}
```

- `web#deployment` waits for the `web` deployment of the same commit.
- `ci:oidc:deployments` authenticates requests to it, so tests pass Deployment Protection.
- `ci:cpus:8` gives the browser more than the default 2 CPUs.

Read the base URL in `playwright.config.ts`, falling back to the local dev server:

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
  },
});
```

Chromium doesn't read `SSL_CERT_FILE`, so it rejects Vercel CI's certificate authority until the CA is imported into its certificate database. `scripts/trust-ci-ca.sh`:

```bash
#!/bin/sh
set -eu

bundle=${SSL_CERT_FILE:?SSL_CERT_FILE must point to the Vercel CI CA bundle}

apt-get update -qq
apt-get install -y -qq libnss3-tools >/dev/null

mkdir -p /tmp/ci-ca /root/.pki/nssdb
awk '/-----BEGIN CERTIFICATE-----/ { n += 1; out = sprintf("/tmp/ci-ca/%03d.crt", n) }
 out { print > out }
 /-----END CERTIFICATE-----/ { close(out); out = "" }' "$bundle"

certutil -N -d sql:/root/.pki/nssdb --empty-password
for cert in /tmp/ci-ca/*.crt; do
  certutil -A -d sql:/root/.pki/nssdb -n "$(basename "$cert")" -t C,, -i "$cert"
done

exec "$@"
```

This configures Chromium only; Firefox and WebKit need extra setup.

Run Playwright in the image matching the installed version. `scripts/e2e-ci.sh`:

```bash
#!/bin/sh
set -eu

host=$(node -p 'JSON.parse(process.env.VERCEL_DEPLOYMENT_URLS).web')
version=$(node -p 'require("@playwright/test/package.json").version')
repo=$(git rev-parse --show-toplevel)

exec vercel-ci-docker-run --rm --init --ipc=host --user root \
  --volume "$repo:$repo" \
  --workdir "$PWD" \
  --env CI \
  --env "BASE_URL=https://$host" \
  "mcr.microsoft.com/playwright:v$version" \
  sh scripts/trust-ci-ca.sh ./node_modules/.bin/playwright test
```

- `.web` is the app's package name; `VERCEL_DEPLOYMENT_URLS` holds hostnames without a protocol, so the script adds `https://`.
- The container doesn't inherit the task's environment, so pass `BASE_URL` and `CI` explicitly.
- `vercel-ci-docker-run` adds the CA bundle; `--ipc=host` gives Chromium enough shared memory.

Add `"e2e:ci": "sh scripts/e2e-ci.sh"` to the app's `package.json` scripts and push.

## Integration tests with Postgres

From [Running integration tests with a database](https://vercel.com/docs/ci/guides/integration-tests). Turborepo's `with` key starts the database next to the tests in the same compute instance and stops it when they finish.

`packages/db/package.json` (package `db`):

```json
{
  "name": "db",
  "private": true,
  "scripts": {
    "postgres": "docker run --rm --name ci-postgres -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:17"
  }
}
```

`packages/db/turbo.json`. The task never exits on its own, so it is persistent and must not be tagged `ci`:

```json
{
  "extends": ["//"],
  "tasks": {
    "postgres": {
      "persistent": true,
      "cache": false
    }
  }
}
```

`apps/api/turbo.json` (package `api`):

```json
{
  "extends": ["//"],
  "tasks": {
    "test:integration": {
      "with": ["db#postgres"],
      "tags": ["ci", "ci:cpus:4"]
    }
  }
}
```

`ci:cpus:4` because the database and tests share the instance. Wait for Postgres before testing. `apps/api/scripts/wait-for-postgres.sh`:

```bash
#!/bin/sh
set -eu

for _ in $(seq 1 120); do
  if docker exec ci-postgres pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then
    exit 0
  fi
  sleep 1
done

echo "Postgres didn't start within 120 seconds." >&2
exit 1
```

`-h 127.0.0.1` checks the TCP port the tests use; without it `pg_isready` can report ready while the image is still initializing.

`apps/api/package.json`:

```json
{
  "name": "api",
  "type": "module",
  "scripts": {
    "test:integration": "sh scripts/wait-for-postgres.sh && DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres node --test"
  }
}
```

Run the same task locally (with Docker) using `turbo run api#test:integration`.
