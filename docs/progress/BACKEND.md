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
- **Not done:** B1–B4 (upcoming milestones).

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
