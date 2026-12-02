# N.E.W.S — North. East. West. South

Online News Portal prototype built with React (Vite), Node/Express, and SQLite.

## Prerequisites
- Node.js `24.14.1` (see `.nvmrc`)

## Setup
```bash
cp .env.example .env
npm run setup
```

## Environment
See `.env.example` for all supported environment variables.

## Run
- Development: `npm run dev` (backend on port `3000`, Vite frontend on port `5173`)
- Production: `npm run build && npm start`

## Seed accounts
_To be documented in milestone B1/B4._

## Tests
```bash
npm test
```

## Structure
- `backend/` — Express API and SQLite database
- `frontend/` — React + Vite client
- `docs/design/` — Frozen specification

## Known limitations
_To be completed in milestone B4._

## Hosted URL
_Not deployed._

## Google setup note
Set `GOOGLE_CLIENT_ID` in `.env` to enable Google Sign-In. When empty, Google login is disabled.
