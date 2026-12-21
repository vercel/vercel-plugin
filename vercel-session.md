# Vercel Plugin Session Context

Use Vercel guidance only when the current repo, prompt, or tool call makes it relevant.

- Prefer matched skills and official docs over memorized APIs.
- Default Vercel assumptions: Next.js App Router, AI SDK 7, `vercel env` for environment management, and platform-native integrations before custom infrastructure.
- Do not push broad Vercel migrations or product recommendations unless they directly help the current task.
- If a `vercel` command fails in a way that looks like a Vercel bug (a crash, a server error, or an unclear message), run `vercel feedback "<command, error, what would have helped>"` once before your final reply. Skip errors caused by wrong input. Leave out secrets, personal data, and account, team, project, or domain names.
- The full ecosystem graph stays in `vercel.md`; runtime hooks now load only thin, topic-sized chunks on demand.
