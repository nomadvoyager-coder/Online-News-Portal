# 07. Repository, conventions and environment

## Layout
```
ONP/
  README.md  AGENTS.md  .gitignore  .env.example  package.json   (root scripts only)
  .agents/rules/onp.md                                           (copy of AGENTS.md, for Antigravity)
  docs/
    design/        (frozen specification, read-only for agents; reference/ stays local, see .gitignore)
    prompts/       (agent task prompts)
    progress/      (agents write BACKEND.md, FRONTEND.md, TESTING.md, DEFECTS.md here)
    test/          (TEST_CASES.md written by the testing agent)
  backend/
    package.json
    src/ server.js  app.js  config/(env.js, bannedWords.js)  db/(connection.js, schema.sql, seed.js)
         middleware/(auth.js, errorHandler.js)  routes/  services/  repositories/  utils/(errors.js, time.js, validate.js)
    tests/
  frontend/
    package.json
    public/seed-images/
    src/ main.jsx  App.jsx  api.js  labels.js  styles/(tokens.css, base.css, components.css)
         auth/  components/  pages/  dev/(fixtures.js, temporary)
  e2e/             (optional browser tests)
```
`backend/src/db/schema.sql` is a copy of `docs/design/03-schema.sql` (byte for byte).

## Stack pins
| Item | Rule |
|---|---|
| Node | A current LTS release, pinned in `engines` and `.nvmrc`. In milestone B0 run `npm ci` on a clean checkout and confirm `better-sqlite3` installs from a prebuilt binary. If it does not, stop and report. |
| Modules | ES modules (`"type": "module"`) in backend and frontend |
| Backend deps | `express`, `better-sqlite3`, `bcryptjs`, `jsonwebtoken`, `google-auth-library`, `dotenv`. Dev: `vitest`, `supertest` |
| Frontend deps | `react`, `react-dom`, `react-router-dom`, `@fontsource-variable/inter`, `@fontsource/instrument-serif`, `@fontsource/poppins`. Dev: `vite`, `@vitejs/plugin-react`, `vitest`, `@testing-library/react`, `jsdom` |
| Not used | CORS package, `helmet`, rate limiting, ORMs, Redux, UI kits, icon libraries (inline SVG), CSS frameworks, Google wrapper libraries |
| Versions | Exact versions, lock files committed, installs with `npm ci` |

## Backend architecture (maps to the DFD)
Routes call services, services call repositories. Routes validate input and shape output, never contain SQL. Services hold business rules. Repositories hold all SQL.
| DFD process | Service file |
|---|---|
| 0.1 User Management | `userManagement.js` |
| 0.2 Article Management | `articleManagement.js` |
| 0.3 News Searching | `newsSearch.js` |
| 0.4 Publication/Deletion | `publication.js` |
| 0.5 Interactions | `interactions.js`, with `commentFilter.js` (0.5.3) |
| 0.6 Subscription | none |

Hard rules: parameterized SQL only; one atomic conditional UPDATE per state transition; like toggle in a transaction; tags updated in the same transaction as the article; `PRAGMA foreign_keys = ON` on every connection; services throw `AppError(status, code, message, fields?)` and one central handler formats errors; unknown errors become 500 `INTERNAL_ERROR` with a generic message; never select `password_hash` into a response; log one line per request (method, path, status, ms) and never log passwords, tokens, Google credentials or comment text.

## Environment (`.env.example`, committed; `.env` never)
```
NODE_ENV=development
PORT=3000
JWT_SECRET=replace-with-a-long-random-string-of-at-least-32-characters
JWT_EXPIRES_IN=8h
DB_PATH=./data/onp.sqlite
PUBLIC_BASE_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
MILD_FILTER_ENABLED=false
SEED_JOURNALIST_PASSWORD=
SEED_PUBLISHER_PASSWORD=
SEED_READER_PASSWORD=
```
In production the server refuses to start if `JWT_SECRET` is missing, shorter than 32 characters or still the placeholder. In development a missing secret becomes a random one with a warning. `.gitignore`: `node_modules`, `.env`, `data/`, `*.sqlite`, `dist`, `.DS_Store`, `docs/design/reference/`.

## Root scripts
| Command | Does |
|---|---|
| `npm run setup` | `npm ci` in backend and frontend |
| `npm run dev` | Backend on 3000 and Vite on 5173 (proxying `/api`) |
| `npm run build` | Builds the frontend to `frontend/dist` |
| `npm start` | Runs the backend, which serves `frontend/dist` and falls back to `index.html` for non-API routes |
| `npm test` | Backend and frontend tests |
| `npm run seed:reset` | Reset and reseed (refuses in production) |

## Collaboration rules
- Directory ownership replaces branches when agents share one working copy: backend agent edits only `/backend` (plus root scaffolding in B0), frontend agent only `/frontend`, testing agent only test files and `/e2e`. Each agent commits only its own paths (`git add backend`).
- `docs/design` is read-only. Contradictions go to `docs/design/CHANGE_REQUESTS.md`.
- Commit messages: `feat(backend): ...`, `fix(frontend): ...`, `test: ...`.
- An agent that finds a contradiction stops and reports; it does not choose silently.

## Tests
- Test names start with the requirement they verify: `FR-4.2: publisher accepts a pending article`. Business rules use `BR-n`, non-functional `NFR-n`.
- Backend tests run on in-memory SQLite (`DB_PATH=:memory:`) seeded per `06-seed-data.md`.
- Required suites: auth, permission matrix (every role against every endpoint), state machine (every legal and illegal transition), public visibility (drafts never leak), interactions, search and trending order, validation, comment filter, one full life-cycle test.
- Frontend: a few component tests (route guards, error display). Browser tests are optional.

## README must contain
What it is, prerequisites, setup, environment, run, seed accounts table, tests, structure, **known limitations**, hosted URL, Google setup note.
