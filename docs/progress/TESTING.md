# Testing Progress — N.E.W.S (Independent QA)

## Environment & Baseline Commit
- **Git Commit Tested:** `8f1805a36273c6a01eef8bede0cb69bfb805c739`
- **OS / Runtime:** macOS `26.5.1`, Node `v24.14.1`, npm `11.11.0`
- **Database Isolation:** All automated tests used `:memory:` or `os.tmpdir()` SQLite DBs; Browser E2E used an isolated server (`PORT=3100`, `DB_PATH=/tmp/onp-qa-e2e.sqlite`, cleaned up after run). Production/working `./data/onp.sqlite` was never modified.

## Automated Test Suites (`npm test` — 134/134 Passing)
- **Backend (`7` files, `113` tests passed, `19.02s`):**
  - `b0-health.test.js` (`4`), `b1-auth.test.js` (`17`), `b2-workflow.test.js` (`12`), `b3-comment-filter.test.js` (`19`), `b3-public-interactions.test.js` (`16`), `b4-production.test.js` (`10`)
  - **New Independent Baseline Suite:** `backend/tests/bl-acceptance.test.js` (`35` tests covering boundaries, RBAC matrix, Google OAuth mocks, tie-breaking, concurrent transitions, SQLi, forged JWT, persistence/rollback, log redaction, 100 concurrent requests, out-of-scope routes).
- **Frontend (`3` files, `21` tests passed, `1.21s`):**
  - `error-display.test.jsx` (`2`), `route-guards.test.jsx` (`8`)
  - **New Independent Baseline Suite:** `frontend/tests/bl-components.test.jsx` (`11` tests covering `BL-063`, `BL-067` AM-15, `BL-068`, `BL-070`, `BL-073`, `BL-079` XSS safety).

## Browser E2E & Responsive Verification
- Executed PRD §6 5-minute demo script, keyboard drawer test (`360x800`), and horizontal-overflow checks (`360x800`, `390x844`, `768x1024`, `1024x768`, `1440x900`) on `http://localhost:3100`.
- Screenshot evidence saved at `docs/progress/screens/qa-e2e-final.png`.
- **Blocked:** `BL-089` (hosted URL smoke test — pending Milestone D1 deployment). Live Google OAuth (`BL-068` live) also awaits `GOOGLE_CLIENT_ID`.

## Baseline Summary (`108` cases in `docs/test/TEST_CASES_BASELINE.md`)
- **Pass:** `104`
- **Fail:** `3` (`BL-069` -> DEF-002, `BL-070` -> DEF-001, `BL-076` -> DEF-002 / screenshot count)
- **Blocked:** `1` (`BL-089` pending cloud hosting)
- **Defects Logged:** `4` total in `docs/progress/DEFECTS.md` (1 Major: DEF-001 Tags `Enter` submits form; 3 Minor: DEF-002 `769px` table clipping, DEF-003 initial nav fade delay, DEF-004 duplicate Google email `500`).

## Readiness Recommendation
**Conditionally Ready for Feature Amendments:** The backend API, database integrity, RBAC/ownership guards, atomic state machine, comment filter, and security controls are solid (`113/113` backend tests passing, `0` critical defects). Recommend fixing **DEF-001** (preventing `Enter` in `#field-tags` from submitting the form) and **DEF-002** (`769px` Journalist table action clipping) **before** implementing the proposed amendments in `TEST_CASES_AMENDMENTS.md`.


## Change Pack 1.1 Update (2026-12-03)
- **Automated Suite (`npm test`):** `143/143` passing (`118` backend across `7` files, `25` frontend across `3` files); `npm run build` passed (`60` modules, `184ms`).
- **Defects Resolved:** `DEF-001` (`Save draft` changed to `type="button"` + `form.onSubmit` no-op, verified in browser), `DEF-002` (`.data-table` stacked-card breakpoint moved to `< 1024px`, verified at `769px`), `DEF-003` (removed `.site-nav` fade-in delay, verified on `/`), `DEF-004` (`A5` duplicate email returns `409 GOOGLE_ACCOUNT_CONFLICT`), `AMB-001` (`02-roles-and-states.md` updated to match `04` precedence).
- **Google Sign-In (`GOOGLE_CLIENT_ID` configured in `.env`):** `GET /api/auth/config` returns `google_enabled: true` and GSI `renderButton` mounts on `/login` and `/register` (Reader mode only; hidden in Journalist mode). Automated browser sandbox blocks `accounts.google.com` origin for end-to-end OAuth click-through; live OAuth login should be verified by the human in a regular browser with `http://localhost:3000` in Authorized JavaScript Origins.
