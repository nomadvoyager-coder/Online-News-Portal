# Frontend Progress — N.E.W.S

## Milestone F0: Frontend Scaffold, Visual Tokens, Newsprint & Layout — DONE

### Summary
- Scaffolded `frontend/package.json` with exact pinned versions (`react` 19.3.1, `react-dom` 19.3.1, `react-router-dom` 7.18.7, `@fontsource-variable/inter` 5.3.0, `@fontsource/instrument-serif` 5.3.0, `@fontsource/poppins` 5.3.0, `vite` 8.4.1, `@vitejs/plugin-react` 6.3.1, `vitest` 5.1.2, `@testing-library/react` 16.3.3, `@testing-library/jest-dom` 8.0.0, `jsdom` 31.0.1) and committed `frontend/package-lock.json`.
- Configured `frontend/vite.config.js` with `/api` dev proxy to `http://localhost:3000`, Vitest `jsdom` environment, and a `transformIndexHtml` hook to preload the bundled Instrument Serif `.woff2` font.
- Implemented `src/styles/tokens.css`, `src/styles/base.css`, and `src/styles/components.css`:
  - Exact palette and `--paper-shade: #ddd8cc`, percent-encoded `--grain` SVG data URI, paper lights, 12-column `.sheet` rhythm on desktop, no pure `#fff` page/card backgrounds, `prefers-reduced-motion: reduce`, and responsive tables-to-cards / bottom-sheet dialogs below `768px`.
- Implemented `src/labels.js`, `src/api.js` (`apiFetch`, `ApiError`, `onp_token`, 401 session-expiry redirect handler), `src/auth/AuthContext.jsx` (A3 session restore, renders nothing until complete), and `src/auth/RouteGuards.jsx` (`RequireRole`, `GuestOnly`).
- Implemented `src/components/Layout.jsx`, `Header.jsx`, `Drawer.jsx` (focus trap, Esc, `role="dialog" aria-modal="true"`), `Footer.jsx`, `Toast.jsx`, `ConfirmDialog.jsx`, `ErrorBanner.jsx`, `Skeleton.jsx`, and `Icons.jsx` (inline SVGs only), including all global `data-testid`s from `05-page-map.md` §6.
- Wired S1–S12 routes in `src/App.jsx` with clean placeholders for F1/F2.

### Verification
- `cd frontend && npm ci`: passed (98 packages installed).
- `cd frontend && npm run build`: passed (Vite production build succeeded, `dist/index.html` + assets emitted).
- `cd frontend && npm test`: passed (`vitest run --passWithNoTests`).


## Milestone F1: 6 Seed SVGs & Public Pages (S1, S2, S3, S12) — DONE

### Summary
- Created 6 cohesive editorial woodcut + halftone `<pattern>` SVG illustrations (`frontend/public/seed-images/seed-1.svg` to `seed-6.svg`), all `1200×675`, 3.2 KB – 5.3 KB each (≤ 20 KB), no `<text>`, no external references, using only `--ink` (`#16140f`), `--paper-shade` (`#ddd8cc`), `--paper-light` (`#f2efe8`), and `--crimson` (`#b3122b`).
- Implemented `src/utils/format.js` (`formatDateTime` in `en-IN`, `isWithin24Hours`, `isImageMediaUrl`, `isSafeExternalUrl`), `src/components/ArticleMedia.jsx` (AM-15 image/external link handling + halftone no-image panel with italic category label), and `src/components/ArticleCard.jsx` (`data-testid="article-card"`).
- Implemented `src/pages/FrontPage.jsx` (S1: blush hero panel with lead + 3 side items + "Latest" dot if `<24h`, 8-col card grid + 4-col Trending, URL-backed pagination, empty/error/skeleton states), `src/pages/SearchPage.jsx` (S2: 2–100 char client check, total count heading, pagination), `src/pages/ArticlePage.jsx` (S3: single `66ch` column, drop cap on first paragraph, clickable tag links, role-variant interaction bar fixed to bottom on phones with safe-area padding, 180ms like pop, share clipboard + read-only fallback, comments with 500-char counter, `COMMENT_REJECTED` inline error preserving text, Load more, Publisher Delete with R6 confirm), and `src/pages/NotFoundPage.jsx` (S12).
- Added `src/styles/pages.css` using only CSS custom properties from `tokens.css` and the three font families, and wired S1/S2/S3/S12 in `src/App.jsx`.

### Verification
- `cd frontend && npm run build`: passed (52 modules transformed, Vite production build succeeded in 127ms).
- `cd frontend && npm test`: passed (`vitest run --passWithNoTests`).
- Token & safety checks: zero hard-coded hex colours outside `tokens.css`, zero `dangerouslySetInnerHTML`, all `font-family` declarations use `--font-display`, `--font-ui`, or `--font-accent`.


## Milestone F2: Auth Pages & Journalist/Publisher Panels (S4–S11) — DONE

### Summary
- Implemented `src/components/GoogleSignInSection.jsx`, `src/pages/LoginPage.jsx` (S4), and `src/pages/RegisterPage.jsx` (S5), plus `getPostLoginPath` in `src/auth/RouteGuards.jsx`:
  - `GET /api/auth/config` gates the Google Sign-In section; loads `https://accounts.google.com/gsi/client` in JS callback mode and posts `credential` to `POST /api/auth/google` (`A5`) with 401/503 error handling.
  - Validates `next` query param (starts with `/` and not `//`), falling back to role-based defaults (`/` for Reader, `/journalist` for Journalist, `/publisher` for Publisher).
  - Register checks password confirmation client-side without sending it to `A1`, and displays `USERNAME_TAKEN` under the username input.
- Implemented Journalist panel:
  - `src/pages/JournalistDashboard.jsx` (S6): status filter tabs (`All`, `Draft`, `Pending review`, `Changes requested`, `Published`, `Rejected`), 100-char review note preview for rejected/changes-requested rows, status-dependent actions (`View`, `Edit`, `Submit/Resubmit for review`, `Recall`, `Open public page`, `Delete` with confirm dialog), `409` status-changed toast + reload, and pagination.
  - `src/pages/ArticleEditorPage.jsx` (S7 & S9): category select from `P1`, 20,000-char content counter, tag chip input (Enter/comma, max 5, 2–30 chars), `Save draft` (`J1`), `Save changes` (`J4`), `Submit/Resubmit for review` (`J5`) with safe-failure navigation/retention on S9 so user text is never lost, and Publisher feedback box on S9 for `modification_required`.
  - `src/pages/JournalistArticlePage.jsx` (S8): read-only preview with drop-cap body, status chip, Publisher feedback box (`review_note` + `reviewed_at`), and status-dependent actions.
- Implemented Publisher panel:
  - `src/pages/PublisherQueuePage.jsx` (S10): oldest-first paginated queue (`R1`) with clickable rows and `View` buttons.
  - `src/pages/PublisherReviewPage.jsx` (S11): read-only review article (`R2`), sticky/fixed bottom action bar (`Accept`, `Request changes`, `Reject`), `Publish this article now?` confirm dialog (`R3`), accessible reason modal with 5–1000 char validation (`R4`/`R5`), and `409`/`404` redirect to `/publisher` with `"This article is no longer pending."` toast.
- Wired all S4–S11 routes in `src/App.jsx` and added auth/desk/editor/review styles to `src/styles/pages.css` using only CSS tokens and the three font families.

### Verification
- `cd frontend && npm run build`: passed (60 modules transformed, Vite production build succeeded in 139ms).
- Token & safety checks: zero hard-coded hex colours outside `tokens.css`, zero `dangerouslySetInnerHTML`.


## Milestone F3: Frontend Tests, Quality Gate & Production Verification — DONE

### Summary
- Added `frontend/tests/route-guards.test.jsx` (`6` tests) and `frontend/tests/error-display.test.jsx` (`2` tests).
- Verified `frontend/src/dev/fixtures.js` is not present.
- Completed `08-visual-design.md` §17 & `05-page-map.md` §6 audits:
  - All `font-family` declarations use `--font-display`, `--font-ui`, or `--font-accent` only.
  - Zero hard-coded hex colours outside `frontend/src/styles/tokens.css`.
  - Zero `dangerouslySetInnerHTML` in `frontend/src/`.
  - All required `data-testid` attributes from `05-page-map.md` §6 verified present in `frontend/src/`.
- Verified `npm run build` (`vite build`, 60 modules) and `npm test` (`74` backend + `8` frontend = `82` tests passing), plus live `NODE_ENV=production npm start` serving `/`, `/article/1`, `/api/health`, and `/api/articles`.
- **Responsive & keyboard audit (headless browser unavailable):** Neither Google Chrome nor Playwright is installed on this host, so pixel screenshots in `docs/progress/screens/` were not captured. Verified via CSS & component inspection:
  - No horizontal scroll at 360px/390px: `base.css` sets `overflow-x: clip` on `body`; breakpoints cover `max-width: 640px`, `max-width: 767px`, `768px–1023px`, and `min-width: 1024px` (`.sheet` `1440px` max-width).
  - Touch targets & safe area: `tokens.css` defines `--tap: 44px`; bottom interaction bar (`pages.css:614`) and publisher review action bar (`pages.css:1015`) apply `env(safe-area-inset-bottom)`.
  - Keyboard drawer: `Drawer.jsx` uses `role="dialog" aria-modal="true"`, closes on `Escape`, and traps `Tab` focus.
- **"Remove one accessory" (`08-visual-design.md` §17.2):** Kept header/card/article chrome strictly minimal — no category pill borders on cards, no card shadows, and no decorative icons beyond inline SVGs for menu, search, like, and share.
