# PRD: N.E.W.S, an online news portal

## 1. Summary
N.E.W.S (North. East. West. South) is a web news portal where Journalists write articles, a Publisher approves them, and Readers browse, search, like, comment on and share them. Nothing reaches readers until the Publisher approves it.

## 2. Users
| User | Goal | Account |
|---|---|---|
| Guest | Read and search news without signing up | none |
| Reader | Everything a Guest does, plus like, comment, share | Self-registers, or signs in with Google |
| Journalist | Write articles, send them for review, fix them, withdraw them | Pre-created |
| Publisher | Decide what goes live; remove live articles | Pre-created |

## 3. Problem and value
A small newsroom needs a controlled path from draft to published article, with an editor in the loop, and a public site that readers can browse and react to. The portal enforces that path in software, so a draft can never leak and a reader can never publish.

## 4. Scope
**In (prototype):** registration and login (password, plus Google for Readers); article create/edit/submit/recall/delete; publisher review (accept, reject, request changes, delete); public feed with category filter, trending and search; article page; like, comment (auto-filtered), share; role-based dashboards.
**Specified but not built:** subscriptions (FR-6.x), journalist engagement counts (FR-2.5).
**Out:** see `00-INDEX.md`, section "Out of scope".

## 5. Key flows
1. **Read:** Guest opens `/`, sees the front page (hero, top stories, trending), opens an article.
2. **React:** Reader logs in, likes, comments (filter may reject), shares.
3. **Write:** Journalist creates an article, saves a draft, submits it for review.
4. **Review:** Publisher opens the queue, reads, then accepts, rejects (with reason) or requests changes (with comment).
5. **Revise:** Journalist sees feedback, edits, resubmits. Or recalls or deletes.

## 6. Success criteria and demo script (5 minutes)
1. Open the site as a Guest: front page, category filter, search `coding`, open article 1.
2. Try to like as a Guest: prompted to log in.
3. Log in as `reader_asha`: like, comment (also try a banned word: rejected), share (link copied).
4. Log out. Log in as `rahul_sen` (Journalist): create an article, submit it.
5. Log in as `editor_anita` (Publisher): request changes on seed article 7 with a reason; accept the new article.
6. Back as the Journalist: see the feedback; edit and resubmit article 11.
7. Show a Reader calling a Publisher page: access denied.
8. Show it on a phone-sized window.
All steps must work on the hosted site and locally.

## 7. Constraints
React + Node/Express + SQLite; one deployable service; runs with `npm ci && npm start`; free hosting; at least 50% of functionality (excluding registration and login) implemented and demonstrable; code on GitHub.

## 8. Milestones
| ID | Owner | Outcome |
|---|---|---|
| B0 to B4 | Backend agent | Scaffold, auth and seed, journalist and publisher flows, public and interactions, production serving |
| F0 to F3 | Frontend agent | Tokens and layout, public pages, auth and panels, polish and responsiveness |
| T1 to T2 | Testing agent | Contract and matrix tests, then end-to-end and test-case list |
| D1 | Human | Deployment and Google sign-in setup |

## 9. Risks
Google sign-in depends on console settings and internet (gated, password login always works). Free hosting sleeps and resets SQLite (seed rebuilds state). Agents drifting from the spec (read-only design folder, change requests, contract tests). Agent quota limits (small milestones, verify at milestones only).

## 10. Where the details live
See `00-INDEX.md`.
