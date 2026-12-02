# Test Cases & Requirement Traceability — N.E.W.S

All automated tests run via `npm test` from the repository root (`78` backend tests across `6` suites + `8` frontend tests across `2` suites = `86` passing tests).

## 1. Functional Requirements (FR)

| ID | Priority | Requirement Summary | Implemented Test(s) |
|---|---|---|---|
| FR-1.1 | Login | Visitor registers as Reader with unique username & password | `backend/tests/b1-auth.test.js` (`A1: POST /api/auth/register` — success `201`, `USERNAME_TAKEN` `409`, `400` validation) |
| FR-1.2 | Login | Authenticate by username/password; reject invalid credentials | `backend/tests/b1-auth.test.js` (`A2: POST /api/auth/login` — valid login, `INVALID_CREDENTIALS` `401`) |
| FR-1.3 | Must | Role-based post-login redirect & route guards | `frontend/tests/route-guards.test.jsx` (Guest → `/login?next=...`, wrong role `403`, `next` redirect, role default redirects) |
| FR-1.4 | Should | Logged-in user logs out and ends session | Client-side token removal per `04-api-contract.md` §1 (`frontend/src/components/Header.jsx` `logout-button` clears `onp_token`); `frontend/tests/route-guards.test.jsx` |
| FR-1.5 | Login | Google Sign-In creates/serves Reader accounts | `backend/tests/b1-auth.test.js` (`A5: POST /api/auth/google`, `A6: GET /api/auth/config`) |
| FR-2.1 | Must | Journalist creates article saved as Draft | `backend/tests/b2-workflow.test.js` (`J1: POST /api/journalist/articles`) |
| FR-2.2 | Must | Journalist submits Draft for review (`pending`) | `backend/tests/b2-workflow.test.js` (`J5: POST /api/journalist/articles/:id/submit`) |
| FR-2.3 | Must | Journalist edits & resubmits own `draft` or `modification_required` article | `backend/tests/b2-workflow.test.js` (`J4: PUT /api/journalist/articles/:id`, `409` on `pending`/`published`/`rejected`) |
| FR-2.4 | Must | Journalist views own articles with status and Publisher feedback | `backend/tests/b2-workflow.test.js` (`J2: GET /api/journalist/articles`, `J3: GET /api/journalist/articles/:id`) |
| FR-2.5 | Won't | Journalist view of interaction counts on published articles | Out of scope (Won't per `01-requirements.md`) |
| FR-2.6 | Should | Journalist recalls `pending` to `draft`; soft-deletes own article | `backend/tests/b2-workflow.test.js` (`J6: POST .../recall`, `J7: DELETE /api/journalist/articles/:id`) |
| FR-3.1 | Must | Public feed shows published articles newest first without login | `backend/tests/b3-public-interactions.test.js` (`P2: GET /api/articles` — seed order `6, 5, 4, 3, 2, 1`) |
| FR-3.2 | Should | Filter published articles by category | `backend/tests/b3-public-interactions.test.js` (`P1: GET /api/categories`, `P2` `category_id` filter) |
| FR-3.3 | Must | Search published articles by title, content, or tags | `backend/tests/b3-public-interactions.test.js` (`P2` keyword search + `%`/`_` escaping) |
| FR-3.4 | Must | Full article detail with author, date, category, media, counts, comments | `backend/tests/b3-public-interactions.test.js` (`P3: GET /api/articles/:id`, `P4: GET /api/articles/:id/comments`) |
| FR-3.5 | Should | Trending list ordered by like count | `backend/tests/b3-public-interactions.test.js` (`P2` `sort=trending` — seed order `1, 3, 6, 5, 4, 2`) |
| FR-4.1 | Must | Publisher views queue of `pending` articles (oldest first) | `backend/tests/b2-workflow.test.js` (`R1: GET /api/publisher/queue`) |
| FR-4.2 | Must | Publisher accepts article (`published`, visible to readers) | `backend/tests/b2-workflow.test.js` (`R3: POST /api/publisher/articles/:id/accept`) |
| FR-4.3 | Must | Publisher rejects article with mandatory reason (5–1000 chars) | `backend/tests/b2-workflow.test.js` (`R4: POST /api/publisher/articles/:id/reject`) |
| FR-4.4 | Must | Publisher requests changes with mandatory review note | `backend/tests/b2-workflow.test.js` (`R5: POST /api/publisher/articles/:id/request-changes`) |
| FR-4.5 | Should | Publisher soft-deletes a `published` article | `backend/tests/b2-workflow.test.js` (`R6: DELETE /api/publisher/articles/:id`) |
| FR-5.1 | Must | Reader toggles like on a Published article | `backend/tests/b3-public-interactions.test.js` (`I1: POST /api/articles/:id/like`) |
| FR-5.2 | Must | Reader comments on a Published article | `backend/tests/b3-public-interactions.test.js` (`I2: POST /api/articles/:id/comments`) |
| FR-5.3 | Must | Automatic comment validation & banned-word filter | `backend/tests/b3-comment-filter.test.js` (19 tests covering normalization, whole-word matching, `empty`, `too_long`, `banned_word`, `mild` toggle) |
| FR-5.4 | Must | Reader shares an article (increment counter + return `share_url`) | `backend/tests/b3-public-interactions.test.js` (`I3: POST /api/articles/:id/share`) |
| FR-5.5 | Must | Confirmation message returned for every interaction | `backend/tests/b3-public-interactions.test.js` (`I1`–`I3` response `message` assertions) |
| FR-6.1–6.4 | Won't | Reader subscriptions & Following feed | Out of scope (Won't per `01-requirements.md`) |

## 2. Business Rules (BR)

| ID | Rule Summary | Implemented Test(s) |
|---|---|---|
| BR-1 | Interactions require Reader role and Published article | `backend/tests/b3-public-interactions.test.js` (`401` guest, `403` journalist/publisher, `404` non-published) |
| BR-2 | One like per user per article (toggle) | `backend/tests/b3-public-interactions.test.js` (`I1` toggle & multi-reader test) |
| BR-3 | Automatic comment filtering (`09-comment-filter.md`) | `backend/tests/b3-comment-filter.test.js` (19 unit tests) + `backend/tests/b3-public-interactions.test.js` (`I2`) |
| BR-4 | Reject & Request changes require 5–1000 char reason | `backend/tests/b2-workflow.test.js` (`R4`, `R5` `400` validation) |
| BR-5 | Journalist owns own articles; Publisher cannot edit; Reader cannot open dashboards | `backend/tests/b2-workflow.test.js` (role & ownership `403` checks); `frontend/tests/route-guards.test.jsx` |
| BR-6 | Only Reader role can self-register | `backend/tests/b1-auth.test.js` (`A1` ignores/rejects non-reader roles) |
| BR-7 | Passwords hashed; `password_hash` never returned | `backend/tests/b1-auth.test.js` (`A1`–`A3` omit `password_hash`) |
| BR-8 | Guests can read & search, cannot interact | `backend/tests/b3-public-interactions.test.js` (`P1`–`P4` `200`, `I1`–`I3` `401`) |
| BR-9 | Journalist deletes only own articles (soft delete) | `backend/tests/b2-workflow.test.js` (`J7` ownership & soft-delete) |
| BR-10 | Google sign-in creates/serves Readers only | Schema `CHECK (auth_provider = 'google' AND ... AND role = 'reader')` (`schema.sql:23-24`) + `userRepository.createGoogleReader` + `backend/tests/b1-auth.test.js` (`FR-1.5` reader creation) |
| BR-11 | Password login remains available without Google config | `backend/tests/b1-auth.test.js` (`A2` + `A6` `google_enabled: false`) |

## 3. Non-Functional Requirements (NFR)

| ID | Requirement | Verification |
|---|---|---|
| UI-ERR (`05` §1/§5) | Consistent error display (400 field errors & network retry) | `frontend/tests/error-display.test.jsx` (field errors under inputs + `error-banner` with `Try again`) |
| NFR-3 | Token auth, hashed passwords, role checked on every request | `backend/tests/b1-auth.test.js`, `backend/tests/b2-workflow.test.js`, `backend/tests/b4-production.test.js` (`JWT_SECRET` production guard) |
| NFR-4 | Input validation, parameterized SQL, no `dangerouslySetInnerHTML` | `backend/tests/b2-workflow.test.js`, `backend/tests/b3-public-interactions.test.js`, `08` §17 audit (`0` matches for `dangerouslySetInnerHTML`) |
| NFR-5 | Responsive from 360px wide to desktop; touch targets ≥ 44px | `frontend/src/styles/` audit (`--tap: 44px`, `overflow-x: clip`, `safe-area-inset-bottom`, `@media` breakpoints at `640px`, `767px`, `1023px`, `1024px`) + `Drawer.jsx` keyboard `Escape`/`Tab` focus trap |
| NFR-7 | Soft deletion (`status = 'deleted'`) | `backend/tests/b2-workflow.test.js` (`J7`, `R6`) |
| NFR-9 | Node.js + SQLite single-process production serving | `backend/tests/b0-health.test.js`, `backend/tests/b4-production.test.js`, live `npm start` smoke test |
| NFR-11 | Google sign-in never returns email or stores Google tokens | `backend/tests/b1-auth.test.js` (`A5`) |
