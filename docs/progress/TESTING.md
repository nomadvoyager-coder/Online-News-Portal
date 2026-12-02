# Testing Progress — N.E.W.S

## Milestones T1 & T2 — Frontend Tests, Quality Gate & Full-Stack Verification — DONE

### Summary
- Added frontend component tests:
  - `frontend/tests/route-guards.test.jsx` (`6` tests): verifies `FR-1.3` guest redirects to `/login?next=<route>`, wrong-role `403` access-denied screen, `next` post-login redirect, and role-based default redirects (`/` for Reader, `/journalist` for Journalist, `/publisher` for Publisher).
  - `frontend/tests/error-display.test.jsx` (`2` tests): verifies `400` field errors render under matching inputs with `aria-invalid="true"`, and network failures render the `error-banner` with `"Can't reach the server. Check your connection and try again."` and a working `Try again` button.
- Created `docs/test/TEST_CASES.md` mapping `FR-1.1`–`FR-6.4`, `BR-1`–`BR-11`, and key `NFR` items to implemented backend and frontend tests.
- Confirmed `frontend/src/dev/fixtures.js` does not exist.
- Ran `08-visual-design.md` §17 and `05-page-map.md` §6 audits:
  - CSS `font-family` declarations use only `--font-display`, `--font-ui`, and `--font-accent`.
  - Zero hard-coded hex colours outside `frontend/src/styles/tokens.css`.
  - Zero occurrences of `dangerouslySetInnerHTML` in `frontend/src/`.
  - All required exact and dynamic `data-testid` attributes from `05-page-map.md` §6 are present in `frontend/src/`.
- Verified `npm run build` (`vite build`, 60 modules, 130ms) and `npm test`:
  - Backend: `6` test files, `74` tests passed (`b0-health`, `b1-auth`, `b2-workflow`, `b3-comment-filter`, `b3-public-interactions`, `b4-production`).
  - Frontend: `2` test files, `8` tests passed (`route-guards`, `error-display`).
- Verified live production server (`NODE_ENV=production JWT_SECRET=... npm start`):
  - `GET /api/health` → `200 {"status":"ok"}`
  - `GET /api/articles` → `total: 6`, `ids: [6, 5, 4, 3, 2, 1]`
  - `GET /` → `200 text/html; charset=utf-8` (built React app)
  - `GET /article/1` → `200 text/html; charset=utf-8` (SPA fallback)
  - Server stopped cleanly and port `3000` verified free.
- **PRD §6 demo-script walkthrough (steps 1–7) & responsive check:**
  - Headless browser check: neither Google Chrome nor Playwright is installed on this host, so `docs/progress/screens/` screenshots were not generated; responsive behaviour was verified via CSS audit (`overflow-x: clip`, `--tap: 44px`, `env(safe-area-inset-bottom)`, breakpoints `640px`/`767px`/`1023px`/`1024px`, and `Drawer.jsx` `Escape`/`Tab` focus trap).
  - Live `PRD.md` §6 API walkthrough against `NODE_ENV=production npm start` (temporary SQLite DB):
    - Step 1 (Guest): `GET /api/articles` (`200`, `total=6`), category `1` (`total=1`), search `coding` (`[1]`), `GET /api/articles/1` (`200`).
    - Step 2 (Guest like): `401 UNAUTHENTICATED`.
    - Step 3 (`reader_asha`): `like=200`, `badComment=400/banned_word`, `goodComment=201`, `share=200`.
    - Step 4 (`rahul_sen`): `created=201` (`id=13`), `submitted=200 pending`.
    - Step 5 (`editor_anita`): `request-changes(7)=200/modification_required`, `accept(13)=200/published`.
    - Step 6 (`rahul_sen`): `art7_note=true`, `edit11=200`, `resub11=200/pending`.
    - Step 7 (Reader → Publisher): `GET /api/publisher/queue` → `403 FORBIDDEN`.
