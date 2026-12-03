# 01. Requirements

DFD processes: 0.1 User Management, 0.2 Article Management, 0.3 News Searching, 0.4 Publication/Deletion, 0.5 Interactions (0.5.1 Like counter, 0.5.2 Comments gathering, 0.5.3 Comment checking/filtering, 0.5.4 Share counter), 0.6 Subscription Management.

Priority: **Must** (build first), **Should** (build after all Musts pass), **Won't** (specified, not built), **Login** (registration and login items; built, excluded from the 50% count).

## Functional requirements (30)
| ID | The system shall... | Actor | DFD | Priority |
|---|---|---|---|---|
| FR-1.1 | Allow a visitor to register as a Reader or Journalist with a unique username, full name and a password | Visitor | 0.1 | Login |
| FR-1.2 | Authenticate by username and password and reject invalid credentials | All | 0.1 | Login |
| FR-1.3 | After login, send the user to the dashboard for their role | All | 0.1 | Must |
| FR-1.4 | Let a logged-in user log out and end the session | All | 0.1 | Should |
| FR-1.5 | Let a visitor sign in with a Google account as a Reader; first sign-in creates the Reader account | Visitor | 0.1 | Login |
| FR-1.6 | Require a Journalist registering an account to provide their organisation name and affiliation ID | Visitor | 0.1 | Login |
| FR-2.1 | Let a Journalist create an article (title, content, category, tags, optional media link), saved as Draft | Journalist | 0.2 | Must |
| FR-2.2 | Let a Journalist submit a Draft for review (status Pending) and show a confirmation | Journalist | 0.2 | Must |
| FR-2.3 | Let a Journalist edit and resubmit own articles in Draft or Changes requested; Pending, Published and Rejected articles cannot be edited | Journalist | 0.2 | Must |
| FR-2.4 | Show a Journalist their own articles with status and the Publisher's feedback | Journalist | 0.2 | Must |
| FR-2.5 | Show a Journalist like, comment and share counts of their published articles | Journalist | 0.2 | Won't |
| FR-2.6 | Let a Journalist recall their own Pending article to Draft, and delete (withdraw) their own article in any state | Journalist | 0.2 | Should |
| FR-3.1 | Show published articles, newest first, to anyone without login | All | 0.3 | Must |
| FR-3.2 | Filter published articles by category | All | 0.3 | Should |
| FR-3.3 | Search published articles by keywords matching title, content or tags | All | 0.3 | Must |
| FR-3.4 | Show a full article: title, author, date, category, image if any, content, counts, comments | All | 0.3 | Must |
| FR-3.5 | Show a trending list ordered by like count | All | 0.3 | Should |
| FR-4.1 | Show the Publisher a queue of Pending articles | Publisher | 0.4 | Must |
| FR-4.2 | Let the Publisher accept an article (Published, visible to readers) with confirmation | Publisher | 0.4 | Must |
| FR-4.3 | Let the Publisher reject an article with a mandatory reason | Publisher | 0.4 | Must |
| FR-4.4 | Let the Publisher request changes with mandatory comments | Publisher | 0.4 | Must |
| FR-4.5 | Let the Publisher delete a Published article, removing it from public view | Publisher | 0.4 | Should |
| FR-4.6 | Show the Publisher the submitting author's organisation name and affiliation ID in the review queue and review screen | Publisher | 0.4 | Should |
| FR-5.1 | Let a logged-in user like a Published article once; liking again removes the like | Reader, Journalist, Publisher | 0.5.1 | Must |
| FR-5.2 | Let a logged-in user comment on a Published article | Reader, Journalist, Publisher | 0.5.2 | Must |
| FR-5.3 | Validate each comment before saving (not empty, at most 500 characters, no banned words); invalid comments are rejected with a message and not stored | System | 0.5.3 | Must |
| FR-5.4 | Let a logged-in user share an article: increment the share counter and give the article link | Reader, Journalist, Publisher | 0.5.4 | Must |
| FR-5.5 | Confirm every interaction to the user | System | 0.5 | Must |
| FR-6.1 | Let a Reader subscribe to a Journalist | Reader | 0.6 | Won't |
| FR-6.2 | Let a Reader unsubscribe | Reader | 0.6 | Won't |
| FR-6.3 | Show a "Following" feed of subscribed Journalists' articles | Reader | 0.6 | Won't |
| FR-6.4 | Show a Journalist their subscriber count | Journalist | 0.6 | Won't |

Counts: 30 total. Login items 3 (FR-1.1, 1.2, 1.5). Counted: 27. Must 17 (63%). Must + Should 22 (81%). Won't 5.

## Business rules
- **BR-1** Like, comment and share require login (Reader, Journalist or Publisher), and apply to Published articles only.
- **BR-2** One like per user per article.
- **BR-3** Comments are filtered automatically (see `09-comment-filter.md`). No manual moderation.
- **BR-4** Reject and Request changes both require a written reason (5 to 1000 characters).
- **BR-5** A Journalist sees and edits only their own articles. A Publisher cannot write or edit articles. A Reader cannot open either dashboard.
- **BR-6** Only the Reader and Journalist roles can self-register (`allowedRoles = ['reader', 'journalist']`). Publisher accounts are pre-created.
- **BR-7** Passwords are stored hashed and never returned by any endpoint.
- **BR-8** Guests can read and search but cannot interact.
- **BR-9** A Journalist may delete only their own articles. Deletion is soft (status `deleted`).
- **BR-10** Google sign-in creates and serves Readers only; it can never create or access a Journalist or Publisher.
- **BR-11** Password login always remains available; the portal is fully usable if Google is unavailable or not configured.
- **BR-12** Journalist registration details (`organisation_name`, `affiliation_id`) are self-declared and not verified; articles still require Publisher approval before publication.
- **BR-13** Journalist `organisation_name` and `affiliation_id` are visible to the Publisher only (in `R1`/`R2`), never returned in public, auth or journalist responses, and never logged.

## Non-functional requirements
| ID | Requirement | Value |
|---|---|---|
| NFR-1 | Performance | Pages load within 3 seconds on a normal connection |
| NFR-2 | Capacity | 100 concurrent users |
| NFR-3 | Security: authentication | Token-based login; hashed passwords; role checked on every request |
| NFR-4 | Security: input | Validate all input; parameterized SQL; user text never rendered as HTML |
| NFR-5 | Usability: devices | Responsive from 360px wide to desktop; touch targets at least 44px |
| NFR-6 | Usability: language | English UI (Bengali is future scope) |
| NFR-7 | Reliability | Published articles are never lost by normal operations; deletion is soft |
| NFR-8 | Maintainability | Layers (routes, services, repositories); one service per DFD process |
| NFR-9 | Portability | Runs on any OS with Node.js; no database server |
| NFR-10 | Availability | Hosted prototype, target 95% during demo |
| NFR-11 | Privacy | Google sign-in stores only Google user id, email and name; never Google tokens; email never returned by any API |

## Known limitations (state in README and SRS)
Token kept in `localStorage`; no rate limiting; banned-word list is romanized only; SQLite data resets on free hosting restarts; subscriptions specified but not built.
