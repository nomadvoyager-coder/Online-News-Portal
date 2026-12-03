# Defects Report — N.E.W.S (Independent QA)

**Tested Commit:** `8f1805a36273c6a01eef8bede0cb69bfb805c739`  
**Status Update:** All 4 defects (`DEF-001`–`DEF-004`) and `AMB-001` were **Fixed in Change Pack 1.1** and verified via `143/143` automated tests + live browser re-test.  
**Environment:** macOS `26.5.1`, Node `v24.14.1`, npm `11.11.0`, isolated SQLite DB (`/tmp/onp-qa-e2e.sqlite` + `:memory:`)  
**Policy:** Defects were originally logged without modifying application source code; fixes were subsequently applied under approved Change Pack 1.1.

---

## DEF-001 — Pressing `Enter` in Tags input submits the Journalist article form (`Save draft`)
- **Severity:** Major (Functional)
- **Baseline Case:** `BL-070` (`S7` / `S9` — `frontend/src/pages/ArticleEditorPage.jsx`)
- **Reproducibility:** Always (100%)
- **Steps to Reproduce:**
  1. Log in as `rahul_sen` (`Journalist@123`) and navigate to `/journalist/new`.
  2. Fill in valid Title, Category, and Content (>= 50 chars).
  3. Focus the Tags input (`#field-tags`, placeholder `"Type a tag and press Enter or comma"`).
  4. Type `solar` and press `Enter`.
- **Expected Result:** The tag chip `solar` is added and focus stays in the Tags input so the Journalist can continue editing or click `Submit for review`.
- **Actual Result:** The tag chip `solar` is added, **and** the browser triggers default `<form>` submission (`Save draft`), saving a draft and navigating away to `/journalist` with `"Draft saved"`. (Workaround: typing a comma `,` adds the tag without submitting.)
- **Supporting Evidence:** Observed in live Browser E2E walkthrough on `http://localhost:3100/journalist/new`. Likely missing `e.preventDefault()` on `Enter` in the tag input's `onKeyDown` handler.

---

## DEF-002 — Journalist dashboard table `Actions` column clips buttons at `769px` width
- **Severity:** Minor (Visual / Responsive)
- **Baseline Case:** `BL-069` / `BL-076` (`S6` — `frontend/src/pages/JournalistDashboard.jsx`, `frontend/src/styles/pages.css`)
- **Reproducibility:** Always at `768px–820px` tablet widths
- **Steps to Reproduce:**
  1. Log in as `rahul_sen` and open `/journalist`.
  2. Resize viewport to `769px` wide (just above the `768px` stacked-card breakpoint).
- **Expected Result:** All row action buttons (`View`, `Edit`, `Submit for review`, `Recall`, `Resubmit for review`, `Delete`) are fully visible without clipping.
- **Actual Result:** The desktop table layout renders and clips the right edge of action buttons (`Recall`, `Resubmit for review`, `Open public page`) inside the table container. (At `360px`, rows stack as cards and render cleanly.)
- **Supporting Evidence:** Observed in live Browser E2E & Responsive QA walkthrough on `http://localhost:3100/journalist`.

---

## DEF-003 — Initial `/` navigation renders category nav bar blank during 450ms animation delay
- **Severity:** Minor (Visual / Timing)
- **Baseline Case:** `BL-062` / `BL-077` (`S1` — `frontend/src/styles/base.css` / `components.css`)
- **Reproducibility:** On initial `/` load before `750ms` elapses
- **Steps to Reproduce:**
  1. Navigate directly to `http://localhost:3100/` and inspect/screenshot immediately on DOM load.
- **Expected Result:** Category navigation links appear promptly without looking empty on initial paint.
- **Actual Result:** Because the front-page load animation delays `.site-nav` fade-in (`450ms` delay + `300ms` duration per `08-visual-design.md` §12), the nav bar strip appears visually blank immediately after navigation until the animation completes.
- **Supporting Evidence:** Observed in live Browser E2E walkthrough on `http://localhost:3100/`.

---

## DEF-004 — Google OAuth sign-in with duplicate `email` and different `google_sub` returns `500 INTERNAL_ERROR`
- **Severity:** Minor (Edge Case)
- **Baseline Case:** `BL-014` (`A5` — `backend/src/services/userManagement.js`, `backend/src/db/schema.sql`)
- **Reproducibility:** Always when a pre-existing `google` user row already holds the same `email` and a different `google_sub` signs in
- **Steps to Reproduce:**
  1. Sign in via `POST /api/auth/google` with `sub: "g-sub-1"`, `email: "dup@example.com"`, `email_verified: true`.
  2. Call `POST /api/auth/google` with `sub: "g-sub-2"`, `email: "dup@example.com"`, `email_verified: true`.
- **Expected Result:** Graceful handling (either clear `409` or non-500 error) without exposing an unhandled SQLite constraint failure.
- **Actual Result:** `userRepository.findByGoogleSub` finds no match for `"g-sub-2"` (per `04-api-contract.md` lookup by `google_sub` only), and `createGoogleReader` hits SQLite `UNIQUE constraint failed: users.email`, returning `500 INTERNAL_ERROR`.
- **Supporting Evidence:** Verified in `backend/tests/bl-acceptance.test.js` (`BL-012/013/014`).

---

## Spec Ambiguity Log (Non-Defect)
- **AMB-001 (`BL-050` — `04-api-contract.md` §4.5 vs `02-roles-and-states.md`):**
  - `04-api-contract.md` §4.5 states Publisher endpoints see only `pending` and `published` (other states return `404`), whereas `02-roles-and-states.md` lists `409` for acting on non-pending articles.
  - Current behavior returns `404 NOT_FOUND` for `draft`, `rejected`, `modification_required`, `deleted` and `409 INVALID_STATE` for `published`, which follows `00-INDEX.md` precedence (`04` API contract wins over `02` states).
