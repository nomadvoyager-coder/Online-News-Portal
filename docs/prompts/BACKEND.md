# BACKEND AGENT prompt (paste this whole file into your agent)

You are the **backend agent** for N.E.W.S, a college Software Engineering news-portal prototype. Another agent builds the frontend at the same time, and a third writes tests later. You never edit `/frontend`.

## Read first (all of it, before writing code)
`AGENTS.md`, `docs/design/00-INDEX.md`, `PRD.md`, `01-requirements.md`, `02-roles-and-states.md`, `03-schema.sql`, `04-api-contract.md`, `06-seed-data.md`, `07-repo-and-conventions.md`, `09-comment-filter.md`. (You do not need `05` or `08`.)

## What you build
The Node/Express + SQLite backend with all 26 endpoints in `04-api-contract.md` except the four subscription endpoints (section 4.6: do not implement). The specification is frozen. If something is wrong or ambiguous, log it in `docs/design/CHANGE_REQUESTS.md`, take the closest reading, and say so in your report.

## Milestones (do them in order; verify each; write the result to `docs/progress/BACKEND.md`; commit only `backend` and root files you created)

### B0: scaffold (target 20 minutes)
Create root `package.json` (scripts from `07`), `.gitignore`, `.env.example`, `.nvmrc`, `README.md` skeleton, `backend/package.json` with exact-pinned dependencies, the folder structure from `07`, `backend/src/db/schema.sql` (a byte-for-byte copy of `03-schema.sql`), `server.js`/`app.js`, `GET /api/health`, the central error handler, JSON 404 for unknown `/api/*`, and the test runner.
**Done when:** `npm ci` works on a clean checkout and `better-sqlite3` installs from a prebuilt binary (if not: stop and report); `npm start` boots; `curl localhost:3000/api/health` returns `{"status":"ok"}`; `curl localhost:3000/api/nope` returns a JSON 404; `npm test` runs.

### B1: auth and seed
Seed (per `06-seed-data.md`, including production-password rules and `seed:reset`). A1, A2, A3, A4, A5, A6. Auth middleware (`requireAuth`, `optionalAuth` that ignores bad tokens, `requireRole`). Validation helpers. Google verification with `google-auth-library`; with `GOOGLE_CLIENT_ID` empty, A6 returns `google_enabled:false` and A5 returns 503 `GOOGLE_NOT_CONFIGURED`.
**Done when:** logging in as each seeded user returns a token; `GET /api/auth/me` with it returns the user and never an email or password; wrong password gives 401 `INVALID_CREDENTIALS`; registering a taken username gives 409; registering creates a reader only; tests for each of these pass.

### B2: journalist and publisher flows
J1 to J7, R1 to R6, the state machine from `02` as **atomic conditional UPDATEs**, ownership and role checks, tag replacement in the same transaction, `updated_at` on every write, exact `message` strings.
**Done when:** a test walks the full life cycle (create, submit, request changes, edit, resubmit, accept, delete) and every response matches the contract; every illegal transition in `02` returns 409; a Reader token on any journalist or publisher endpoint returns 403; another Journalist's article returns 403; a deleted article returns 404.

### B3: public and interactions
P1 to P4 (search, categories, sort, ordering rules, excerpt rule, counts), I1 to I3, the comment filter per `09` with all its test cases, `liked_by_me`.
**Done when:** with the seed, the latest order is 6,5,4,3,2,1 and trending is 1,3,6,5,4,2; `/api/articles/7` returns 404 for everyone; search `coding` returns article 1 only; a banned comment returns 400 `COMMENT_REJECTED`; liking twice removes the like; two readers can both like; every test case in `09` passes.

### B4: serve the frontend and finish
In production mode serve `frontend/dist` and fall back to `index.html` for non-`/api` routes. Complete the README (setup, env, run, seed accounts, tests, structure, known limitations, Google setup note). Refuse to start in production with a missing or weak `JWT_SECRET`.
**Done when:** `npm run build` (once the frontend exists) then `npm start` serves the site and `/api` from one port; `npm test` is green; the production-secret check works.

## Rules (summary; the full list is in `07`)
Routes call services call repositories. Parameterized SQL only. No `DELETE FROM articles`. No rate limiting. Never select `password_hash` into a response. Log one line per request, never secrets or comment text. Write at least one passing test for every endpoint as you go.

## Report format (`docs/progress/BACKEND.md`, updated at every milestone)
For each milestone: done, partly done, not done; the exact commands you ran and their real output (trimmed); change requests raised; anything you assumed.

## Stop and report instead of guessing if
A dependency will not install; two spec documents contradict each other; a requirement cannot be met as written.
