# N.E.W.S (Online News Portal) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete **N.E.W.S** (*North. East. West. South*) online news portal prototype — Node/Express + SQLite backend (26 endpoints), React + Vite broadsheet-on-newsprint frontend (12 screens + 6 seed SVGs), and full automated test suite — strictly matching the frozen specification.

**Architecture:** One deployable monorepo at `/Users/mdshagillakhtar/Developer/NEWS` with `/backend` (routes → services → repositories, parameterized `better-sqlite3`, atomic conditional `UPDATE`s for state transitions) and `/frontend` (React Router v6, single `AuthContext`, `src/api.js` wrapper, CSS tokens + newsprint grain). In production, Express serves `frontend/dist` and falls back to `index.html` for non-`/api` routes.

**Tech Stack:** Node.js `v24.14.1` (ES modules), Express, `better-sqlite3`, `bcryptjs`, `jsonwebtoken`, `google-auth-library`, `dotenv`, Vitest, Supertest; React, React Router, Vite, `@fontsource-variable/inter`, `@fontsource/instrument-serif`, `@fontsource/poppins`, `@testing-library/react`, `jsdom`.

**Spec:** `docs/superpowers/specs/2026-12-02-news-portal-design.md` and frozen specification in `docs/design/` (`00-INDEX.md` through `09-comment-filter.md`).

## Global Constraints
- `docs/design/*` is frozen and read-only; log any contradiction in `docs/design/CHANGE_REQUESTS.md`.
- Exact dependency versions only (no `^`, no `~`, no `latest`), lockfiles committed, install via `npm ci`.
- Disallowed dependencies: CORS package, `helmet`, rate limiting, ORMs, Redux, UI kits, icon libraries (inline SVG only), CSS frameworks, Google wrapper libraries.
- Parameterized SQL only; `PRAGMA foreign_keys = ON` on every connection; never `DELETE FROM articles`; never select `password_hash` or `email` into responses; log one line per request without secrets or comment text.
- Never implement subscriptions (`4.6` / `FR-6.x`) or journalist engagement counts (`FR-2.5`).
- Exact terms (`N.E.W.S`, `North. East. West. South`, `article`, exact status/button labels in `00-INDEX.md`, exact toast messages in `04-api-contract.md` §6, exact `data-testid`s in `05-page-map.md` §6).
- Only Inter, Instrument Serif, and Poppins fonts; colours and fonts only from `tokens.css`; never `#fff` as a page/card background; never `dangerouslySetInnerHTML`.

## Review Focus
1. **Non-numeric or negative `:id` params on article/journalist/publisher endpoints** (e.g., `/api/articles/abc` or `/api/articles/-1`): must return `404 NOT_FOUND` (not `500` or `400`), tested in Task 3 & Task 4.
2. **Invalid/expired JWT on public routes (`P1`–`P4`, `A4`, `A6`)**: must be ignored and treat caller as Guest (`liked_by_me: false`), never `401`, tested in Task 4.
3. **Malformed JSON or >200 KB body**: must return `400 VALIDATION_ERROR` as JSON (never HTML or `500`), tested in Task 1.
4. **Concurrent/stale state transition (e.g., two Publishers racing to accept/reject, or Journalist editing after Publisher acts)**: atomic conditional `UPDATE ... WHERE article_id=? AND status IN (...)` with `changes === 0` returning `409 INVALID_STATE`, tested in Task 3.
5. **Comment filter edge cases (look-alikes, zero-width chars, `f*ck`, repeated letters, spaced letters `f u c k`, vs. benign substrings like `Scunthorpe`, `assassin`, `classic`, and news words like `rape`/`scam`)**: all 18 cases in `09-comment-filter.md` tested in Task 4.

---

### Task 1: Milestone B0 — Repo Organization, Root & Backend Scaffold
**Files:**
- Organize: copy `files/*` into `docs/design/` (with `reference-*.png` in `docs/design/reference/`), `AGENTS.md`, `docs/prompts/` (`BACKEND.md`, `FRONTEND.md`)
- Create: `.gitignore`, `.env.example`, `.nvmrc`, `package.json`, `README.md`, `backend/package.json`
- Create: `backend/src/db/schema.sql` (byte-for-byte copy of `03-schema.sql`), `backend/src/config/env.js`, `backend/src/utils/errors.js`, `backend/src/middleware/errorHandler.js`, `backend/src/app.js`, `backend/src/server.js`
- Create: `docs/progress/BACKEND.md`
- Test: `backend/tests/b0-health.test.js`

**Interfaces:**
- Produces: `AppError(status, code, message, fields)` in `backend/src/utils/errors.js`; `createApp()` in `backend/src/app.js`; `env` config object in `backend/src/config/env.js`.

- [ ] **Step 1: Organize frozen spec & prompts and create root config files**
  - Copy `files/00-INDEX.md`..`09-comment-filter.md` and `PRD.md` to `docs/design/`, `files/reference-*.png` to `docs/design/reference/`, `files/AGENTS.md` to `AGENTS.md` and `.agents/rules/onp.md`, `files/BACKEND.md` & `FRONTEND.md` to `docs/prompts/`.
  - Create `.gitignore` (`node_modules`, `.env`, `data/`, `*.sqlite`, `dist`, `.DS_Store`, `docs/design/reference/`), `.nvmrc` (`24.14.1`), `.env.example` (exact keys from `07-repo-and-conventions.md`), root `package.json` with scripts (`setup`, `dev`, `build`, `start`, `test`, `seed:reset`), and `README.md` skeleton.
- [ ] **Step 2: Create `backend/package.json` with exact pinned versions and verify `better-sqlite3` prebuilt binary**
  - Pin exact versions for `express`, `better-sqlite3`, `bcryptjs`, `jsonwebtoken`, `google-auth-library`, `dotenv`, `vitest`, `supertest`.
  - Run `cd backend && npm install` (to generate lockfile) and verify `npm ci` works and `better-sqlite3` loads without native compile failure.
- [ ] **Step 3: Write failing B0 test**
  - `backend/tests/b0-health.test.js`: assert `GET /api/health` → `200 { status: "ok" }`, `GET /api/nope` → `404 { error: { code: "NOT_FOUND" } }`, malformed JSON POST → `400 { error: { code: "VALIDATION_ERROR" } }`.
- [ ] **Step 4: Run test to verify it fails** (`cd backend && npx vitest run tests/b0-health.test.js`).
- [ ] **Step 5: Implement `env.js`, `errors.js`, `errorHandler.js`, `app.js`, `server.js`, and byte-for-byte `schema.sql`**
  - Request logger: one line `METHOD /path STATUS MSms` (no secrets/body).
  - JSON body limit `200kb`; syntax/payload-too-large error mapped to `400 VALIDATION_ERROR`.
  - Unknown `/api/*` → `404 NOT_FOUND` JSON.
- [ ] **Step 6: Run test & boot check**
  - Run `cd backend && npm test` → PASS.
  - Update `docs/progress/BACKEND.md` and commit (`feat(backend): B0 scaffold, health endpoint, error handler`).

---

### Task 2: Milestone B1 — Database Connection, Seed Data & Auth (A1–A6)
**Files:**
- Create: `backend/src/db/connection.js`, `backend/src/db/seed.js`, `backend/src/db/seedReset.js`
- Create: `backend/src/utils/validate.js`, `backend/src/utils/time.js`
- Create: `backend/src/middleware/auth.js` (`requireAuth`, `optionalAuth`, `requireRole`)
- Create: `backend/src/repositories/userRepository.js`, `backend/src/services/userManagement.js`, `backend/src/routes/auth.js`
- Modify: `backend/src/app.js` (mount `/api/auth` and auto-seed on startup)
- Test: `backend/tests/b1-auth.test.js`

**Interfaces:**
- Consumes: `AppError`, `env`
- Produces: `getDb()` / `initDb(dbPath)`, `seedIfEmpty(db)`, `requireAuth`, `optionalAuth`, `requireRole(...roles)`, `parsePositiveIntId(raw)`

- [ ] **Step 1: Write failing B1 tests** (`backend/tests/b1-auth.test.js`)
  - `FR-1.1`: register creates `reader` only, returns `201 { token, user, message: "Account created" }`, duplicate username → `409 USERNAME_TAKEN`.
  - `FR-1.2`: login for each seeded user (`rahul_sen`, `meera_das`, `editor_anita`, `reader_asha`, `reader_imran`) returns `200 { token, user, message: "Signed in" }`; wrong password → `401 INVALID_CREDENTIALS`; `password_hash` and `email` never returned.
  - `FR-1.3`: `GET /api/auth/me` with token returns `200 { user }`; missing/bad token → `401 UNAUTHENTICATED`.
  - `FR-1.5`: `GET /api/auth/config` returns `{ google_enabled: false, google_client_id: null }` when unset; `POST /api/auth/google` returns `503 GOOGLE_NOT_CONFIGURED`.
- [ ] **Step 2: Run test to verify it fails**.
- [ ] **Step 3: Implement DB connection (`PRAGMA foreign_keys = ON`, schema init), seed (`06-seed-data.md` exact users, categories 1–8, articles 1–12, tags, interactions, production password env rules), and `seed:reset` script**.
- [ ] **Step 4: Implement `validate.js`, `auth.js` middleware, `userRepository.js`, `userManagement.js` (including `google-auth-library` `OAuth2Client` A5 transaction), and `routes/auth.js`**.
- [ ] **Step 5: Run tests, update `docs/progress/BACKEND.md`, commit (`feat(backend): B1 auth, middleware, validation and seed`).**

---

### Task 3: Milestone B2 — Journalist & Publisher Flows (J1–J7, R1–R6)
**Files:**
- Create: `backend/src/repositories/articleRepository.js`, `backend/src/services/articleManagement.js`, `backend/src/services/publication.js`, `backend/src/routes/journalist.js`, `backend/src/routes/publisher.js`
- Modify: `backend/src/app.js` (mount `/api/journalist` and `/api/publisher`)
- Test: `backend/tests/b2-workflow.test.js`

**Interfaces:**
- Consumes: `getDb`, `requireAuth`, `requireRole`, `validate`, `AppError`
- Produces: `formatExcerpt(content)`, `articleRepository`, `articleManagement`, `publication`

- [ ] **Step 1: Write failing B2 tests** (`backend/tests/b2-workflow.test.js`)
  - Full lifecycle: Journalist creates draft (`J1` → `201 "Draft saved"`), updates (`J4` → `200 "Changes saved"` with tags in transaction), submits (`J5` → `200 "Article submitted for review"`), Publisher views queue (`R1`, `R2`), requests changes (`R5` → `200 "Changes requested"`), Journalist edits & resubmits (`J4`, `J5`), Publisher accepts (`R3` → `200 "Article published"`), Publisher deletes (`R6` → `200 "Article removed"`).
  - Recall (`J6` → `200 "Article recalled to drafts"`), Reject (`R4` → `200 "Article rejected"`), Journalist delete (`J7` → `200 "Article deleted"`).
  - All illegal transitions in `02-roles-and-states.md` return `409 INVALID_STATE`.
  - Check order (`401` → `403` role → `404` missing/non-numeric id → `403` ownership → `409` state → `400` validation).
  - Reader token on any `/api/journalist/*` or `/api/publisher/*` returns `403 FORBIDDEN`.
- [ ] **Step 2: Run test to verify it fails**.
- [ ] **Step 3: Implement `articleRepository.js` (atomic conditional `UPDATE`s, tag replacement in transaction, `updated_at` on every write), `articleManagement.js`, `publication.js`, and routes `journalist.js` & `publisher.js`**.
- [ ] **Step 4: Run tests, update `docs/progress/BACKEND.md`, commit (`feat(backend): B2 journalist and publisher workflows`).**

---

### Task 4: Milestone B3 — Public Feed, Search, Interactions & Comment Filter (P1–P4, I1–I3)
**Files:**
- Create: `backend/src/config/bannedWords.js`, `backend/src/services/commentFilter.js`, `backend/src/services/newsSearch.js`, `backend/src/services/interactions.js`, `backend/src/repositories/interactionRepository.js`, `backend/src/routes/public.js`, `backend/src/routes/interactions.js`
- Modify: `backend/src/app.js`
- Test: `backend/tests/b3-public-interactions.test.js`, `backend/tests/b3-comment-filter.test.js`

**Interfaces:**
- Consumes: `getDb`, `optionalAuth`, `requireAuth`, `requireRole`, `articleRepository`, `AppError`
- Produces: `checkComment(text, mildEnabled)` returning `{ ok: true } | { ok: false, reason, message }`

- [ ] **Step 1: Write failing B3 tests**
  - `b3-comment-filter.test.js`: all 18 required test cases from `09-comment-filter.md` (look-alikes, zero-width chars, `f*ck`, repeated letters, `f u c k`, `Scunthorpe`, `assassin`, `classic`, `rape`, `scam`, `cringe` with `MILD_FILTER_ENABLED` off/on, empty, 501 chars).
  - `b3-public-interactions.test.js`: seed latest order `6,5,4,3,2,1`, trending `1,3,6,5,4,2`, `/api/articles/7` (and `9,10,11,12`) → `404` for everyone; search `coding` → `[1]`, `football schools` → `[2]`; invalid token on `P2`/`P3` ignored (returns `liked_by_me: false`); `I1` like toggle in transaction (`"Liked"` / `"Like removed"`), two readers can both like; `I2` comment (`201 "Comment posted"`, `400 COMMENT_REJECTED`); `I3` share (`200 { share_count, share_url, message: "Share counted" }`); Journalist/Publisher on `I1`–`I3` → `403`.
- [ ] **Step 2: Run tests to verify they fail**.
- [ ] **Step 3: Implement `bannedWords.js` (with starter lists + LDNOOBW-compatible merged list if fetchable, or documented if offline), `commentFilter.js` (6-step normalization + whole-word/phrase matching), `newsSearch.js`, `interactions.js`, `interactionRepository.js`, and routes `public.js` & `interactions.js`**.
- [ ] **Step 4: Run tests, update `docs/progress/BACKEND.md`, commit (`feat(backend): B3 public feed, search, interactions and comment filter`).**

---

### Task 5: Milestone B4 — Production Serving, Secret Guard & README
**Files:**
- Modify: `backend/src/config/env.js`, `backend/src/app.js`, `README.md`
- Test: `backend/tests/b4-production.test.js`

- [ ] **Step 1: Write failing B4 test** for production `JWT_SECRET` validation (missing, <32 chars, or placeholder throws/exits in `NODE_ENV=production`) and SPA fallback for non-`/api` routes when `frontend/dist` exists.
- [ ] **Step 2: Implement production static serving (`frontend/dist`) + SPA fallback in `app.js` and `JWT_SECRET` guard in `env.js`**.
- [ ] **Step 3: Complete `README.md` per `07-repo-and-conventions.md`** (prerequisites, setup, env, run, seed accounts table, tests, structure, known limitations, Google setup note, comment filter source note).
- [ ] **Step 4: Run `cd backend && npm test`, update `docs/progress/BACKEND.md`, commit (`feat(backend): B4 production serving, secret guard and README`).**

---

### Task 6: Milestone F0 — Frontend Scaffold, Visual Tokens, Newsprint & Layout
**Files:**
- Create: `frontend/package.json` (exact pinned versions), `frontend/vite.config.js`, `frontend/index.html` (`lang="en"`, preload Instrument Serif)
- Create: `frontend/src/styles/tokens.css`, `frontend/src/styles/base.css`, `frontend/src/styles/components.css`
- Create: `frontend/src/labels.js`, `frontend/src/api.js`, `frontend/src/auth/AuthContext.jsx`, `frontend/src/auth/RouteGuards.jsx`
- Create: `frontend/src/components/Layout.jsx`, `Header.jsx`, `Drawer.jsx`, `Footer.jsx`, `Toast.jsx`, `ConfirmDialog.jsx`, `ErrorBanner.jsx`, `Skeleton.jsx`, `Icons.jsx` (inline SVGs only)
- Create: `frontend/src/main.jsx`, `frontend/src/App.jsx`
- Create: `docs/progress/FRONTEND.md`

**Interfaces:**
- Produces: `apiFetch` in `src/api.js`, `useAuth` / `AuthProvider` in `src/auth/AuthContext.jsx`, `RequireRole` / `GuestOnly` in `src/auth/RouteGuards.jsx`, `STATUS_LABELS` & `BUTTON_LABELS` in `src/labels.js`.

- [ ] **Step 1: Scaffold `frontend/package.json` with exact pinned deps and run `npm install`** (`react`, `react-dom`, `react-router-dom`, `@fontsource-variable/inter`, `@fontsource/instrument-serif`, `@fontsource/poppins`; dev: `vite`, `@vitejs/plugin-react`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`).
- [ ] **Step 2: Implement `tokens.css` (verbatim from `08` §5), `base.css` (newsprint grain, paper lights, `.sheet` 12-col rhythm on desktop, typography, focus-visible, reduced-motion), `components.css` (buttons, inputs, chips, dialogs, toasts, banners, skeletons, tables-to-cards <768px)**.
- [ ] **Step 3: Implement `labels.js`, `api.js` (relative `/api/...`, `onp_token`, typed errors, 401 session expiry redirect), `AuthContext.jsx` (A3 restore, render nothing until done), `RouteGuards.jsx`**.
- [ ] **Step 4: Implement `Layout.jsx` (skip link, utility row, `N.E.W.S` masthead with crimson dots + tagline + double rule, sticky category nav with search toggle, drawer with focus trap & Esc, footer) and shared feedback components (`Toast`, `ConfirmDialog`, `ErrorBanner`, `Skeleton`) with all `data-testid`s**.
- [ ] **Step 5: Verify `npm run build` compiles cleanly, update `docs/progress/FRONTEND.md`, commit (`feat(frontend): F0 foundation, newsprint tokens, masthead and layout`).**

---

### Task 7: Milestone F1 — 6 Seed SVGs & Public Pages (S1, S2, S3, S12)
**Files:**
- Create: `frontend/public/seed-images/seed-1.svg` through `seed-6.svg` (1200×675, ≤20 KB each, editorial woodcut-like geometry + halftone `<pattern>`, using only `--ink`, `--paper-shade`, `--paper-light`, `--crimson`)
- Create: `frontend/src/components/ArticleMedia.jsx` (AM-15 image vs external link + halftone fallback), `ArticleCard.jsx`
- Create: `frontend/src/pages/FrontPage.jsx` (S1), `SearchPage.jsx` (S2), `ArticlePage.jsx` (S3), `NotFoundPage.jsx` (S12)
- Modify: `frontend/src/App.jsx`

- [ ] **Step 1: Generate `seed-1.svg`–`seed-6.svg`** matching `08-visual-design.md` §11 subjects and size/colour rules.
- [ ] **Step 2: Implement `ArticleMedia.jsx` (AM-15 + halftone no-image panel) and `ArticleCard.jsx`**.
- [ ] **Step 3: Implement `FrontPage.jsx` (S1: blush hero panel with lead + 3 side items + "Latest" dot if <24h, 8-col card grid + 4-col Trending, pagination, front-page-only orchestrated load animation) & `SearchPage.jsx` (S2: 2–100 char client check, clickable tags)**.
- [ ] **Step 4: Implement `ArticlePage.jsx` (S3: single 66ch column, drop cap on first paragraph, role-variant interaction bar fixed to bottom on phones, like pop, share clipboard/fallback, comments with 500-char counter, `COMMENT_REJECTED` inline error, Load more, Publisher Delete with R6 confirm) & `NotFoundPage.jsx` (S12)**.
- [ ] **Step 5: Build & verify against live backend, update `docs/progress/FRONTEND.md`, commit (`feat(frontend): F1 public pages and seed illustrations`).**

---

### Task 8: Milestone F2 — Auth Pages & Journalist/Publisher Panels (S4–S11)
**Files:**
- Create: `frontend/src/pages/LoginPage.jsx` (S4), `RegisterPage.jsx` (S5)
- Create: `frontend/src/pages/JournalistDashboard.jsx` (S6), `ArticleEditorPage.jsx` (S7 & S9), `JournalistArticlePage.jsx` (S8)
- Create: `frontend/src/pages/PublisherQueuePage.jsx` (S10), `PublisherReviewPage.jsx` (S11)
- Modify: `frontend/src/App.jsx`

- [ ] **Step 1: Implement `LoginPage.jsx` (S4) & `RegisterPage.jsx` (S5)** including `GET /api/auth/config` gating, GSI script loading in JS-callback mode, `next` redirect, and role-based default redirect (`FR-1.3`).
- [ ] **Step 2: Implement Journalist panel (`S6`–`S9`)**: status filter tabs, status-dependent action buttons, tag chip input (Enter/comma, max 5, 2–30 chars), save draft (`J1`), save changes (`J4`), submit/resubmit (`J5` with safe failure on S9), recall (`J6`), delete (`J7`), feedback box, 409 refresh handling.
- [ ] **Step 3: Implement Publisher panel (`S10`–`S11`)**: oldest-first paginated queue, read-only review view, sticky action bar, Accept confirm (`R3`), Reject (`R4`) & Request changes (`R5`) reason modal (5–1000 chars, disabled until valid), 409/404 handling.
- [ ] **Step 4: Build & verify, update `docs/progress/FRONTEND.md`, commit (`feat(frontend): F2 auth pages, journalist and publisher panels`).**

---

### Task 9: Milestone F3 & T1/T2 — Frontend Tests, Quality Gate & Full Verification
**Files:**
- Create: `frontend/tests/route-guards.test.jsx`, `frontend/tests/error-display.test.jsx`
- Create: `docs/test/TEST_CASES.md`, `docs/progress/TESTING.md`
- Update: `docs/progress/FRONTEND.md`

- [ ] **Step 1: Write & run frontend component tests** (`route-guards.test.jsx` for Guest→`/login?next=...` & wrong-role `403`, `error-display.test.jsx` for `400` field errors & network error `Try again`).
- [ ] **Step 2: Run CSS/security/test-id audits** (`08` §17: only 3 font families via tokens, no hard-coded hex outside `tokens.css`, no `dangerouslySetInnerHTML`, all `data-testid`s in `05` §6 present).
- [ ] **Step 3: Run `npm run build` and `npm test` (both backend and frontend)** and verify `npm start` serves both the frontend and `/api/*` on port 3000.
- [ ] **Step 4: Verify responsive layout & demo script** (360px, 390px, 768px, 1024px, 1440px screenshots in `docs/progress/screens/` if browser available, or headless check), write `docs/test/TEST_CASES.md`, `docs/progress/TESTING.md`, and final `docs/progress/FRONTEND.md`, and commit.

---

## Self-Review Check
- **Spec coverage:** All 26 endpoints (`A1`–`A6`, `P1`–`P4`, `I1`–`I3`, `J1`–`J7`, `R1`–`R6`), all 12 screens (`S1`–`S12`), all 6 seed SVGs, all 18 comment filter cases, all 5 Review Focus edge cases, and `B0`–`B4` / `F0`–`F3` / `T1`–`T2` milestones are covered.
- **Type & name consistency:** `AppError`, `requireAuth`, `optionalAuth`, `requireRole`, `apiFetch`, `useAuth`, `STATUS_LABELS`, `BUTTON_LABELS`, and `data-testid`s match `04-api-contract.md` and `05-page-map.md`.
- **Proportion:** Plan defines interfaces, exact spec values, and test assertions without writing full implementation bodies.
