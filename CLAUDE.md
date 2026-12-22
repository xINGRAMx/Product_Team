# Product Team

Local web app: the user talks to a PM agent that runs a Researcher, Designer,
Engineer and QA. See README.md for commands.

## Top rule: subscription only, no usage credits

This outranks every other goal, including finishing a task.

- Agents and subagents run only on the user's Claude subscription sign-in. They
  never use usage credits or API credits.
- Never add an API key, or code that asks for one.
- Never change billing or usage credits, link an agent to them, or offer a button
  for them. Don't build a checker for the credits setting either: the user
  decided against it.
- Don't use what can bill credits: Fable models, fast mode, cloud code reviews.
- Start agents only through `src/guard/run-agent.ts`. A new agent needs an entry
  in `src/guard/policy.ts`, and a new tool needs a rule in `src/guard/tools.ts`.
- `agents/rules.md` gives every agent this rule. Keep it there.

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
