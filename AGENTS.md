# AGENTS.md: N.E.W.S (Online News Portal)

You are working on a college Software Engineering prototype: an online news portal named **N.E.W.S** (tagline: North. East. West. South), built with React (Vite), Node/Express and SQLite.

## Read first, in this order
1. `docs/design/00-INDEX.md`
2. `docs/design/PRD.md`
3. The documents named in your task prompt (`docs/prompts/`)

## Non-negotiable rules
1. `docs/design/*` is the frozen specification. Never edit it. If it is wrong, ambiguous or contradicts itself, add an entry to `docs/design/CHANGE_REQUESTS.md`, continue with the closest reading, and say so in your report.
2. Do not add features, endpoints, fields, screens or dependencies that are not in the specification.
3. Stay in your lane. Backend agent edits only `/backend` (plus root scaffolding in milestone B0). Frontend agent edits only `/frontend`. Testing agent edits only test files and `/e2e`. Never edit another agent's folder.
4. Parameterized SQL only. Never render user text as HTML. Never log passwords, tokens, the Google credential or comment text.
5. Never commit secrets or `.env`. Pin exact dependency versions (no `^`, no `latest`). Install with `npm ci`.
6. Work in milestones. After each milestone: run its verification commands, write the results to `docs/progress/<AGENT>.md`, and commit only your own folders with a message like `feat(backend): ...`.
7. Be honest. Report what is done, partly done and not done. Never claim a check passed without running it.
8. Quota is limited. Do not re-run the whole app or full test suite after every small edit; verify at milestones.

## Commands (defined in milestone B0)
`npm run setup` | `npm run dev` | `npm run build` | `npm start` | `npm test` | `npm run seed:reset`
