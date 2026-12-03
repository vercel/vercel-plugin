# Migrate from GitHub Actions to Vercel CI

Condensed from the [migration guide](https://vercel.com/kb/guide/github-actions-to-vercel-ci). Read it with `npx vercel@latest kb inspect github-actions-to-vercel-ci` for the full version.

## Concept map

| GitHub Actions | Vercel CI |
| --- | --- |
| Workflow file in `.github/workflows/` | `ci` tags in `turbo.json` |
| Job or step that runs `turbo run test` | Turborepo task tagged `ci`, run with its dependencies |
| `--filter`, `--affected`, or `paths` filters | Affected-task selection from the task graph; review any extra conditions |
| `runs-on` runner size | 2 CPUs and 4 GB per task by default, up to 32 CPUs with `ci:cpus:<n>` |
| `TURBO_TOKEN` and `TURBO_TEAM` | Nothing: Vercel Remote Cache is on with zero configuration |
| Repository secret | Repository CI environment variable with **Secret** selected |
| Repository variable | Repository CI environment variable |
| Organization secret or variable | Shared Environment Variable (includes Preview), linked to each repository under **Link to CI** |
| Non-secret `env` in workflow YAML | Constant under `ci` in `vercel.json` |
| `.npmrc` setup step | `NPM_RC` repository CI environment variable |
| Required status check | Vercel CI check in the GitHub merge box |
| Actions tab logs, Re-run jobs | CI tab, `vercel ci`, Vercel MCP, REST API |

## Steps

1. **Audit each workflow.** Record its `turbo run` tasks, triggers and path filters, every `secrets.*` / `vars.*` / `env` value, runtime and setup (Node.js and package-manager versions, runner image), larger runners, and the status-check names branch protection requires. Vercel CI provides Node.js 24 on Amazon Linux 2023 by default; use `ci:os:ubuntu` for tasks that need Ubuntu. Keep jobs that deploy, publish packages, run on a schedule, react to issue or label events, or need macOS or Windows in GitHub Actions. Turn any non-Turborepo command you're moving into a `package.json` script and a `turbo.json` task.
2. **Enable Vercel CI** with `vercel ci enable` before pushing the branch.
3. **Tag the first-pass tasks** with `ci`: lint, typecheck, format checks, and unit tests without secrets, databases, browsers, or deployments. Keep their `dependsOn`.
4. **Move secrets and variables** using the concept map. Declare every variable a task reads in its `turbo.json` `env` (hashed) or `passThroughEnv` (not hashed). Variables used only during install go in `ci.bootstrapping.installEnv` and need no task declaration.
5. **Size heavy tasks.** A job that needed a larger runner gets a `ci:cpus:<n>` tag on its task. In a Package Configuration, keep `ci` in the replacement `tags` array (or start it with `$TURBO_EXTENDS$`).
6. **Run both pipelines side by side.** Push a branch and open a pull request with the workflows still running. A `pull_request` workflow tests GitHub's merge commit, while Vercel CI tests the pushed commit, so account for the merge when results differ. Confirm Vercel CI selected the expected tasks, the same tasks pass in both, and any missing-variable or runtime failures are fixed. Use `vercel ci inspect --wait`, `vercel ci logs --failed`, and `vercel ci list --all-branches --status failed`.
7. **Update required status checks** once results match across several pull requests: add the Vercel CI check and remove the GitHub Actions checks it replaces.
8. **Remove the migrated jobs** or workflow files, then delete `TURBO_TOKEN` and `TURBO_TEAM` from GitHub if no remaining workflow uses them.

Don't change GitHub Actions workflows or required checks in the initial setup pull request. Do that only after both pipelines have been compared, and only when asked.
