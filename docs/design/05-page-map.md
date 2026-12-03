# 05. Page map (behaviour). Appearance is defined in `08-visual-design.md`.

## 1. Global rules
| Topic | Rule |
|---|---|
| Stack | React (Vite), React Router, one AuthContext. No Redux. |
| API access | One file `src/api.js` wraps `fetch`: relative URLs `/api/...`, attaches `Authorization: Bearer`, throws a typed error `{status, code, message, fields}`. No page calls `fetch` directly. |
| Dev proxy | Vite proxies `/api` to `http://localhost:3000`. In production Express serves the build (one origin). |
| Token | `localStorage` key `onp_token` (known limitation, see 01). |
| Session restore | On load, if a token exists call A3. On 401 delete the token and continue as Guest. Render nothing until this finishes. |
| Expired session | Any protected call returning 401: clear session, go to `/login`, show "Your session ended. Log in again to continue." |
| Loading | Skeletons or spinners in every data area. |
| Network failure | "Can't reach the server. Check your connection and try again." with a **Try again** button. |
| Double submit | Any button that sends a request is disabled while it runs and shows a spinner. |
| Confirmations | When a response has `message`, show it in a toast for about 3 seconds. |
| Field errors | `fields` from a 400 appears under the matching input. Other errors in a banner at the top of the form. |
| Text safety | All user text rendered as plain text. `dangerouslySetInnerHTML` is forbidden. Line breaks in article content become paragraphs. |
| Dates | Viewer's local time, `en-IN`, for example "2 Dec 2026, 3:30 pm". |
| Images (AM-15) | If `media_link` is an `http(s)` URL or a site path starting `/seed-images/`, ending in `.jpg .jpeg .png .webp .gif .svg` (ignoring query string), render it as `<img loading="lazy" referrerpolicy="no-referrer" alt="{title}">`; on load error hide it and use the no-image treatment. Any other `media_link` is shown as an external link (`target="_blank" rel="noopener noreferrer"`). Never embed iframes. |
| Responsive | Works from 360px wide to desktop. |
| Terms | Use the exact terms in `00-INDEX.md`. Status labels and button labels come from one file `src/labels.js`. |

## 2. Routes
| Route | Who | Screen |
|---|---|---|
| `/` | Everyone | S1 Front page |
| `/search` | Everyone | S2 Search results |
| `/article/:id` | Everyone | S3 Article |
| `/login` | Guests (logged-in users are redirected home) | S4 Log in |
| `/register` | Guests | S5 Create account |
| `/journalist` | Journalist | S6 My articles |
| `/journalist/new` | Journalist | S7 New article |
| `/journalist/articles/:id` | Journalist (owner) | S8 My article (read only) |
| `/journalist/articles/:id/edit` | Journalist (owner) | S9 Edit article |
| `/publisher` | Publisher | S10 Review queue |
| `/publisher/articles/:id` | Publisher | S11 Review article |
| `*` | Everyone | S12 Page not found |

Guards: a Guest opening a protected route goes to `/login?next=<route>`. A logged-in user of the wrong role sees the "You don't have access to this page." screen. After login use `next` if present, else Reader to `/`, Journalist to `/journalist`, Publisher to `/publisher` (FR-1.3).
Panels: the Reader's panel is the public site plus interaction buttons. Journalists and Publishers may browse S1 to S3 read-only; their menu has a **Dashboard** link.

## 3. Shared layout
Header on all pages (see 08 for look): utility row (today's date left; right: Guests see Log in and a Register button, logged-in users see their `full_name` with a menu containing **Dashboard** for Journalist and Publisher, and **Log out**), masthead **N.E.W.S** with tagline, nav row (menu button, search, category links from P1 each going to `/?category_id=N`). Menu button opens a drawer with the same links. Footer: masthead small and one line "Software Engineering mini-project".
Skip link "Skip to main content" first in the tab order.

## 4. Screens

### S1 Front page `/` (FR-3.1, 3.2, 3.5)
Data: P2 `sort=latest&limit=10&page=N&category_id=?` and P2 `sort=trending&limit=5`; P1 for categories.
- **Top block (page 1 only):** panel titled "Top articles", or the category name when filtered. Lead = `items[0]`; side column = `items[1..3]`. If `items[0]` was published within 24 hours show a small red dot with "Latest" beside the side column's first headline.
- **Grid:** remaining items of page 1 (`items[4..9]`), and all items on page 2 and later, as article cards.
- **Trending** list: ranks 1 to 5 with title and like count.
- **Pagination:** Previous and Next, page kept in the URL.
- Empty: "No articles yet." (filtered: "No articles in this category yet."). Trending empty: hide it.

### S2 Search `/search?q=` (FR-3.3)
Client check first: `q` 2 to 100 chars else "Enter at least 2 characters." and no API call. Data: P2 with `q` (and optional `category_id`). Heading shows `total`. Same cards as the grid. Empty: "No articles match “{q}”. Try fewer or different words." Tags on an article link here with the tag as `q`.

### S3 Article `/article/:id` (FR-3.4, 5.x, 4.5)
Data: P3 (send token if present) and P4 (10 at a time, **Load more**). Non-published or missing gives S12 for everyone.
Layout: category, headline, byline (author, date), tags, image or media link, content, interaction bar, comments.

| Viewer | Like / Share | Comment box |
|---|---|---|
| Guest | Visible with counts; clicking shows "Log in to like this article." with a Log in link (`next` = this page) | "Log in to join the discussion." |
| Logged-in (Reader, Journalist, Publisher) | Works | Works (comments show small role chip for Journalist/Publisher) |
| Publisher | Also a **Delete** button, confirm "Remove this article from the portal? This can't be undone." then R6 | Works |

Like (I1): use response `liked` and `like_count`. Share (I3): copy `share_url` to the clipboard and toast "Link copied"; if blocked show the URL in a read-only field. Comment (I2): textarea with live counter (max 500), **Post comment** disabled when empty or over 500; on success prepend the returned comment and update the count; on `COMMENT_REJECTED` show the message under the box and keep the text.

### S4 Log in `/login` (FR-1.2, 1.3, 1.5)
Username, password, **Log in**. `INVALID_CREDENTIALS`: "Wrong username or password." Then a divider and **Continue with Google**, shown **only when A6 says `google_enabled`** (if the config call fails, no button). Errors: `INVALID_GOOGLE_TOKEN` "Google sign-in didn't work. Try again or use your username and password."; 503 "Google sign-in isn't available right now. Use your username and password." Note under the button: "Google sign-in is for readers." Link: "New here? Create an account". Success toast is the server `message`.
Google: load `https://accounts.google.com/gsi/client`, initialise with the client ID from A6, JavaScript callback mode; the callback posts `credential` to A5.

### S5 Create account `/register` (FR-1.1, FR-1.6)
Two choice buttons **Reader** / **Journalist** (default Reader, radio-group semantics). Username, full name, password, confirm password (browser-only check, not sent), **Create account**. In Journalist mode: shows two additional required fields (**Organisation name** 2 to 150 chars, **Affiliation ID** 2 to 50 chars matching `^[A-Za-z0-9 ./_-]{2,50}$`), hides the Google button, and shows note "Your articles are reviewed by the Publisher before they appear." Hints: username "3 to 30 characters: letters, numbers, underscore"; password "8 to 72 characters". `USERNAME_TAKEN` under the username. Success logs in directly (Reader to `/`, Journalist to `/journalist`, or `next` if present). Same Google button rules in Reader mode.

### S6 My articles `/journalist` (FR-2.4)
Data: J2 with optional `status`. **New article** button; filter tabs (All, Draft, Pending review, Changes requested, Published, Rejected); rows show title, category, status badge, last updated; Rejected and Changes requested rows show the first 100 characters of the review note.

| Status | Buttons |
|---|---|
| Draft | View, Edit, Submit for review, Delete |
| Pending review | View, Recall, Delete |
| Published | View, Open public page, Delete |
| Rejected | View, Delete |
| Changes requested | View, Edit, Resubmit for review, Delete |

Submit and Resubmit call J5, Recall J6, Delete J7 after a confirm dialog (Published: "This removes your live article from the portal. This can't be undone."). After any action toast the message and reload. On 409 toast "This article's status changed. The list was refreshed." and reload. Empty: "You haven't written anything yet. Start with New article."

### S7 New article `/journalist/new` (FR-2.1, 2.2)
Fields: title; category (P1); content (counter, 50 to 20,000); tags (Enter or comma makes a chip, max 5, 2 to 30 chars); media link (optional). **Save draft** calls J1 then goes to S6. **Submit for review** calls J1 then J5; if J5 fails stay on S9 for the saved draft and show the error. Never lose the user's text. Server `fields` errors appear under inputs.

### S8 My article `/journalist/articles/:id` (read only)
Data: J3. Shows the article as readers would, a status badge, and a highlighted box "Publisher feedback" with `review_note` and `reviewed_at` for Rejected and Changes requested. Same status-dependent buttons as S6. This is the only place a Journalist previews an unpublished article.

### S9 Edit article `/journalist/articles/:id/edit` (FR-2.3)
Data: J3 pre-fills. If status is not Draft or Changes requested, redirect to S8 with toast "This article can't be edited right now." Same form as S7. **Save changes** (J4) and **Submit for review** or **Resubmit for review** (J4 then J5, same safe-failure rule). For Changes requested show the feedback box above the form.

### S10 Review queue `/publisher` (FR-4.1, FR-4.6)
Data: R1, oldest first, limit 10, paginated. Table: title, author (with `organisation_name` and `affiliation_id`), category, submitted date, **View** button (row also clickable). Empty: "Nothing is waiting for review."

### S11 Review article `/publisher/articles/:id` (FR-4.2 to 4.4, FR-4.6)
Data: R2. Read-only render (including author's `organisation_name` and `affiliation_id`) plus a sticky action bar: **Accept**, **Request changes**, **Reject**. Accept shows confirm "Publish this article now?" (R3). Request changes (R5) and Reject (R4) open a dialog with a textarea, counter (5 to 1000) and a disabled-until-valid submit. After success toast the message and return to S10. On 409 or 404 toast "This article is no longer pending." and return to S10.

### S12 Page not found
"We can't find that page." and a link "Go to the front page". Also used for any article that is not visible.

## 5. Error text table
| Situation | Text |
|---|---|
| 403 | "You don't have access to this page." (link: Go to the front page) |
| 404 | "We can't find that page." |
| Network | "Can't reach the server. Check your connection and try again." (button: Try again) |
| Other 5xx | "Something went wrong on our side. Try again in a moment." |

## 6. `data-testid` list (required; tests depend on these, not on CSS)
Global: `site-masthead`, `nav-menu-toggle`, `nav-search-toggle`, `search-input`, `nav-category-{category_id}`, `drawer`, `login-link`, `register-link`, `user-menu`, `dashboard-link`, `logout-button`, `toast`, `error-banner`, `confirm-dialog`, `confirm-yes`, `confirm-no`, `retry-button`.
Front page: `hero`, `hero-lead`, `hero-side-item`, `article-card`, `trending-item`, `page-prev`, `page-next`.
Article: `article-title`, `like-button`, `like-count`, `share-button`, `share-count`, `comment-input`, `comment-submit`, `comment-item`, `comment-count`, `comments-load-more`, `delete-article-button`, `login-prompt`.
Auth: `login-username`, `login-password`, `login-submit`, `google-button`, `register-role-reader`, `register-role-journalist`, `register-username`, `register-fullname`, `register-organisation`, `register-affiliation`, `register-password`, `register-confirm`, `register-submit`.
Journalist: `new-article-button`, `status-tab-{status}`, `article-row`, `action-view`, `action-edit`, `action-submit`, `action-recall`, `action-delete`, `feedback-box`, `field-title`, `field-category`, `field-content`, `field-tags`, `field-media-link`, `save-draft`, `submit-review`.
Publisher: `queue-row`, `review-author-organisation`, `review-author-id`, `accept-button`, `reject-button`, `request-changes-button`, `reason-input`, `reason-submit`.

## 7. Coverage
Every Must FR appears on a screen: FR-1.3 (guards), FR-2.1 S7, FR-2.2 S7/S9, FR-2.3 S9, FR-2.4 S6/S8, FR-3.1/3.3/3.4 S1/S2/S3, FR-4.1 S10, FR-4.2 to 4.4 S11, FR-5.1 to 5.5 S3. Shoulds: FR-1.4 header menu, FR-1.5 S4/S5, FR-2.6 S6/S8, FR-3.2 and 3.5 S1, FR-4.5 S3.
