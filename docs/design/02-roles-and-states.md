# 02. Roles, permissions and the article state machine

## Roles
| Role | Account | Panel |
|---|---|---|
| Guest | Not logged in | Public pages, read only |
| Reader | Self-registration or Google | Public pages plus interactions |
| Journalist | Pre-created or self-registration (with organisation & affiliation ID) | Journalist panel plus interactions |
| Publisher | Pre-created | Publisher panel |

## Permission matrix
"Own" means `author_id` equals the logged-in user. Enforcement is **on the server for every endpoint**; hiding a button is not security.

| Capability | Guest | Reader | Journalist | Publisher |
|---|---|---|---|---|
| Register, log in | yes | n/a | n/a | n/a |
| View feed, category filter, trending | yes | yes | yes | yes |
| Search, open a published article | yes | yes | yes | yes |
| Like, comment, share | no | yes | yes | yes |
| Create article | no | no | yes | no |
| Edit article | no | no | own, in Draft or Changes requested | no |
| Submit for review | no | no | own | no |
| Recall Pending to Draft | no | no | own | no |
| View "my articles", status, feedback | no | no | own | no |
| Delete article | no | no | own, any state | Published only |
| View pending queue | no | no | no | yes |
| Accept, reject, request changes | no | no | no | yes (Pending only) |

## States
| Stored value | Label shown | Public? |
|---|---|---|
| `draft` | Draft | no |
| `pending` | Pending review | no |
| `published` | Published | **yes** |
| `rejected` | Rejected | no |
| `modification_required` | Changes requested | no |
| `deleted` | (never shown) | no |

```
 create -> [draft] --submit--> [pending] --accept--> [published]
              ^                    |  \--reject--> [rejected]
              |                    |   \--request changes--> [modification_required]
              +------ recall ------+                              |
                                          edit, resubmit ---------+--> [pending]
 Journalist delete (own, from any state except deleted) --> [deleted]
 Publisher delete (from published only)                 --> [deleted]
```

## Transitions (the contract)
| # | From | To | Trigger | Actor | Precondition | Side effects | Req |
|---|---|---|---|---|---|---|---|
| T1 | none | draft | Create | Journalist | title, content, category valid | set author, created_at, updated_at | FR-2.1 |
| T2 | draft | draft | Edit | Journalist (own) | fields valid | updated_at | FR-2.3 |
| T3 | draft | pending | Submit | Journalist (own) | fields valid | submitted_at | FR-2.2 |
| T4 | pending | draft | Recall | Journalist (own) | none | clear submitted_at | FR-2.6 |
| T5 | pending | published | Accept | Publisher | none | published_at, reviewed_by, reviewed_at; clear review_note | FR-4.2 |
| T6 | pending | rejected | Reject | Publisher | reason 5 to 1000 chars | review_note, reviewed_by, reviewed_at | FR-4.3 |
| T7 | pending | modification_required | Request changes | Publisher | comment 5 to 1000 chars | review_note, reviewed_by, reviewed_at | FR-4.4 |
| T8 | modification_required | modification_required | Edit | Journalist (own) | fields valid | updated_at | FR-2.3 |
| T9 | modification_required | pending | Resubmit | Journalist (own) | fields valid | submitted_at | FR-2.3 |
| T10 | draft, pending, rejected, modification_required, published | deleted | Delete | Journalist (own) | none | deleted_at, deleted_by | FR-2.6 |
| T11 | published | deleted | Delete | Publisher | none | deleted_at, deleted_by | FR-4.5 |

Every transition also sets `updated_at`.

## Illegal transitions (each is a negative test)
Editing anything not in Draft or Changes requested. Accepting, rejecting or requesting changes on anything not Pending (for states the Publisher cannot see — `draft`, `rejected`, `modification_required`, `deleted` — Publisher endpoints return `404`; for `published`, they return `409`). Reject or request changes without a reason. Recalling anything not Pending. Any transition out of Deleted. Rejected back to Pending. Submitting with missing fields.

## Consequences
- Public feed, search, trending and article page return `published` only. A direct request for any other state gives 404 to everyone, including the author.
- Interactions are allowed only while published. When an article is deleted its interaction rows stay in the database and are hidden.
- Only the latest `review_note` is kept (no history).
- **Transitions must be a single atomic conditional UPDATE** (`... WHERE article_id=? AND status IN (...)`); zero rows changed gives 409.

## Check order for every request (deterministic errors)
1. Authentication (401) 2. Role (403) 3. Resource exists and is visible (404; non-numeric ids give 404) 4. Ownership (403) 5. State rule (409) 6. Body validation (400). If a request is both in the wrong state and has a bad body, the answer is 409.
