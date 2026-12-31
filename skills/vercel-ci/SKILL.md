---
name: vercel-ci
description: "Vercel CI guidance: run the Turborepo tasks tagged `ci` in turbo.json on every git push to GitHub, with affected-task selection, Vercel Remote Cache, and per-task compute. Covers enabling a repository with `vercel ci enable`, choosing and tagging tasks, the `ci` key in vercel.json (bootstrapping, install command, constants), CI environment variables, images and Docker, testing against deployments with OIDC, reading runs and logs with `vercel ci` or Vercel MCP, and migrating from GitHub Actions. Use when setting up, configuring, debugging, or moving checks to Vercel CI. For deploying from GitHub Actions or other CI providers, use `deployments-cicd`."
summary: "Vercel CI (beta) runs Turborepo tasks tagged `\"tags\": [\"ci\"]` in turbo.json on each `git push` to GitHub: only affected, uncached tasks run, each in its own compute (2 CPUs / 4 GB default, `ci:cpus:<n>` up to 32), and results post as a GitHub check. Needs Turborepo 2.11.7+ and Vercel CLI 64.3.1+. Run `vercel ci enable` before pushing the setup branch. Inspect runs with `vercel ci ls`, `vercel ci inspect --wait`, `vercel ci logs --failed`."
metadata:
  priority: 6
  docs:
    - "https://vercel.com/docs/ci"
    - "https://vercel.com/docs/ci/configuration"
    - "https://vercel.com/docs/ci/environment-variables"
    - "https://vercel.com/docs/ci/image"
    - "https://vercel.com/docs/ci/pricing"
    - "https://vercel.com/docs/cli/ci"
    - "https://vercel.com/kb/guide/github-actions-to-vercel-ci"
  sitemap: "https://vercel.com/sitemap.xml"
  pathPatterns:
    - 'turbo.json'
    - 'vercel.json'
  bashPatterns:
    - '\b(vercel|vc)\s+ci\b'
    - '\bskills\s+(use|add)\s+vercel/ci\b'
  promptSignals:
    phrases:
      - "vercel ci"
      - "vc ci"
      - "vercel-ci"
      - "ci tag"
      - "\"ci\" tag"
      - "ci:cpus"
      - "ci:os"
      - "ci:oidc"
      - "ci on vercel"
      - "ci in vercel"
    allOf:
      - [github actions, vercel, move]
      - [github actions, vercel, migrate]
      - [github actions, vercel, switch]
      - [github actions, vercel, replace]
      - ["instead of github actions", vercel]
      - [" ci ", vercel, fail]
      - [" ci ", vercel, check]
      - [turborepo, tasks, every push]
      - [turbo.json, tags]
    anyOf:
      - "turborepo"
      - "turbo.json"
      - "remote cache"
      - "github actions"
      - "vercel"
      - "affected"
      - "check"
      - "fail"
      - "jobs"
    noneOf:
      - "vercel ci/cd"
    minScore: 6
retrieval:
  aliases:
    - vercel ci
    - vc ci
    - ci tags
    - turborepo ci
  intents:
    - set up vercel ci
    - run ci on vercel
    - run turborepo tasks in ci
    - migrate from github actions to vercel ci
    - debug a failed vercel ci run
    - read vercel ci logs
    - give a ci task more cpu or memory
  entities:
    - Vercel CI
    - vercel ci enable
    - vercel ci inspect
    - vercel ci logs
    - ci:cpus
    - ci:os
    - ci:oidc:deployments
    - VERCEL_DEPLOYMENT_URLS
    - vercel-ci-docker-run
---

# Vercel CI

You are an expert in [Vercel CI](https://vercel.com/docs/ci), which runs a repository's checks on Vercel on every `git push`. Vercel CI is in **beta**; features and configuration may change. Read the docs before relying on a detail that isn't here.

There is no workflow YAML. Vercel CI reads `turbo.json`, so the Turborepo task graph is the CI configuration:

1. On each `git push`, Turborepo selects the tasks tagged `"tags": ["ci"]`, plus the tasks they depend on.
2. Vercel Remote Cache restores tasks that already ran, and tasks your change doesn't affect are skipped.
3. Each remaining task runs in dependency order, in its own compute instance. Independent tasks run in parallel; you don't configure concurrency.
4. Dependencies are installed once per run (bootstrapping), and every task starts from a snapshot of that install.
5. Results post back to GitHub (or Entire or Origin) as a check. If any task fails, the Vercel CI check fails.

Remote Cache is on with zero configuration, so CI needs no `TURBO_TOKEN` or `TURBO_TEAM`.

## Requirements and limits

- **GitHub**, or an [Entire](https://vercel.com/changelog/vercel-now-supports-git-repositories-hosted-on-entire) or [Origin](https://vercel.com/docs/git/vercel-for-origin) repository connected to a Vercel project; triggered only by `git push`. Public and private GitHub repositories are supported. Fork pull requests don't run automatically: a team member approves each attempt from the link in the pull request's Vercel CI check ([changelog](https://vercel.com/changelog/vercel-ci-now-supports-public-github-repositories)).
- **Turborepo 2.11.7 or later.** Older versions reject task-level `tags` with `Found an unknown key`. Repositories without Turborepo need `turbo.json` and the `turbo` package; single-package repositories work too.
- **Vercel CLI 64.3.1 or later** for `vercel ci enable`; 68.3.0 or later for every `vercel ci` subcommand, including `disable` and `env`.
- **Linux only** (Amazon Linux 2023 by default, or Ubuntu 24.04), `x86_64`, Node.js 24. Keep macOS and Windows jobs in another CI.
- The repository must not be connected to projects on more than one Vercel team. A linked Vercel project is [no longer required](https://vercel.com/changelog/vercel-ci-no-longer-requires-a-linked-vercel-project) when the Vercel GitHub App can access the repository, your GitHub account is connected to Vercel, and you have write or admin permission on the repository. Tasks that test against a deployment still need a connected project.

## Set up a repository

The order matters: **enable Vercel CI before you push the setup branch.** A run starts on push, so a push made before enabling produces no run.

1. **Confirm it's a GitHub repository**, or an Entire or Origin repository connected to a Vercel project. If it's none of these, stop and explain why. For an Entire repository, `vercel ci enable` needs Vercel CLI 69.1.0 or later; for an Origin repository, 69.5.0 or later.
2. **Check Turborepo.** If `turbo` is missing, add `turbo.json` and the `turbo` package. If it's below 2.11.7, upgrade only to what Vercel CI needs, with the package manager so the lockfile regenerates. Never hand-edit a lockfile.
3. **Choose tasks** (see below), tag them, and run them locally with `turbo run <task>` to confirm they pass.
4. **Enable Vercel CI** from a local clone:

   ```bash
   vercel ci enable
   vercel ci enable --remote origin --scope your-team   # several remotes, another team, or non-interactive
   ```

   Running it again is safe. `--remote` is required with multiple remotes in `--json` or `--non-interactive` mode.

5. **Push the branch and open a pull request.** List the tasks you selected and the ones you left out, with reasons.
6. **Watch the first run** with `vercel ci inspect --wait`. If it fails, read the logs with `vercel ci logs --failed` and explain the cause. Fix it in the pull request only when setup caused it, such as a missing tag or `env` declaration; report other failures, such as a bug in the code under test.

The documented agent prompt for an end-to-end setup pull request uses the official setup skill: `npx skills use vercel/ci@setup`.

### Choose tasks

- Start with lint, typecheck, format checks, and unit tests that need no secrets, databases, browsers, or deployments. Add builds, integration tests, and end-to-end tests once the first pass runs cleanly.
- Select a task unless there's evidence it needs secrets, a deployment, or a running service. When unsure, select it and say so.
- Select a build only when the existing CI already runs it without secrets. Builds often read environment variables that `turbo.json` doesn't declare, and Turborepo's Strict Mode removes them.
- Decide per package. A shared task can qualify in one package and not another.
- **Never tag a persistent task** (`"persistent": true`, such as a dev server). It never exits, so the run never finishes. Use a short task that starts the service, checks it, and exits, or start the service next to the test with Turborepo's `with` key.
- A command that isn't a Turborepo task has to become a `package.json` script and a task in `turbo.json` before Vercel CI can run it.

## Configure tasks in turbo.json

Tag a task in the root `turbo.json` to run it for every package:

```json
{
  "$schema": "https://turborepo.dev/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", "!.next/cache/**"]
    },
    "lint": {
      "tags": ["ci"]
    },
    "typecheck": {
      "dependsOn": ["^build"],
      "tags": ["ci"]
    },
    "test": {
      "dependsOn": ["build"],
      "tags": ["ci"]
    }
  }
}
```

`build` has no `ci` tag, so it runs only when a tagged task depends on it. Tag it too if you want a build check for packages that no tagged task depends on.

| Tag | Effect |
| --- | --- |
| `ci` | Run the task, and its dependencies, in Vercel CI. Selectors are `package#task`, such as `web#test`. |
| `!ci` | Exclude the task. Wins over `ci`. A `!ci` task still runs when a CI task depends on it. |
| `ci:cpus:<n>` | 1 CPU or an even number from 2 to 32, with 2 GB of memory per CPU. Default is 2 CPUs and 4 GB. |
| `ci:os:ubuntu` / `ci:os:amazonlinux` | Task image. Default is Amazon Linux. Only one `ci:os` tag per task. |
| `ci:oidc:deployments` | Authenticate requests to the task's own deployment (see below). |
| `ci:oidc:project:<prj_id>` | Also send the token to that project's production deployment (up to five). |
| `ci:oidc:none` | Turn OIDC off for the task. |

### Per-package tags

Tag or exclude a task for one package in its Package Configuration (`extends: ["//"]`). Package-level `tags` **replace** the inherited array, so start it with `$TURBO_EXTENDS$` to keep the root `ci` tag when you only add a size or image:

```json
{
  "extends": ["//"],
  "tasks": {
    "test": {
      "tags": ["$TURBO_EXTENDS$", "ci:cpus:16"]
    }
  }
}
```

Put `"tags": ["!ci"]` on a package's task to opt it out of a root-level CI task. A top-level `"tags": ["ci:os:ubuntu"]` in a Package Configuration sets the default image for every task in that package.

### Environment variables reach tasks only when declared

Turborepo's Strict Mode removes every variable `turbo.json` doesn't list. Add the variables a task reads to its `env` (part of the cache hash) or `passThroughEnv` (not hashed), or to `globalEnv` / `globalPassThroughEnv`. This is the most common reason a task sees `undefined`.

## Configure the run in vercel.json

The `ci` key in the repository's root `vercel.json` configures bootstrapping and per-task constants. When you set `ci.bootstrapping`, `ci.bootstrapping.installEnv` is required, even if empty. An invalid `ci` configuration is ignored.

```json filename="vercel.json"
{
  "ci": {
    "bootstrapping": {
      "installCommand": "pnpm install --frozen-lockfile && sh scripts/install-ci-tools.sh",
      "installEnv": {
        "NODE_OPTIONS": {
          "constant": {
            "value": "--max-old-space-size=4096"
          }
        }
      },
      "resources": {
        "vcpus": 16
      }
    },
    "tasks": [
      {
        "name": "web#test",
        "env": {
          "TEST_RETRIES": {
            "constant": {
              "value": "2"
            }
          }
        }
      }
    ]
  }
}
```

- `resources.vcpus` (1 or an even number from 2 to 32, 2 GB per CPU) sizes only dependency installation, which defaults to 4 CPUs and 8 GB.
- `installCommand` **replaces** the default install, so it must install dependencies too. It runs on a separate Amazon Linux instance, and only files written inside the repository directory reach tasks. Tools installed with `dnf` or `apt-get`, or into the home directory, don't. Download extra tools into a gitignored directory such as `.bin`. Check the [pre-installed software](https://vercel.com/docs/ci/image) first: Node.js 24, Git, build tools, Docker, `jq`, and `curl` are already there.
- `installEnv` values reach the install command directly. `ci.tasks[].env` applies to a task name or a `package#task` selector, and the task still needs the variable in its `turbo.json` `env`.

## Secrets and variables

| Value | Where it goes |
| --- | --- |
| Secret for one repository | Repository CI environment variable in the dashboard, with **Secret** selected (write-only), or `vercel ci env add <NAME>` (secret by default) |
| Value shared across repositories | Shared Environment Variable that includes **Preview** and is linked under **Link to CI** |
| Non-secret constant | `ci` in `vercel.json` (overrides a linked shared variable with the same key) |
| Private npm registry auth | Repository CI variable `NPM_RC` containing the full `.npmrc`; written to `$HOME/.npmrc` only during install |

New variables apply to **later** runs, so push a new commit after adding one. Never commit secrets to `vercel.json`.

## Test against the commit's deployment

A task can wait for the Vercel deployment of the same commit and call it, even behind Deployment Protection:

```json
{
  "extends": ["//"],
  "tasks": {
    "test:e2e": {
      "dependsOn": ["web#deployment"],
      "tags": ["ci", "ci:oidc:deployments"],
      "passThroughEnv": ["VERCEL_DEPLOYMENT_URLS"]
    }
  }
}
```

- `web#deployment` resolves to the one connected Vercel project whose root directory is the `web` package's directory. You don't need a `deployment` task in `turbo.json`. If that package's `package.json` has a `deployment` script, Vercel CI runs the script instead of waiting for the deployment, so rename it.
- A task with `ci:oidc:deployments` must depend on its own package's deployment.
- `VERCEL_DEPLOYMENT_URLS` and `VERCEL_DEPLOYMENT_TARGETS` are JSON objects keyed by package name. URLs are hostnames without `https://`.
- Vercel CI adds the OIDC token (`x-vercel-trusted-oidc-idp-token`) only to requests for that deployment hostname, not to aliases or custom domains. The token isn't in an environment variable. Deployments from another repository need a Trusted Sources rule for Vercel CI.

To hold production promotion until CI tasks pass, add Vercel CI in the project's [Deployment Checks](https://vercel.com/docs/deployment-checks#vercel-ci) settings (**Deployment** or **Filtered Tasks**).

For a Playwright example and a Postgres integration test, see [references/test-recipes.md](references/test-recipes.md).

## Docker in tasks

Both images include Docker, and Vercel CI starts the daemon before the task runs. Vercel CI uses its own certificate authority, so HTTPS from a plain `docker run` container can fail with certificate errors. Use `vercel-ci-docker-run`, which takes the same arguments and mounts the CA bundle. It doesn't cover `docker build` or Docker Compose.

## Inspect runs and logs

From a checkout whose remote points at the enabled repository. Without a run ID, `inspect`, `logs`, and `rerun` use the current commit:

```bash
vercel ci ls                                     # runs on the current branch
vercel ci ls --all-branches --status failed      # failed runs everywhere
vercel ci inspect --wait                         # wait up to 10 min; exit 1 on failure
vercel ci logs --failed                          # logs for failed tasks
vercel ci logs --task 'web#test' --level error   # one task's errors
vercel ci grep ECONNRESET --runs 50              # search recent runs (flaky tests)
vercel ci rerun --wait                           # new attempt of a failed run
vercel ci disable                                # turn Vercel CI off for the repository
```

Every subcommand accepts `--json`. Pass `--scope <team>` when the CLI's current team doesn't own the runs. Runs are created asynchronously, so if `inspect` finds no run right after a push, retry shortly. Stopping `--wait` or `--follow` doesn't cancel the run.

With Vercel MCP, use `list_vercel_ci_invocations` (filter by `repository`, `branchName`, `status`, `conclusion`), `get_vercel_ci_invocation_tree` (jobs and tasks of a run), `get_vercel_ci_task_logs`, and `retry_vercel_ci_invocation`. After a retry, check the new attempt before treating the run as passed. Runs also appear in the dashboard's **CI** tab and behind the check in the GitHub merge box.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No run after a push | Vercel CI was enabled after the push. Push again. |
| Expected task didn't run | It wasn't affected, was restored from cache, or lost its `ci` tag to a package-level `tags` override or a `!ci`. Check the task name matches the `package.json` script, then inspect the run's task tree. |
| Task reads `undefined` | Declare it in `env` / `passThroughEnv`. Push a new commit after adding a CI variable. Shared variables need **Preview** and **Link to CI**. A `vercel.json` constant with the same key wins. |
| Out of memory | Memory is 2 GB per CPU. Add `ci:cpus:4` (8 GB) or more. For install, raise `ci.bootstrapping.resources.vcpus`. |
| `Found an unknown key tags` | Upgrade `turbo` to 2.11.7 or later. |
| Private package install fails | Add the `NPM_RC` repository CI variable. |
| Certificate errors in a container | Use `vercel-ci-docker-run` instead of `docker run`. |
| `vercel ci enable` fails | CLI 64.3.1+. `Couldn't find ... connected to a project on this team`: pass the owning team with `--scope`, or connect the repository with `vercel git connect`. `connected to projects on more than one team`: disconnect all but one team. `You don't have permission`: ask a team member who has it. |

## Migrate from GitHub Actions

Move Turborepo checks in passes, run both pipelines side by side, then make the Vercel CI check required and delete the migrated jobs. Keep jobs that deploy, publish, run on a schedule, react to issues or labels, or need macOS or Windows. See [references/github-actions-migration.md](references/github-actions-migration.md).

## Pricing

Vercel CI bills CPU minutes (CPUs × run time per instance, rounded up to the second): bootstrapping (4 CPUs by default) plus each task that runs (2 CPUs by default). Cached and skipped tasks cost nothing. Hobby includes 200 CPU minutes per month, Pro is $0.0035 per CPU minute, and Enterprise is custom. See [Vercel CI pricing](https://vercel.com/docs/ci/pricing).

## Official Documentation

- [Vercel CI](https://vercel.com/docs/ci)
- [Configuration reference](https://vercel.com/docs/ci/configuration)
- [Environment variables](https://vercel.com/docs/ci/environment-variables)
- [Images](https://vercel.com/docs/ci/image)
- [Guides](https://vercel.com/docs/ci/guides)
- [`vercel ci` CLI](https://vercel.com/docs/cli/ci)
- [Vercel MCP CI tools](https://vercel.com/docs/agent-resources/vercel-mcp/tools/vercel-ci)
- [Migrate from GitHub Actions to Vercel CI](https://vercel.com/kb/guide/github-actions-to-vercel-ci)
