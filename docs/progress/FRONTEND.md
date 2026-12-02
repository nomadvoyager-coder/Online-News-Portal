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
