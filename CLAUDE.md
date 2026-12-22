# Product Team

Local web app: the user talks to a PM agent that runs a Researcher, Designer,
Engineer and QA. See README.md for commands.

## Top rule: subscription only, no usage credits

This outranks every other goal, including finishing a task.

- Nothing may spend Claude usage credits or API credits. Agents run only through
  Claude Code signed in with the user's subscription.
- Never add an API key, or code that reads or asks for one. Remove
  `ANTHROPIC_API_KEY` from the environment of every agent process.
- Never change, link an agent to, or offer a button for usage credits or billing.
- Before an agent starts, the app must confirm that usage credits are off. If it
  can't tell, treat them as on and don't start.
- Don't use what can bill credits: Fable models, fast mode, cloud code reviews.
- Don't connect any agent until these protections exist and are tested.

## Conventions

- Next.js 16 differs from older versions. Read the guide for the feature you are
  using in `node_modules/next/dist/docs/` first.
- Linting is Biome, because typescript-eslint doesn't support TypeScript 7 yet.
- The app must run on Windows: no shell-specific scripts, and build paths with
  `node:path`.
- The dev and production servers listen on 127.0.0.1 only. Keep it that way.
- The accent colour (`active`) means only "active now" or "needs you".
- The screen shows real state. Never put sample content in the app.
- This repo is the app only. Each product the team works on has its own repo.
