# N.E.W.S (Online News Portal) — Short Design Doc

**Date:** 2026-12-02  
**Status:** Approved by user  
**Target Directory:** `/Users/mdshagillakhtar/Developer/NEWS` (remote: `https://github.com/nomadvoyager-coder/Online-News-Portal.git`)

## Intent & Why
Build **N.E.W.S** (*North. East. West. South*), a full-stack online news portal prototype where Journalists write and submit articles, a Publisher reviews and publishes/rejects/requests changes, and Guests/Readers browse, search, like, comment (with automatic profanity/slur filtering), and share. The portal enforces the editorial state machine and role permissions in software so drafts never leak and readers cannot publish.

## Goals, Non-Goals, Anti-Goals
- **Goals:** Implement the complete frozen specification (`00-INDEX.md`–`09-comment-filter.md`): 26 API endpoints (excluding subscriptions), SQLite schema with deterministic seed data, 12 responsive React screens styled as a modern broadsheet on grey-leaning newsprint (`#e9e5dc`, `#b3122b` crimson accent, Instrument Serif / Inter / Poppins), and automated backend/frontend/E2E tests.
- **Non-Goals / Out of Scope:** Subscriptions (`FR-6.x`, section `4.6`), journalist engagement counts (`FR-2.5`), bookmarks, ads, breaking-news ticker, weather, e-paper, newsletters, video/audio, admin panel, non-Google social login, real social-sharing APIs, rate limiting, dark mode.
- **Anti-Goals:** Generic news template look, unpinned dependencies, raw SQL string interpolation, `dangerouslySetInnerHTML`, or leaking non-published articles or `password_hash`/`email` in API responses.

## Constraints
- **Stack:** Node.js (v24.14.1, ES modules), Express, `better-sqlite3`, `bcryptjs`, `jsonwebtoken`, `google-auth-library`, `dotenv`, Vitest + Supertest; React (Vite), `react-router-dom`, `@fontsource-variable/inter`, `@fontsource/instrument-serif`, `@fontsource/poppins`, `@testing-library/react` + `jsdom`.
- **No disallowed deps:** No CORS package, `helmet`, rate limiting, ORMs, Redux, UI kits, icon libraries (inline SVG only), CSS frameworks, or Google wrapper libraries. Exact pinned versions (`npm ci`).
- **One deployable service:** `npm run build` compiles `/frontend` to `frontend/dist`; `npm start` serves both `/api/*` and the SPA fallback.

## Approaches Considered
1. **Spec-aligned milestone build (Selected):** Organize `/Users/mdshagillakhtar/Developer/NEWS` per `07-repo-and-conventions.md` (`docs/design/`, `docs/prompts/`, `docs/progress/`, `backend/`, `frontend/`), then build Backend (`B0→B4`), Frontend (`F0→F3`), and Verification (`T1→T2`) in strict milestone order with TDD and milestone commits.
2. **Ad-hoc feature-by-feature build:** Rejected because frontend and backend share exact contracts (`04-api-contract.md`, `05-page-map.md`, `data-testid`s) and `B0` must first prove `better-sqlite3` installs cleanly on Node 24.
3. **Frontend-first with long-lived mocks:** Rejected because `B0→B4` is fast to build locally and connecting the real API early avoids mock drift.

## Builder Decisions & Defaults
- Initialize git in `/Users/mdshagillakhtar/Developer/NEWS` with `main` branch and `origin` pointing to the user's GitHub repo; copy frozen spec files into `docs/design/` (reference PNGs into gitignored `docs/design/reference/`) and prompts into `docs/prompts/` + root `AGENTS.md`.
- `GOOGLE_CLIENT_ID` defaults to empty (password login works; Google button hidden until configured); `MILD_FILTER_ENABLED=false`.
- Only commit locally per milestone; do not `git push` unless the user asks.
