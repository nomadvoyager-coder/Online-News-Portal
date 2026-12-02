# N.E.W.S — North. East. West. South

An Online News Portal (ONP) prototype built with React (Vite), Node.js / Express, and SQLite (`better-sqlite3`).

It supports three roles (**Reader**, **Journalist**, and **Publisher**) plus public **Guest** browsing:
- **Public & Readers:** browse Latest and Trending published stories, filter by category, search by title/content/tags, and (when logged in as a Reader) like, share, and post automatically filtered comments.
- **Journalists:** draft, edit, submit for review, recall pending stories, and withdraw articles.
- **Publishers:** review pending submissions, accept to publish, request changes with feedback, reject with a reason, or soft-delete published articles.

---

## Prerequisites

- **Node.js `24.14.1`** (pinned in `.nvmrc` and `package.json` `engines`)
- **npm** (bundled with Node.js)

```bash
nvm use   # optional, if using nvm
node -v   # v24.14.1
```

---

## Setup

Copy `.env.example` to `.env` and install dependencies for both workspaces:

```bash
cp .env.example .env
npm run setup
```

`npm run setup` runs `npm ci` in `backend/` (and `frontend/` when present) using committed lockfiles. `better-sqlite3` installs from a prebuilt binary on supported platforms.

---

## Environment

All supported variables are listed in `.env.example` (never commit `.env`):

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test`, or `production`. |
| `PORT` | `3000` | HTTP server port for the Express API (and built frontend). |
| `JWT_SECRET` | _(ephemeral in dev)_ | Signing secret for JWTs. **In `production`, startup fails if missing, shorter than 32 characters, or left as the `.env.example` placeholder.** |
| `JWT_EXPIRES_IN` | `8h` | JWT lifetime. |
| `DB_PATH` | `./data/onp.sqlite` | SQLite database file path (resolved relative to repo root, or `:memory:`). |
| `PUBLIC_BASE_URL` | `http://localhost:3000` | Base URL used when generating share links (`POST /api/articles/:id/share`). |
| `GOOGLE_CLIENT_ID` | _(empty)_ | Optional Google OAuth 2.0 Web Client ID for Reader Google Sign-In. |
| `MILD_FILTER_ENABLED` | `false` | Set `true` to also reject `mild` slang/taunt terms in comments. |
| `SEED_JOURNALIST_PASSWORD` | _(empty)_ | Production password for seeded journalist accounts (random & logged once if unset). |
| `SEED_PUBLISHER_PASSWORD` | _(empty)_ | Production password for the seeded publisher account (random & logged once if unset). |
| `SEED_READER_PASSWORD` | _(empty)_ | Production password for seeded reader accounts (random & logged once if unset). |

---

## Run

### Development
Runs the Express backend on port `3000` and the Vite dev server on port `5173` (proxying `/api` to `3000`):

```bash
npm run dev
```

### Production / Single-Port Build
Builds the React app to `frontend/dist` and starts the Express server, which serves `frontend/dist` static assets and falls back to `index.html` for non-`/api` `GET` routes while keeping `/api/*` under the API router:

```bash
NODE_ENV=production JWT_SECRET="<at-least-32-random-characters>" npm run build
NODE_ENV=production JWT_SECRET="<at-least-32-random-characters>" npm start
```

### Reset Seed Data (non-production only)
Deletes the SQLite file and recreates + reseeds it (refuses to run when `NODE_ENV=production`):

```bash
npm run seed:reset
```

---

## Seed Accounts

On startup, if the `users` table is empty, the backend automatically seeds 5 users, 8 categories, 12 articles (6 published, 2 pending, 1 draft, 1 rejected, 1 modification requested, 1 deleted), tags, and sample interactions.

In non-production environments, the seeded accounts use these development passwords:

| User ID | Username | Full Name | Role | Dev Password |
|---|---|---|---|---|
| 1 | `rahul_sen` | Rahul Sen | `journalist` | `Journalist@123` |
| 2 | `meera_das` | Meera Das | `journalist` | `Journalist@123` |
| 3 | `editor_anita` | Anita Ghosh | `publisher` | `Publisher@123` |
| 4 | `reader_asha` | Asha Roy | `reader` | `Reader@123` |
| 5 | `reader_imran` | Imran Sheikh | `reader` | `Reader@123` |

In `NODE_ENV=production`, passwords are read from `SEED_JOURNALIST_PASSWORD`, `SEED_PUBLISHER_PASSWORD`, and `SEED_READER_PASSWORD` (or generated randomly and printed once to the server log if unset).

---

## Tests

Run all workspace tests from the repository root:

```bash
npm test
```

Or run backend tests directly (Vitest + Supertest on in-memory SQLite):

```bash
cd backend && npm test
```

---

## Project Structure

```text
NEWS/
  package.json          Root orchestration scripts (setup, dev, build, start, test, seed:reset)
  .env.example          Environment variable template
  .nvmrc                Pinned Node.js version (24.14.1)
  backend/
    package.json        Backend dependencies (express, better-sqlite3, bcryptjs, jsonwebtoken, google-auth-library, dotenv)
    src/
      server.js         Entrypoint (validates production env and starts HTTP server)
      app.js            Express app, API routes, error handler, and frontend/dist static + SPA fallback
      config/           Environment loader (env.js) and comment filter word lists (bannedWords.js)
      db/               SQLite connection, schema.sql, seed.js, seedReset.js
      middleware/       JWT auth/role guards and central error handler
      routes/           auth, journalist, publisher, public, interactions
      services/         DFD-aligned business logic (userManagement, articleManagement, newsSearch, publication, interactions, commentFilter)
      repositories/     Parameterized SQLite queries
      utils/            AppError, ISO time helpers, input validation
    tests/              Vitest + Supertest suites (b0–b4)
  frontend/
    package.json        React + Vite client
    public/seed-images/ Seed article SVG illustrations
    src/                Pages, components, auth context, API client, styles
  docs/
    design/             Frozen specification (requirements, roles/states, schema, API contract, seed data, conventions, comment filter)
    prompts/            Agent task prompts
    progress/           Milestone progress logs
```

---

## Google Sign-In Setup Note

1. Create an OAuth 2.0 **Web application** Client ID in Google Cloud Console and add your local/hosted origin (e.g. `http://localhost:5173` and `http://localhost:3000`) to **Authorized JavaScript origins**.
2. Set `GOOGLE_CLIENT_ID=<your-client-id>` in `.env`.
3. When `GOOGLE_CLIENT_ID` is empty, `GET /api/auth/config` returns `{"google_enabled":false,"google_client_id":null}` and `POST /api/auth/google` returns `503 GOOGLE_NOT_CONFIGURED`. Username/password login and registration remain fully available.
4. Google Sign-In creates and serves **Reader** accounts only (`auth_provider = 'google'`); it never creates or accesses Journalist or Publisher accounts.

---

## Comment Filter Source & Language Note

Automated comment moderation (`backend/src/services/commentFilter.js` + `backend/src/config/bannedWords.js`) checks comments against three lists (`core`, `insults`, and optional `mild` toggled by `MILD_FILTER_ENABLED`):

- **Starter lists (`docs/design/09-comment-filter.md`):** English profanity/insults/internet acronyms/self-harm phrases, plus romanized Hindi/Hinglish and romanized Bengali terms.
- **Merged open-source list:** Vetted profanity and slurs from **LDNOOBW** (*List of Dirty, Naughty, Obscene, and Otherwise Bad Words*, `https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words`), English (`en`) word list, fetched **2026-12-02**. Crime/news vocabulary (e.g. `rape`, `murder`, `kill`, `terror`, `suicide`, `scam`, `fraud`, `corrupt`, `liar`, `thief`) and entries colliding with ordinary English words are excluded so legitimate news discussion is preserved.

---

## Known Limitations

- **Token storage:** JWT is kept in `localStorage` on the client (prototype scope; XSS-sensitive).
- **No rate limiting:** API endpoints do not enforce request throttling.
- **Romanized comment filter only:** The banned-word filter covers English and romanized Hindi/Bengali only; Devanagari and Bengali Unicode scripts are not filtered.
- **Ephemeral SQLite on free hosting:** On free PaaS tiers without persistent disks, SQLite data resets on container restarts (and re-seeds from scratch).
- **Subscriptions not built:** FR-6.1–FR-6.4 (Reader–Journalist subscriptions) are specified as Won't-have in `docs/design/01-requirements.md` and are intentionally unimplemented.

---

## Hosted URL

_Not yet deployed (placeholder: `https://<your-hosted-onp-url>`)._
