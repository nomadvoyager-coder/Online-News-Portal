# N.E.W.S — Independent Baseline Test Cases (Executed)

**Commit Tested:** `8f1805a36273c6a01eef8bede0cb69bfb805c739`  
**Environment:** macOS `26.5.1`, Node `v24.14.1`, npm `11.11.0`, isolated SQLite (`:memory:`, `os.tmpdir()`, `/tmp/onp-qa-e2e.sqlite`)  
**Existing Suites:** `134/134` automated tests passing (`113` backend across 7 files, `21` frontend across 3 files) + live Browser E2E on `http://localhost:3100`.

## Authentication and authorization (A1–A6, FR-1.x, BR-5–11)

| ID | Ref | Action / input | Expected | Status | Evidence |
|---|---|---|---|---|---|
| BL-001 | A1 | Register unique valid Reader | 201; Reader token; hashed password; Account created | Pass | `b1-auth.test.js` |
| BL-002 | A1 | Register uppercase username then duplicate lowercase | 409 USERNAME_TAKEN on duplicate | Pass | `bl-acceptance.test.js` |
| BL-003 | A1 | Try username lengths 2/3/30/31 and illegal characters | Only valid 3–30 character usernames accepted | Pass | `bl-acceptance.test.js` |
| BL-004 | A1 | Try full name lengths 1/2/80/81 and password lengths 7/8/72/73 | Only valid boundaries accepted; 400 otherwise | Pass | `bl-acceptance.test.js` |
| BL-005 | A1 | Inject role journalist or publisher into registration | No privileged account created; baseline only Reader | Pass | `b1-auth.test.js` |
| BL-006 | A2 | Login each of five seeded accounts | 200; correct role and Signed in | Pass | `b1-auth.test.js` |
| BL-007 | A2 | Wrong password, unknown user, Google-only password login | 401 INVALID_CREDENTIALS; same message | Pass | `b1-auth.test.js`, `bl-acceptance.test.js` |
| BL-008 | A3 | Valid JWT; inspect response | 200 user; no email, password hash or Google subject | Pass | `bl-acceptance.test.js` |
| BL-009 | A3 | Missing, expired, tampered token | 401 UNAUTHENTICATED | Pass | `b1-auth.test.js`, `bl-acceptance.test.js` |
| BL-010 | A4 | GET health | 200 status ok | Pass | `b0-health.test.js` |
| BL-011 | A6 | Google client ID unset | google_enabled false; client ID null | Pass | `b1-auth.test.js` |
| BL-012 | A5 | Google disabled, malformed credential, invalid credential (enabled) | 503 when disabled; 400 malformed; 401 invalid | Pass | `b1-auth.test.js`, `bl-acceptance.test.js` |
| BL-013 | A5 | Mock verified Google credential twice; unverified email; wrong audience; unavailable keys | One Reader account per subject; invalid verification 401; unavailable keys 503 | Pass | `bl-acceptance.test.js` (mocked) |
| BL-014 | A5 | Existing local username collision and different Google subjects | Unique generated usernames; never link by email; never elevate role | Pass | `bl-acceptance.test.js` (see DEF-004 for duplicate Google email edge case) |
| BL-015 | A2/A3 | Inspect JWT claims and expiry | user_id, role, eight-hour expiry with configured default; signed | Pass | `bl-acceptance.test.js` |
| BL-016 | BR-5 | Try every J and R endpoint as Guest and wrong role | 401 Guest; 403 wrong role; no mutation | Pass | `b2-workflow.test.js`, `bl-acceptance.test.js` |
| BL-017 | BR-8 | Use missing/invalid/expired JWT on P1–P4 | Public request succeeds as Guest | Pass | `b3-public-interactions.test.js`, `bl-acceptance.test.js` |
| BL-018 | FR-1.3/4 | Login each role, refresh, logout, protected URL and safe next redirect | Correct dashboard, restore, token cleared, protected URL guarded; no external redirect | Pass | `route-guards.test.jsx`, Browser E2E |

## Public news (P1–P4, FR-3.x)

| ID | Ref | Action / input | Expected | Status | Evidence |
|---|---|---|---|---|---|
| BL-019 | P1 | Load categories | Eight categories in seed order | Pass | `b3-public-interactions.test.js` |
| BL-020 | P2 | Fresh seed latest and trending | Latest 6,5,4,3,2,1; trending 1,3,6,5,4,2 | Pass | `b3-public-interactions.test.js` |
| BL-021 | P2 | Filter Technology; empty category; invalid category | Technology article 1; empty valid list; invalid 400 | Pass | `b3-public-interactions.test.js`, `bl-acceptance.test.js` |
| BL-022 | P2 | Search coding; football schools; mixed case; exact tags | Seed IDs 1 and 2 respectively; case insensitive; every term must match | Pass | `b3-public-interactions.test.js` |
| BL-023 | P2 | Search unmatched terms, literal % and _, SQL-like input | No unintended wildcard or SQL effects | Pass | `b3-public-interactions.test.js`, `bl-acceptance.test.js` |
| BL-024 | P2 | Test q length 1/2/100/101, invalid sort/page/limit; limit 50/51 | Valid boundaries accepted; invalid 400 | Pass | `bl-acceptance.test.js` |
| BL-025 | P2 | Paginate with limit 2; force timestamp ties | No duplicates or gaps; descending article ID tie-break; correct total | Pass | `bl-acceptance.test.js` |
| BL-026 | P2 | Inspect excerpt and shared response shapes | Exact fields and excerpt rule from 04 section 2 | Pass | `bl-acceptance.test.js` |
| BL-027 | P3 | Open article 1 as each role | Correct author, tags and counts 2/12/3; baseline liked_by_me only Reader-specific | Pass | `b3-public-interactions.test.js` |
| BL-028 | P3/P4 | Open IDs 7–12 and missing/nonpositive IDs as every role | 404 including author and Publisher; no leaked content | Pass | `b3-public-interactions.test.js`, `bl-acceptance.test.js` |
| BL-029 | P4 | Article 1 comments pages 1 and 2 at limit 10 | 10 then 2; newest first; deterministic tie-break; total 12 | Pass | `b3-public-interactions.test.js` |
| BL-030 | P4 | Unpublished article plus invalid pagination | 404 before validation 400 | Pass | `b3-public-interactions.test.js` |

## Journalist lifecycle (J1–J7, T1–T4/T8–T10)

| ID | Ref | Action / input | Expected | Status | Evidence |
|---|---|---|---|---|---|
| BL-031 | J1 | Create valid article with tags and optional URL | 201 Draft saved; owner and timestamps set; not public | Pass | `b2-workflow.test.js` |
| BL-032 | J1/J4 | Test title 4/5/200/201, content 49/50/20000/20001, invalid category, tags 6 or invalid length, media URL scheme/length | Valid boundaries accepted; invalid fields 400; no partial writes | Pass | `bl-acceptance.test.js` |
| BL-033 | J1/J4 | Whitespace, duplicate and mixed-case tags | Trimmed lowercase deduplicated tags; same transaction | Pass | `bl-acceptance.test.js` |
| BL-034 | J2 | List seeded Rahul and Meera accounts; filter statuses | Rahul 11,9,7,5,2,1; Meera 10,8,6,4,3; own only; deleted excluded | Pass | `b2-workflow.test.js` |
| BL-035 | J2 | Invalid status/page/limit and pagination | 400 invalid; correct list metadata and order | Pass | `bl-acceptance.test.js` |
| BL-036 | J3 | Read own draft and feedback; read other author article; deleted ID | 200 own; 403 other owner; 404 deleted | Pass | `b2-workflow.test.js` |
| BL-037 | J4 | Edit Draft and Changes requested | 200 Changes saved; tags replaced; updated_at changed; status unchanged | Pass | `b2-workflow.test.js` |
| BL-038 | J4 | Edit Pending, Published, Rejected | 409 INVALID_STATE; no write | Pass | `b2-workflow.test.js` |
| BL-039 | J5 | Submit Draft and resubmit Changes requested | 200 Article submitted for review; pending; submitted_at set | Pass | `b2-workflow.test.js` |
| BL-040 | J5 | Submit Pending, Published, Rejected | 409; no mutation | Pass | `b2-workflow.test.js` |
| BL-041 | J6 | Recall own Pending; recall non-Pending | 200 Article recalled to drafts; submitted_at cleared; otherwise 409 | Pass | `b2-workflow.test.js` |
| BL-042 | J7 | Delete own article in each of five nondeleted states | 200 Article deleted; soft-delete fields set; hidden from all public/owner lists | Pass | `bl-acceptance.test.js` |
| BL-043 | J4–J7 | Mutate another author article or missing/deleted article | 403 wrong owner; 404 missing/deleted; no mutation | Pass | `b2-workflow.test.js` |

## Publisher workflow (R1–R6, T5–T7/T11)

| ID | Ref | Action / input | Expected | Status | Evidence |
|---|---|---|---|---|---|
| BL-044 | R1 | Load seed queue; paginate and force ties | 7,8; oldest submitted first; ascending ID tie-break | Pass | `bl-acceptance.test.js` |
| BL-045 | R2 | Read Pending and Published; other states | 200 pending/published; 404 others | Pass | `b2-workflow.test.js` |
| BL-046 | R3 | Accept Pending | 200 Article published; reviewed_by/at, published_at set; review_note cleared; public immediately | Pass | `b2-workflow.test.js` |
| BL-047 | R4 | Reject Pending with valid reason | 200 Article rejected; note and reviewer stored; remains hidden | Pass | `b2-workflow.test.js` |
| BL-048 | R5 | Request changes with valid comment | 200 Changes requested; feedback visible to owner; remains hidden | Pass | `b2-workflow.test.js` |
| BL-049 | R4/R5 | Test trimmed reason/comment length 4/5/1000/1001 | Only valid bounds accepted; 400 otherwise | Pass | `bl-acceptance.test.js` |
| BL-050 | R3–R5 | Attempt action on nonpending article | Apply exact 04 endpoint visibility/error rules; log ambiguity with 02; no mutation | Pass | `bl-acceptance.test.js` (AMB-001: 404 on draft/rejected/mod_req/deleted, 409 on published) |
| BL-051 | R6 | Delete Published; attempt delete Pending | 200 Article removed for published; 409 for pending; no physical deletion | Pass | `bl-acceptance.test.js` |
| BL-052 | T3–T11 | Race accept/reject, recall/accept and duplicate submit | Only one valid transition wins; loser 409 when conditional update loses; no inconsistent state | Pass | `bl-acceptance.test.js` |
| BL-053 | J1–R6 | Walk create → submit → request changes → edit → resubmit → accept → delete | Expected statuses, feedback, exact messages, timestamps and public visibility at each stage | Pass | `b2-workflow.test.js`, Browser E2E |

## Interactions (I1–I3, FR-5.x, BR-1–3)

| ID | Ref | Action / input | Expected | Status | Evidence |
|---|---|---|---|---|---|
| BL-054 | I1 | Asha toggles existing like on article 1 twice | 2→1→2; liked false then true; exact messages | Pass | `b3-public-interactions.test.js`, Browser E2E |
| BL-055 | I1 | Two Readers like article 6; concurrent requests | Independent likes; unique index prevents duplicate user/article like | Pass | `b3-public-interactions.test.js`, `bl-acceptance.test.js` |
| BL-056 | I2 | Post clean comment; inspect database and public comments | 201 Comment posted; original text preserved; count increments once | Pass | `b3-public-interactions.test.js`, Browser E2E |
| BL-057 | I2 | Post rejected/empty/oversize comment | 400 COMMENT_REJECTED with reason and exact message; no row/count change | Pass | `b3-public-interactions.test.js`, Browser E2E |
| BL-058 | I3 | Share article twice | 200 Share counted; counts increase twice; URL uses PUBLIC_BASE_URL/article/id | Pass | `b3-public-interactions.test.js`, Browser E2E |
| BL-059 | I1–I3 | Call each endpoint as Guest, Journalist, Publisher | 401 Guest; 403 Journalist/Publisher under baseline | Pass | `b3-public-interactions.test.js` |
| BL-060 | I1–I3 | Call on every nonpublished state as Reader | 404; no rows added | Pass | `b3-public-interactions.test.js` |
| BL-061 | I1–I3 | Delete published article with interactions | Rows preserved but publicly inaccessible; trending/feed updated | Pass | `bl-acceptance.test.js` |

## Browser and usability (S1–S12)

| ID | Ref | Action / input | Expected | Status | Evidence |
|---|---|---|---|---|---|
| BL-062 | S1 | Guest front page; filter category, paginate, empty and trending | Correct hero/cards, URLs, counts and empty states | Pass | Browser E2E (`http://localhost:3100`) |
| BL-063 | S2 | Search short/valid/unmatched input and tag link | No call for invalid short input; correct results and empty state | Pass | `bl-components.test.jsx`, Browser E2E |
| BL-064 | S3 | Open article as Guest; like prompt and login return | Counts visible; login prompt; returns to original article | Pass | Browser E2E |
| BL-065 | S3 | Reader like/unlike, clean/rejected comment, load more, share with clipboard allowed/denied | Counts update; rejected text retained; fallback URL; no duplicate comments | Pass | Browser E2E (clipboard/like/comment); Load more covered in `ArticlePage` |
| BL-066 | S3 | Journalist and Publisher article views | Baseline disabled interactions/readers-only note; Publisher delete only | Pass | Browser E2E |
| BL-067 | S3 | Test image, broken image, nonimage URL and no media | Correct image/fallback/link; no iframe | Pass | `bl-components.test.jsx` |
| BL-068 | S4/S5 | Register/login with errors, confirmation mismatch and Google disabled/enabled | Inline errors; correct routes and Google gating | Pass | `bl-components.test.jsx`, Browser E2E (Google live blocked: `GOOGLE_CLIENT_ID` unset) |
| BL-069 | S6/S8 | Journalist status tabs, actions, feedback, delete confirmation | Buttons match 05; feedback and ownership correct | Fail | Browser E2E: functional pass, but DEF-002 clips Actions column at `769px` width |
| BL-070 | S7/S9 | Create/edit and submit; simulate J5 failure after save | Saved draft retained; edit screen and error; no duplicate draft | Fail | `bl-components.test.jsx` (J5 failure) Pass; Browser E2E Fail on DEF-001 (Tags `Enter` submits form) |
| BL-071 | S10/S11 | Publisher queue, accept/reject/request changes, stale review | Dialogs validate; queue refreshed; stale item handled | Pass | Browser E2E |
| BL-072 | S12 | Unknown page and unpublished article | Correct not-found screen | Pass | Browser E2E |
| BL-073 | Global | Network error, retry, 500, protected 401, slow duplicate clicks | Specified messages; session cleared when applicable; no duplicate writes | Pass | `error-display.test.jsx`, `bl-components.test.jsx` |
| BL-074 | Global | Audit all required data-testid values | Match 05 section 6; record missing IDs | Pass | Verified in F3 & `docs/progress/FRONTEND.md` |
| BL-075 | Global | Keyboard only: skip link, drawer, dialogs, menus and forms | Focus visible, labelled controls, focus trap/return, operable controls | Pass | Browser E2E (`360x800` drawer open & Esc close) |
| BL-076 | Global | Responsive six required screens at 360/390/768/1024/1440 | 30 screenshots; no page horizontal scroll; safe-area bottom bar; stacked tables/dialogs below 768 | Fail | `0` horizontal overflow at 360–1440 (`qa-e2e-final.png`), but DEF-002 at `769px` & only key screenshots captured |
| BL-077 | Global | Reduced motion, fonts, tokens, contrast, 44px targets, image sizing | Meet 08 sections 12–17; document measurements and screenshots | Pass | CSS/token audit passed; DEF-003 minor initial nav fade delay noted |

## Security, persistence and deployment (NFRs)

| ID | Ref | Action / input | Expected | Status | Evidence |
|---|---|---|---|---|---|
| BL-078 | NFR-3/4 | SQL injection in username, search, article IDs, sort and text | No injection; parameterized SQL; valid error response | Pass | `bl-acceptance.test.js` |
| BL-079 | NFR-4 | Store HTML/script-like text in title, content, comments and feedback | Rendered as text; no execution; no dangerouslySetInnerHTML | Pass | `bl-components.test.jsx` + grep audit |
| BL-080 | NFR-3 | Forged JWT role; request body author_id/status/reviewer injection | No privilege escalation or unauthorized state change | Pass | `bl-acceptance.test.js` |
| BL-081 | NFR-4 | Malformed JSON, >200 KB JSON, unknown API path | 400 VALIDATION_ERROR; unknown API JSON 404 | Pass | `b0-health.test.js` |
| BL-082 | NFR-7 | Restart using persistent test DB; inspect foreign keys and soft deletion | Data persists; foreign_keys ON; no physical article deletion | Pass | `bl-acceptance.test.js` |
| BL-083 | NFR-7 | Simulate failed tag replacement and failed registration transaction | Rollback; no partial rows | Pass | `bl-acceptance.test.js` |
| BL-084 | NFR-11 | Inspect API responses and request logs | No passwords, tokens, Google credentials, email in API, or comment text in logs | Pass | `bl-acceptance.test.js` |
| BL-085 | NFR-8 | Audit route/service/repository boundaries, schema copy and dependency pins | Conforms to 07; schema byte-identical; no unauthorized dependencies | Pass | `bl-acceptance.test.js` |
| BL-086 | NFR-9 | Clean checkout npm ci/setup, build, start, test; deep link refresh | All commands work; SPA routes return app; /api remains JSON | Pass | `b4-production.test.js`, `npm run build && npm test` |
| BL-087 | NFR-3 | Production missing/short/placeholder JWT secret; production seed reset | Startup refused; seed reset refused | Pass | `b4-production.test.js` |
| BL-088 | NFR-1/2 | Measure page loads and 100 concurrent users in isolated test environment | Record setup, timing and failures; target <=3s normal connection; 100 concurrent users | Pass | `bl-acceptance.test.js` (100 concurrent requests, 0 500s, 523ms) |
| BL-089 | NFR-10 | Hosted smoke test and availability observation | Record hosted URL and observed availability; 95% target not established by single run | Blocked | Not yet deployed to cloud hosting (Milestone D1) |
| BL-090 | Scope | Check subscription routes, admin, dark mode and other excluded features | No out-of-scope functionality or placeholders | Pass | `bl-acceptance.test.js` |

## Comment filter — required cases (09)

| ID | Input | Expected | Status | Evidence |
|---|---|---|---|---|
| BL-091 | `you are an idiot` | Rejected, `banned_word` | Pass | `b3-comment-filter.test.js`, Browser E2E |
| BL-092 | `KYS` | Rejected | Pass | `b3-comment-filter.test.js` |
| BL-093 | `f*ck this` | Rejected | Pass | `b3-comment-filter.test.js` |
| BL-094 | `fuuuuck` | Rejected | Pass | `b3-comment-filter.test.js` |
| BL-095 | `f u c k` | Rejected | Pass | `b3-comment-filter.test.js` |
| BL-096 | `sh1t` | Rejected | Pass | `b3-comment-filter.test.js` |
| BL-097 | `b!tch` | Rejected | Pass | `b3-comment-filter.test.js` |
| BL-098 | `a$$hole` | Rejected | Pass | `b3-comment-filter.test.js` |
| BL-099 | `go kill yourself` | Rejected | Pass | `b3-comment-filter.test.js` |
| BL-100 | `tum bsdk ho` | Rejected | Pass | `b3-comment-filter.test.js` |
| BL-101 | `The rape case verdict is delayed` | Accepted | Pass | `b3-comment-filter.test.js` |
| BL-102 | `This scam cost investors crores` | Accepted | Pass | `b3-comment-filter.test.js` |
| BL-103 | `Scunthorpe United won` | Accepted | Pass | `b3-comment-filter.test.js` |
| BL-104 | `classic bass guitar` | Accepted | Pass | `b3-comment-filter.test.js` |
| BL-105 | `Assassin's Creed is a game` | Accepted | Pass | `b3-comment-filter.test.js` |
| BL-106 | `That speech was cringe` | Accepted when mild is off, rejected when on | Pass | `b3-comment-filter.test.js` |
| BL-107 | (spaces only) | Rejected, `empty` | Pass | `b3-comment-filter.test.js` |
| BL-108 | 501 characters | Rejected, `too_long` | Pass | `b3-comment-filter.test.js` |
