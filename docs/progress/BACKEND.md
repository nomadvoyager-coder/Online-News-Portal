# Backend Progress

## Milestone B0 — Repo Organization, Root & Backend Scaffold

### Status
- **Done:**
  - Organized frozen specification into `docs/design/` (`00-INDEX.md`–`09-comment-filter.md`, `PRD.md`), reference images into `docs/design/reference/` (gitignored), `AGENTS.md` and `.agents/rules/onp.md`, and prompts into `docs/prompts/` (`BACKEND.md`, `FRONTEND.md`).
  - Created root config and scripts: `.gitignore`, `.nvmrc` (`24.14.1`), `.env.example`, `package.json` (`setup`, `dev`, `build`, `start`, `test`, `seed:reset`), and `README.md` skeleton.
  - Created `backend/package.json` (`"type": "module"`, exact pinned dependencies, `backend/package-lock.json`) and verified `npm ci` + `better-sqlite3` prebuilt binary (`sqlite_version: 3.54.1`) on Node `v24.14.1`.
  - Copied `docs/design/03-schema.sql` byte-for-byte to `backend/src/db/schema.sql`.
  - Implemented `backend/src/config/env.js`, `backend/src/utils/errors.js` (`AppError`), `backend/src/middleware/errorHandler.js`, `backend/src/app.js` (`createApp()`, request logger, `200kb` JSON limit, `GET /api/health`, JSON `404 NOT_FOUND` for unknown `/api/*`), and `backend/src/server.js`.
  - Wrote and ran `backend/tests/b0-health.test.js` (TDD RED then GREEN; 4/4 tests passing) and verified live `npm start` boot + `GET /api/health` (`200 {"status":"ok"}`) + `GET /api/nope` (`404 {"error":{"code":"NOT_FOUND","message":"Endpoint not found"}}`).
- **Partly done:** None.
- **Not done:** B3–B4 (upcoming milestones).

## Milestone B2 — Journalist & Publisher Flows (J1–J7, R1–R6)

### Status
- **Done:**
  - Extended `backend/src/utils/validate.js` with `parsePagination`, `validatePaginationQuery`, `validateJournalistListQuery`, `validateArticleBody`, and `validateReviewNoteBody`.
  - Implemented `backend/src/repositories/articleRepository.js` with `formatExcerpt(content)`, batched tag & interaction-count loading, transactional draft creation and tag replacement, and single atomic conditional `UPDATE`s for every state transition (`T1`–`T11`) setting `updated_at` on every write.
  - Implemented `backend/src/services/articleManagement.js` (`J1`–`J7`) and `backend/src/services/publication.js` (`R1`–`R6`) enforcing the exact check order (`401` → `403` role → `404` missing/not-visible/non-numeric id → `403` ownership → `409` state → `400` validation) and exact toast `message` strings.
  - Implemented `backend/src/routes/journalist.js` and `backend/src/routes/publisher.js`, mounted at `/api/journalist` and `/api/publisher` in `backend/src/app.js`.
  - Wrote and ran `backend/tests/b2-workflow.test.js` (TDD RED then GREEN; 12/12 tests passing; 33/33 total backend tests passing).
- **Partly done:** None.
- **Not done:** B3–B4 (upcoming milestones).

### Commands & Output (trimmed)
```text
$ cd backend && npx vitest run tests/b2-workflow.test.js   # (RED)
FAIL tests/b2-workflow.test.js — 11 failed | 1 passed (12) (routes not mounted, 404)

$ npm test   # (GREEN)
✓ tests/b0-health.test.js (4 tests)
✓ tests/b1-auth.test.js (17 tests)
✓ tests/b2-workflow.test.js (12 tests)
Test Files  3 passed (3)
Tests       33 passed (33)
```

## Milestone B3 — Public Feed, Search, Interactions & Comment Filter (P1–P4, I1–I3)

### Status
- **Done:**
  - Created `backend/src/config/bannedWords.js` with starter `core`, `insults`, and `mild` lists plus vetted LDNOOBW English entries (excluding crime/news vocabulary and short tokens; source `LDNOOBW` `en`, fetched 2026-12-02).
  - Implemented `backend/src/services/commentFilter.js` (`checkComment(text, mildEnabled)`) with the exact 6-step normalization + whole-word/phrase matching algorithm and `empty` / `too_long` / `banned_word` checks (never logging comment text).
  - Extended `backend/src/utils/errors.js` and `backend/src/middleware/errorHandler.js` to support optional `reason` on `AppError` (for `400 COMMENT_REJECTED`), and added `validatePublicArticlesQuery` in `backend/src/utils/validate.js`.
  - Extended `backend/src/repositories/articleRepository.js` (`listCategories`, `isPublished`, `listPublished`, `getPublishedDetail`, reusing `formatExcerpt`, `getTagsMap`, `getInteractionCountsMap`) and created `backend/src/repositories/interactionRepository.js` (`toggleLike` in transaction, `listComments`, `createComment`, `createShare`).
  - Implemented `backend/src/services/newsSearch.js` (`P1`–`P4`), `backend/src/services/interactions.js` (`I1`–`I3`), `backend/src/routes/public.js`, and `backend/src/routes/interactions.js`, mounted in `backend/src/app.js`.
  - Wrote and ran `backend/tests/b3-comment-filter.test.js` (14 tests) and `backend/tests/b3-public-interactions.test.js` (14 tests); all 61/61 backend tests passing.
- **Partly done:** None.
- **Not done:** B4 (upcoming milestone).

### Commands & Output (trimmed)
```text
$ cd backend && npx vitest run tests/b3-comment-filter.test.js tests/b3-public-interactions.test.js   # (RED)
FAIL — 12 failed | 2 passed (14) (commentFilter missing, public/interaction routes 404)

$ cd backend && npm test   # (GREEN)
✓ tests/b0-health.test.js (4 tests)
✓ tests/b1-auth.test.js (17 tests)
✓ tests/b2-workflow.test.js (12 tests)
✓ tests/b3-comment-filter.test.js (14 tests)
✓ tests/b3-public-interactions.test.js (14 tests)
Test Files  5 passed (5)
Tests       61 passed (61)
```

## Milestone B4 — Production Serving, Secret Guard & README

### Status
- **Done:**
  - Hardened `assertValidEnv()` and `JWT_SECRET` parsing in `backend/src/config/env.js` to trim whitespace and refuse production startup when `JWT_SECRET` is missing, empty/whitespace-only, `< 32` characters, or equal to `PLACEHOLDER_JWT_SECRET`.
  - Updated `createApp({ frontendDistDir })` in `backend/src/app.js` (defaulting to `<repoRoot>/frontend/dist`) to serve static files via `express.static` and fall back to `index.html` for non-`/api` `GET`/`HEAD` routes when `index.html` exists, after the `/api/*` JSON `404 NOT_FOUND` handler so `/api/*` routes are never intercepted.
  - Completed `README.md` with project overview, Node.js `24.14.1` prerequisites, setup, environment variables table, dev/prod/seed:reset run instructions, seed accounts table, test commands, project structure, Google OAuth setup note, LDNOOBW (`en`, 2026-12-02) comment filter source/language note, known limitations, and hosted URL placeholder.
  - Wrote and ran `backend/tests/b4-production.test.js` (TDD RED then GREEN; 10/10 tests passing) and ran `npm test` (6/6 test files, 74/74 backend tests passing) plus a live `NODE_ENV=production` boot check.
- **Partly done:** None.
- **Not done:** Live `npm run build && npm start` verification with the real React bundle (pending `frontend/` implementation by the frontend agent).

### Commands & Output (trimmed)
```text
$ cd backend && npx vitest run tests/b4-production.test.js   # (RED)
FAIL tests/b4-production.test.js — 3 failed | 7 passed (10) (whitespace JWT_SECRET + missing static/SPA fallback)

$ npm test   # (GREEN)
✓ tests/b3-comment-filter.test.js (17 tests)
✓ tests/b0-health.test.js (4 tests)
✓ tests/b1-auth.test.js (17 tests)
✓ tests/b2-workflow.test.js (12 tests)
✓ tests/b4-production.test.js (10 tests)
✓ tests/b3-public-interactions.test.js (14 tests)
Test Files  6 passed (6)
Tests       74 passed (74)

$ NODE_ENV=production server boot smoke test
REJECT_STATUS: 1
PROD_HEALTH: 200 {"status":"ok"}
```

## Milestone B1 — Database Connection, Seed Data & Auth (A1–A6)

### Status
- **Done:**
  - Implemented `backend/src/db/connection.js` (`resolveDbPath`, `initDb`, `getDb`, `closeDb`) with `PRAGMA foreign_keys = ON`, `env.repoRoot`-relative path resolution (preserving `:memory:`), and automatic parent directory creation.
  - Implemented `backend/src/utils/time.js` (`nowIso`, `daysAgoIso`, `minutesAgoIso`) and `backend/src/db/seed.js` (`seedIfEmpty`) + `backend/src/db/seedReset.js` (`npm run seed:reset`, refusing in `production`) per `06-seed-data.md` (5 users, 8 categories, 12 articles, tags, interactions, production password env/random-log rules).
  - Implemented `backend/src/utils/validate.js` (`parsePositiveIntId`, `validateRegisterBody`, `validateLoginBody`, `validateGoogleBody`).
  - Implemented `backend/src/middleware/auth.js` (`requireAuth`, `optionalAuth`, `requireRole`).
  - Implemented `backend/src/repositories/userRepository.js`, `backend/src/services/userManagement.js` (including Google `OAuth2Client.verifyIdToken` transaction flow), and `backend/src/routes/auth.js` (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/google`, `GET /api/auth/config`).
  - Updated `backend/src/app.js` to accept `{ db, googleClientId, jwtSecret, jwtExpiresIn, oauthClient, seed }`, auto-seed on startup when empty, and mount `/api/auth`.
  - Wrote and ran `backend/tests/b1-auth.test.js` (TDD RED then GREEN; 17/17 tests passing; 21/21 total backend tests passing) and verified `npm run seed:reset`.
- **Partly done:** None.
- **Not done:** B3–B4 (upcoming milestones).

### Commands & Output (trimmed)
```text
$ cd backend && npx vitest run tests/b1-auth.test.js   # (RED)
FAIL tests/b1-auth.test.js — Error: Cannot find module '../src/db/connection.js'

$ npm test && npm run seed:reset   # (GREEN)
✓ tests/b0-health.test.js (4 tests)
✓ tests/b1-auth.test.js (17 tests)
Test Files  2 passed (2)
Tests       21 passed (21)
Database reset and seeded at /Users/mdshagillakhtar/Developer/NEWS/data/onp.sqlite
```

### Commands & Output (trimmed)
```text
$ cd backend && npm install && rm -rf node_modules && npm ci && node -e "import('better-sqlite3')..."
added 155 packages, and audited 156 packages in 2s
sqlite_version: 3.54.1

$ cd backend && npx vitest run tests/b0-health.test.js   # (RED)
FAIL tests/b0-health.test.js — Error: Cannot find module '../src/app.js'

$ cmp -s docs/design/03-schema.sql backend/src/db/schema.sql && echo "schema.sql byte-for-byte identical"
schema.sql byte-for-byte identical

$ npm test   # (GREEN)
✓ tests/b0-health.test.js (4 tests) 36ms
Test Files  1 passed (1)
Tests       4 passed (4)

$ npm run setup
added 155 packages, and audited 156 packages in 1s

$ npm start + fetch /api/health & /api/nope
HEALTH: 200 {"status":"ok"}
NOPE: 404 {"error":{"code":"NOT_FOUND","message":"Endpoint not found"}}
```

### Change Requests Raised
- None.

### Assumptions
- Root `setup` and `test` scripts guard `frontend/package.json` existence so `npm run setup` and `npm test` succeed during B0 before `frontend/` is created, while running both backend and frontend once `frontend/package.json` exists.
