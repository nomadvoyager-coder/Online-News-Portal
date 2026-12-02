# 00. Design pack index (v1.0, frozen)

## Documents
| # | File | What it fixes |
|---|---|---|
| PRD | `PRD.md` | What is being built, for whom, scope, demo script, milestones |
| 01 | `01-requirements.md` | Functional requirements (FR), business rules (BR), non-functional (NFR) |
| 02 | `02-roles-and-states.md` | Roles, permission matrix, the article state machine |
| 03 | `03-schema.sql` | The database (SQLite). Version of record |
| 04 | `04-api-contract.md` | Every endpoint, shape, error, message string |
| 05 | `05-page-map.md` | Screens, routes, data per screen, behaviour, `data-testid` list |
| 06 | `06-seed-data.md` | Demo accounts, articles, interactions, expected results |
| 07 | `07-repo-and-conventions.md` | Repo layout, stack pins, architecture rules, env, scripts |
| 08 | `08-visual-design.md` | Look and feel: tokens, type, background, layout, motion, copy |
| 09 | `09-comment-filter.md` | Banned-word tiers, matching algorithm, test cases |

## Precedence when documents disagree
1. **Behaviour** (what the system does): 04 API contract, then 03 schema, then 02 states, then 01 requirements, then 05 page map.
2. **Look** (how it appears): 08 visual design wins over 05 on appearance only. It never changes behaviour, routes, data, labels from section "Exact terms", or role rules.
3. If two documents of equal rank disagree: stop, log it in `CHANGE_REQUESTS.md`, and use the more restrictive reading.

## Amendments already merged into this pack
AM-01 500 and malformed-JSON errors. AM-02 public routes ignore bad tokens. AM-03 deterministic ordering. AM-04 excerpt rule. AM-05 `updated_at` rule. AM-06 atomic transitions. AM-07 tags updated in one transaction. AM-08 like toggle in a transaction. AM-09 production seed passwords from env. AM-10 no rate limiting (deliberate). AM-11 banned-word tiers (no `scam`/`fraud`). AM-12 bad query params give 400. AM-13 test names start with requirement IDs. AM-14 documents the human updates (DFD, dictionary). **AM-15 (design-driven):** `media_link` is shown as an image when it points to an image file, otherwise as a link (see 05 and 08).

## Exact terms (never rename)
- Product: **N.E.W.S**. Tagline: **North. East. West. South**.
- Roles: Reader, Journalist, Publisher. Guest means not logged in.
- Status labels shown to people: **Draft**, **Pending review**, **Published**, **Rejected**, **Changes requested**. Stored values: `draft`, `pending`, `published`, `rejected`, `modification_required`, `deleted`.
- Button labels: Log in, Create account, Continue with Google, Log out, New article, Save draft, Save changes, Submit for review, Resubmit for review, Recall, Edit, View, Delete, Accept, Request changes, Reject, Post comment, Like, Share, Load more, Try again.
- The word is **article**, not "story" or "post".

## Change requests
Append to `docs/design/CHANGE_REQUESTS.md`: id, date, agent, what is wrong, what you did meanwhile. The human decides. Do not implement a change request until it is approved.

## Out of scope (do not build, do not placeholder)
Subscriptions (specified, not built), bookmarks, ads, breaking-news ticker, weather, e-paper, newsletters, video or audio, admin panel, social login other than Google, real social-sharing APIs, rate limiting, dark mode.
