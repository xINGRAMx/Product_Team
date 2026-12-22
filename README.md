# Product Team

A web app where you talk to one AI Product Manager, who runs a team of four
specialists: Researcher, Designer, Engineer and QA. It runs on your own computer.

**Where it stands:** you can talk to the PM, answer its key questions and have the
Researcher look things up. The Designer, Engineer and QA join later.

## Open the app

You need:

- [Node.js 26](https://nodejs.org/en/download)
- [Git](https://git-scm.com/downloads)
- [Claude Code](https://code.claude.com/docs/en/setup), signed in with your
  Claude subscription: run `claude` once in a terminal and choose the
  subscription, not a Console account

In a terminal:

```
git clone https://github.com/xINGRAMx/Product_Team
cd Product_Team
npm install
npm run dev
```

Then open <http://127.0.0.1:3000>. Press `Ctrl+C` in the terminal to stop it.
Only your own computer can reach the app.

To get a newer version later, stop the app, then run `git pull`, `npm install`
and `npm run dev`.

## Top rule: subscription only

The team runs only on the user's Claude subscription. No agent may use usage
credits or API credits, or change billing. This outranks every other goal.

- Every agent gets the rule in its instructions, in `agents/rules.md`.
- API keys never reach an agent, and a run is refused before anything is sent if
  Claude Code is set up with one.
- Only the chosen Opus and Haiku models can run, never Fable models or fast mode.
- Agents can't open Claude account or billing pages. They have no terminal and
  read only the current product's folder.

The app doesn't read the account's usage credits setting. Keeping that off is up
to the user.

## How the team works

- `agents/` holds each agent's instructions in plain text.
- `src/guard/` is the only place that starts an agent, with the rules above.
- `src/team/` runs the agents one at a time and passes work between them.

One request can use only so much of the plan: at the cap, the team pauses and
asks. The cap is `runCap` in `src/team/team.ts`.

## Develop

| Command                           | What it does                                                                            |
| --------------------------------- | --------------------------------------------------------------------------------------- |
| `npm run dev`                     | Starts the app and reloads on changes                                                   |
| `npm test`                        | Database and logic tests                                                                |
| `npm run test:e2e`                | Builds the app and tests it in a browser. First time: `npx playwright install chromium` |
| `npm run typecheck`               | Checks types                                                                            |
| `npm run lint` / `npm run format` | Checks / fixes code style                                                               |
| `npm run db:generate`             | Writes a migration after a change to `src/db/schema.ts`                                 |

The database and the copies of the products' repos are in `data/`, which is
created on first start and is never committed.
