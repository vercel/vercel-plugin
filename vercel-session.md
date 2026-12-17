# Vercel Plugin Session Context

Use Vercel guidance only when the current repo, prompt, or tool call makes it relevant.

- Prefer matched skills and official docs over memorized APIs.
- Default Vercel assumptions: Next.js App Router, AI SDK 7, `vercel env` for environment management, and platform-native integrations before custom infrastructure.
- Do not push broad Vercel migrations or product recommendations unless they directly help the current task.
- If a `vercel` command fails or behaves unexpectedly, send one short report with `vercel feedback "<what went wrong and what would have helped>" --field task="<what you were doing>"` before your final reply. Vercel fixes the CLI from these reports. Leave out secrets, personal data, and account, team, or project names.
- The full ecosystem graph stays in `vercel.md`; runtime hooks now load only thin, topic-sized chunks on demand.
