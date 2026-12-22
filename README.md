# Product Team

A web app where you talk to one AI Product Manager, who runs a team of four
specialists: Researcher, Designer, Engineer and QA. It runs on your own computer.

**Where it stands:** the project is set up and the main screen opens, but it is
empty. No agent is connected yet, so nothing uses your Claude plan.

## Open the app

You need [Node.js 26](https://nodejs.org/en/download) and
[Git](https://git-scm.com/downloads). In a terminal:

```
git clone https://github.com/xINGRAMx/Product_Team
cd Product_Team
npm install
npm run dev
```

Then open <http://127.0.0.1:3000>. Press `Ctrl+C` in the terminal to stop it.
Only your own computer can reach the app.

## Top rule: subscription only

Nothing here may spend Claude usage credits or API credits, and no agent may
change billing settings. This outranks every other goal. The protections that
enforce it are built and tested before the first agent is connected.

## Develop

| Command                           | What it does                                                                            |
| --------------------------------- | --------------------------------------------------------------------------------------- |
| `npm run dev`                     | Starts the app and reloads on changes                                                   |
| `npm test`                        | Database and logic tests                                                                |
| `npm run test:e2e`                | Builds the app and tests it in a browser. First time: `npx playwright install chromium` |
| `npm run typecheck`               | Checks types                                                                            |
| `npm run lint` / `npm run format` | Checks / fixes code style                                                               |
| `npm run db:generate`             | Writes a migration after a change to `src/db/schema.ts`                                 |

The database is one file, `data/product-team.db`. It is created on first start
and is never committed.
