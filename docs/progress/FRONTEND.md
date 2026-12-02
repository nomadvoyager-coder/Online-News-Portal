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
