# Getting Started

## Install

Use the project's pinned CLI when one exists. To update an existing installation, see [Upgrading](#upgrading).

To install the standalone CLI on macOS or Linux (x64 or arm64), use Bash, curl, and tar. The installer can update your shell startup file or links in `~/.local/bin`.

```bash
curl -fsSL https://vercel.com/setup.sh | bash
```

Open a new login shell. Check the command you plan to use. For `vc`, substitute `vc` for `vercel` in both checks.

```bash
vercel --version
vercel upgrade --dry-run --json
```

For the standalone CLI, confirm that `installationType` is `"installer"`. If you still see `"global"`, an old version, or `unsupported_install`, run `vercel doctor` and `type -a vercel vc`. Put the installer's `bin` directory first on `PATH` and repeat the checks. Keep the other installation until you verify the switch. On macOS, the default directory is `~/Library/Application Support/com.vercel.cli/bin`. On Linux, it is `~/.local/share/com.vercel.cli/bin`. Use the installer's path if `VERCEL_INSTALL_DIR` or `XDG_DATA_HOME` is set.

For a new installation on Windows or without the required tools, use `npm i -g vercel@latest` with Node.js 22 or later.

## Upgrading

Keep the current installation method for routine upgrades. Run `vercel upgrade --dry-run --json` to check which copy runs.

- If `installationType` is `"installer"`, run `vercel upgrade`.
- If a package manager installed the CLI globally, use that manager to update it. Only [switch to the standalone CLI](#install) if the user explicitly asks to change the installation method.
- For a project dependency or an `npx` command, follow the project's version policy. Installing a global CLI does not update a project dependency.
- If you see `unsupported_install`, run `vercel doctor` to identify the active copy before you change anything.

## First-Time Setup

If the user already asked you to set up Vercel, continue with their guide. Skip the onboarding offer. Otherwise, if the CLI offers onboarding, ask the user if they want to onboard to Vercel. If they agree, follow the [Vercel agent setup guide](https://vercel.com/get-started.md). Only link a project if the user asks for project work.

1. **Authenticate** - `vercel login` opens a browser/device flow. For CI, use the `VERCEL_TOKEN` environment variable instead. Wait for deliberate user completion when a browser flow starts.
2. **Link your project** - `vercel link` for a working-directory project or `vercel link --repo` for repository directory mappings. Both create files under `.vercel/`.
3. **Verify the target** - from the intended working directory, run `vercel project inspect --non-interactive` and confirm its owner and project. Stop on `link_required` or a mismatch rather than linking automatically. `vercel whoami --format json` identifies the authenticated user and effective team, not the linked project.
4. **Pull local data** - `vercel pull` writes project settings and environment data under `.vercel/`, including `.vercel/.env.<environment>.local`. Use `vercel env pull` to write `.env.local` or another file that is already excluded from source control.
5. **Dev or deploy** - `vercel dev` starts a local server; `vercel --prod` deploys to production.

## Project Linking

Project resolution starts from the command's working directory:

- **`<cwd>/.vercel/project.json`**: This exact working-directory link takes precedence. A root single-project link is not generally inherited by arbitrary subdirectories.
- **`<repo-root>/.vercel/repo.json`**: The deepest configured directory containing the working directory wins.
- **No matching repo directory**: Interactive repo resolution prompts. Non-interactive repo resolution currently selects the sole configured repo project or remains unresolved when multiple projects exist. Commands that set up projects may then enter a linking flow.

An app subdirectory only identifies a project when the repo mapping covers it. Verify the result with `vercel project inspect --non-interactive` before operating on the project.

Read-only inspection can trigger login or team SAML re-authentication, open a browser/device flow, and wait for approval. Ask the user to complete the flow before retrying or continuing.
