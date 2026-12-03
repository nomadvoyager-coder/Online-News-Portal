# 08. Visual design: N.E.W.S, a modern broadsheet on newsprint

This document controls **appearance only**. It never changes behaviour, routes, data, role rules or the exact terms in `00-INDEX.md`.
Reference images (local only, in `docs/design/reference/`): `reference-header-and-hero-layout.png` (layout proportions of a major newspaper's front page) and `reference-newsprint-texture.png` (mood and colour of the paper). Use them for proportion and mood. **Never copy any logo, image, wording or asset from them**, and never commit them to a public repo.

## 1. The brief, pinned by the client (follow exactly)
1. Site name heading **N.E.W.S**, and below it, very small, **North. East. West. South**.
2. The top of the front page (masthead, utility row, section nav, hero panel) resembles the reference newspaper site: utility row on top, large centred masthead, section navigation row with menu and search, then a tinted hero panel with a large lead image on the left and headlines on the right.
3. No plain white background. A subtle newsprint feel in the background, as in the texture reference.
4. **Mandatorily responsive on phones.**
5. Fonts: **only** Inter, Instrument Serif and Poppins.

## 2. Design plan

**Concept.** A modern broadsheet front page that happens to be a website. The one memorable thing is the **masthead on newsprint**: a very large Instrument Serif "N.E.W.S" with crimson full stops, a hairline-flanked tagline, and a thick-thin double rule, sitting on warm grey paper with a barely visible grain. Everything else is quiet, ruled and disciplined.

**Colour (named, with hex)**
| Token | Hex | Use |
|---|---|---|
| `--paper` | `#e9e5dc` | Page base (grey-leaning newsprint, matched to the texture reference) |
| `--paper-light` | `#f2efe8` | Raised surfaces (dialogs, dashboard panels, inputs at 55% alpha) |
| `--ink` | `#16140f` | Text, rules, primary buttons |
| `--ink-soft` | `#4a463e` | Secondary text (7:1 on paper) |
| `--crimson` | `#b3122b` | The single accent: masthead dots, hero title, links on hover, Register button, like (active) |
| `--blush` | `#f1d9d3` | Hero panel tint (from the reference's pink panel, warmed to sit on paper) |
| `--rule` | `rgba(22,20,15,.22)` | Hairlines |

Status chips (background / text): draft `#dcd8ce / #4a463e`, pending `#f1e1b5 / #6e4a00`, published `#d3e6d8 / #1b5535`, rejected `#f1cfd2 / #8f0f22`, changes requested `#f3d9c2 / #7a3300`. Every text/background pair must reach at least 4.5:1; verify.

**Type roles (three families, clearly distinct)**
| Family | Role | Rules |
|---|---|---|
| **Instrument Serif** (400, italic) | Masthead, section titles, all headlines, nav category links, decks, pull text, empty-state titles, drop cap | Display face. **Never below 20px** (nav 23px, card headlines 24px, side headlines 22px). Single weight exists: set `font-synthesis: none`, never use `font-weight: bold` on it. |
| **Inter** | Body text, UI, forms, tables, meta, tagline | Body 17px / 1.7, line length at most 66ch. Meta 13 to 14px, weight 500. |
| **Poppins** (300, 500, 600) | Buttons, status chips, category labels on cards, ranking numerals in Trending | Buttons 600 at 14.5px. Chips 500 at 12.5px. Numerals 300 at 40px. Sentence case everywhere. |

Alignment: masthead and tagline centred; everything else left-aligned, ragged right (no justified text).

**Layout concept (desktop, 1240px max, 12 columns, 24px gutters)**
```
+------------------------------------------------------------------------+
| Wed 2 December 2026                              Log in (icon) [Register] |  utility row, Inter 13px
|                                                                          |
|                              N.E.W.S                                     |  masthead, Instrument Serif ~7rem
|              ----------  North. East. West. South  ----------            |  tagline, Inter 11.5px
|========================================================================  |  double rule (thick-thin)
| [menu] [search]   India  World  Politics  Business  Technology  Sports ...|  nav row, serif 23px, sticky
|--------------------------------------------------------------------------|
| +-- blush panel -----------------------------------------------------+  |
| | Top articles                                                         |  |  title: serif 2.6rem crimson
| | +-------------------------------+ |  (dot) Latest                    |  |
| | |                               | |  Side headline 1  (serif 22px)   |  |
| | |      lead image 16:9          | |  excerpt (Inter 15px, 3 lines)   |  |
| | |                               | |  -----------------------------   |  |
| | +-------------------------------+ |  Side headline 2                 |  |
| |  Lead headline (serif, big)       |  excerpt                         |  |
| |  deck (serif 21px)                |  -----------------------------   |  |
| |  By Name   |  2 Dec 2026, 3:30 pm |  Side headline 3                 |  |
| +----------------------------------------------------------------------+  |
|  +-- 8 columns: article cards (2 across) --+  +-- 4 columns: Trending --+ |
|  | image / headline / excerpt / meta       |  | 1  headline   (likes)   | |
|  +-----------------------------------------+  | 2  headline             | |
|                                               +-------------------------+ |
+------------------------------------------------------------------------+
```
**Phone (360 to 767px)**
```
+------------------------------+
| 2 Dec 2026           (user)  |
|          N.E.W.S             |  clamp(3.25rem, 11vw, 7.5rem)
|   --- North. East. West. South --- |
|==============================|
| [=] [Q]  India  World  Polit>|  sticky, scrolls sideways
|------------------------------|
| Top articles   (blush panel) |
| [ lead image, edge to edge ] |
| Lead headline                |
| deck                         |
| By Name | date               |
| ---------------------------- |
| Side headline 1 / excerpt    |
| Side headline 2 / excerpt    |
| ---------------------------- |
| article cards, 1 column      |
| Trending (after the cards)   |
+------------------------------+
```
Tablet (768 to 1023px): lead full width, the three side items as a 3-column row below it, cards 2 across, Trending below.

**Principles**
1. Structure is information: hairlines separate stories, the double rule marks the masthead, the 2px top rule marks a card. No decorative lines.
2. One accent colour, used sparingly and always for something (brand dots, the hero title, active states, the primary signup call to action).
3. Square and sharp like print: border radius 0 to 2px everywhere. Shadows only as the print-style offset on dialogs.
4. Typography does the work. No icon library, no illustrations beyond the generated seed images.

## 3. Review of this plan against the brief (record of choices)
- Pinned by the brief, kept even though they are common looks: newsprint paper background, broadsheet hairlines and sharp corners, serif masthead.
- Free axes, where common defaults were deliberately avoided: the paper is **grey-leaning** (`#e9e5dc`), not a warm cream, and the accent is the reference's **crimson**, not a terracotta or clay. No dark mode, no gradient washes except two barely visible paper lights, no rounded cards, no shadow on cards.
- Typographic tells avoided: no accenting a single word in a headline, no tracked-out all-caps labels (the tagline is sentence case), no labels above content that carry no information, no meta strings joined with middle dots, no arrows appended to links, no numbered markers except where content is a real ranking (Trending).
- Boldness is spent in one place, the masthead. Nothing else shouts.

## 4. Fonts
**Preferred (works offline, no CDN at demo time):** install and import in `main.jsx`:
```js
import "@fontsource-variable/inter";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/poppins/300.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
```
**Fallback if those packages cannot be installed:** use the client's links in `index.html`, exactly as supplied:
```html
<link rel="preconnect" href="https://rsms.me/">
<link rel="stylesheet" href="https://rsms.me/inter/inter.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Poppins:wght@300;500;600&display=swap" rel="stylesheet">
```
Either way, the root rule the client supplied stays:
```css
:root { font-family: var(--font-ui); font-feature-settings: 'liga' 1, 'calt' 1; }
```
Rules: no other font families anywhere (no monospace, no system display fonts). Every `font-family` in the CSS comes from `--font-display`, `--font-ui` or `--font-accent`. Preload the Instrument Serif 400 file for the masthead.

## 5. `styles/tokens.css` (create exactly this, then build on it; no hard-coded colours or fonts elsewhere)
```css
:root {
  --paper: #e9e5dc;
  --paper-light: #f2efe8;
  --ink: #16140f;
  --ink-soft: #4a463e;
  --crimson: #b3122b;
  --crimson-dark: #8f0f22;
  --blush: #f1d9d3;
  --rule: rgba(22, 20, 15, 0.22);

  --st-draft-bg: #dcd8ce;     --st-draft-fg: #4a463e;
  --st-pending-bg: #f1e1b5;   --st-pending-fg: #6e4a00;
  --st-published-bg: #d3e6d8; --st-published-fg: #1b5535;
  --st-rejected-bg: #f1cfd2;  --st-rejected-fg: #8f0f22;
  --st-changes-bg: #f3d9c2;   --st-changes-fg: #7a3300;

  --font-display: "Instrument Serif", "Times New Roman", Georgia, serif;
  --font-ui: "Inter Variable", InterVariable, Inter, "Helvetica Neue", Arial, sans-serif;
  --font-accent: Poppins, "Inter Variable", Inter, "Helvetica Neue", Arial, sans-serif;

  --maxw: 1240px;
  --gutter: 24px;
  --radius: 2px;
  --nav-h: 56px;
  --tap: 44px;

  /* newsprint grain: percent-encode < > # in the final data URI for Safari */
  --grain: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n' x='0' y='0' width='100%25' height='100%25'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='matrix' values='0 0 0 0 0.24  0 0 0 0 0.20  0 0 0 0 0.13  0 0 0 0.5 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)' opacity='0.32'/></svg>");
}
@media (max-width: 640px) { :root { --gutter: 16px; } }
```

## 6. The newsprint background (`styles/base.css`)
```css
html { background: var(--paper); }
body {
  margin: 0;
  color: var(--ink);
  background-color: var(--paper);
  background-image:
    var(--grain),
    radial-gradient(1100px 700px at 12% -5%, rgba(255,255,255,.50), transparent 62%),
    radial-gradient(900px 650px at 105% 105%, rgba(110,92,60,.10), transparent 60%);
  background-repeat: repeat, no-repeat, no-repeat;
  /* no background-attachment: fixed (janky on phones) */
}
/* faint column rhythm, desktop only, on the content sheet */
@media (min-width: 1024px) {
  .sheet {
    max-width: var(--maxw); margin: 0 auto;
    background-image: repeating-linear-gradient(90deg, transparent 0, transparent calc(100% / 12 - 1px),
      rgba(22,20,15,.045) calc(100% / 12 - 1px), rgba(22,20,15,.045) calc(100% / 12));
    border-left: 1px solid var(--rule); border-right: 1px solid var(--rule);
  }
}
```
Tuning rule: the grain and rhythm must be **felt, not seen**. After tuning, ink text on the paper must still measure at least 7:1 and the page must not look dirty. If the grain looks noisy on a phone, lower the `<rect>` opacity. Cards and panels use `rgba(255,255,255,.35)` to `rgba(242,239,232,.7)` surfaces so the paper still shows through. **Pure white (`#fff`) is never a background colour** (it is allowed only as text on crimson or ink).
If the client later supplies a seamless paper texture (JPG at most 150 KB), it replaces the `--grain` layer.

## 7. Header and masthead
- **Utility row** (Inter 13px, `--ink-soft`, bottom hairline): left, today's date from the browser, formatted "Wed 2 December 2026" (phones: "2 Dec 2026"). Right: Guests see **Log in** (small user icon) and a crimson **Register** button; logged-in users see their name with a role chip and a menu. No weather, no e-paper, no Subscribe.
- **Masthead:** a link to `/`, `aria-label="N.E.W.S, North East West South, front page"`, the visible text `aria-hidden`. Name in Instrument Serif, `clamp(3.25rem, 11vw, 7.5rem)`, line-height .9, letter-spacing .01em, centred, with each full stop in `--crimson`. It is a `<p>`, not an `<h1>` (each page has its own `<h1>`).
- **Tagline:** "North. East. West. South", Inter 500, 11.5px (never below 11px), letter-spacing .18em, `--ink-soft`, centred between two flexible 1px hairlines.
- **Double rule** under the tagline: `border-bottom: 4px double var(--ink)`.
- **Nav row** (sticky, `top: 0`, height `--nav-h`, background `rgba(233,229,220,.94)` with `backdrop-filter: blur(4px)`, bottom hairline): menu button (three-line icon), search toggle (magnifier), then category links in Instrument Serif 23px. Active category: ink with a 2px crimson underline. Hover: underline in crimson. On phones this row scrolls horizontally with `scroll-snap-type: x proximity` and fade masks at the edges; the masthead scrolls away, the nav row stays.
- **Search:** the toggle expands an input in the nav row (full row width on phones); Enter submits to `/search?q=`; Esc closes.
- **Drawer** (menu button): slides from the left, 320px or 85vw, paper-light, lists categories and the role links (Dashboard, Log in, Log out). Focus trap, Esc closes, `role="dialog" aria-modal="true"`, backdrop `rgba(22,20,15,.45)`.
- Skip link "Skip to main content" visible on focus.

## 8. Front page
- **Hero panel:** background `rgba(241,217,211,.78)` (blush over paper), padding 28px (phones 16px), hairline top and bottom. Title (`<h1>`) in Instrument Serif 2.6rem `--crimson`: "Top articles", or the category name.
- **Lead** (left, 2 of 3 columns, vertical hairline between columns): image at 16:9, `object-fit: cover`, 1px border `rgba(22,20,15,.25)`, filter `saturate(.92) contrast(1.03)`; headline Instrument Serif `clamp(2.1rem, 4.6vw, 3.6rem)` line-height 1.02; deck = excerpt in Instrument Serif 21px `--ink-soft`; byline.
- **Side items** (right column, three items separated by hairlines): headline Instrument Serif 22px, excerpt Inter 15px clamped to 3 lines, byline. If the lead is under 24 hours old, the first side item shows a 8px crimson dot and the word "Latest" (Inter 600, 13px, sentence case).
- **No-image treatment** (any article without a usable image): the image area becomes a halftone panel, `background: radial-gradient(var(--ink) 1px, transparent 1.4px) 0 0 / 7px 7px` at 12% opacity over `--paper-shade #ddd8cc`, with the category name in Instrument Serif italic, large, bottom-left. It must look intentional, never broken.
- **Article card:** 2px ink top border, 14px padding-top, image 3:2, category (Poppins 600, 12.5px, crimson), headline Instrument Serif 24px / 1.12, excerpt Inter 15px `--ink-soft` (3 lines), meta row: author, date, like count with small heart icon. No shadow, no radius, no hover lift; the headline underlines in crimson on hover and focus.
- **Trending:** title Instrument Serif 1.8rem with a 2px ink top rule; each row: rank numeral (Poppins 300, 40px, crimson), headline Instrument Serif 20px, like count (Inter 13px). Ranking numerals are justified because the list is a ranking.
- **Pagination:** Previous / Next as secondary buttons, with "Page 2 of 5" in Inter between them.

## 9. Article page
Single centred column, text at most 66ch (about 720px); image up to 960px wide.
- Category (Poppins 600 crimson, 13px), `<h1>` headline Instrument Serif `clamp(2.2rem, 5vw, 3.6rem)` / 1.05, author and date as two items separated by a 1px vertical rule (not a dot), tags as small bordered chips, image, then content.
- Body Inter 17px / 1.7. First paragraph gets a **drop cap** (`::first-letter`, Instrument Serif, 4 lines high, ink). Paragraph spacing 1.1em.
- **Interaction bar:** Like (with count), Comment (count, scrolls to comments), Share (with count): secondary buttons with inline SVG icons, 44px tall. On phones the bar is fixed to the bottom with safe-area padding, paper background and a top hairline, so thumbs reach it. Like active: crimson heart, filled, with a 180ms scale pop (response to the tap). Disabled states for non-readers per the page map.
- **Comments:** heading "Discussion" in Instrument Serif; each comment separated by a hairline: name (Inter 600), time (Inter 13px soft), text (Inter 16px). The composer has a textarea, a live counter ("42 / 500"), and the **Post comment** button.

## 10. Components
| Component | Spec |
|---|---|
| Primary button | Ink fill, `--paper-light` text, Poppins 600 14.5px, min-height 44px, radius 2px, sentence case. Hover: `#2b2822`. |
| Accent button | Crimson fill, white text. Used only for **Register** in the header. |
| Secondary button | Transparent, 1px ink border. |
| Danger button | Transparent, crimson text and border; hover fills crimson with white text. |
| Focus | `outline: 2px solid var(--crimson); outline-offset: 2px` on every interactive element (`:focus-visible`). |
| Inputs | Background `rgba(255,255,255,.55)`, 1px border `rgba(22,20,15,.55)`, radius 2px, 12px padding, font-size 16px (no iOS zoom), visible label above. Error: crimson border and message in Inter 14px with an inline "!" icon, linked by `aria-describedby`. |
| Status chip | Poppins 500 12.5px, radius 2px, padding 3px 10px, colours from tokens, label from `labels.js`. |
| Dialog | Centred, `--paper-light`, 1px ink border, offset print shadow `6px 6px 0 rgba(22,20,15,.15)`, backdrop `rgba(22,20,15,.45)`, fade 150ms. On phones it becomes a bottom sheet. Esc closes, focus trapped, focus returns to the trigger. |
| Toast | Fixed bottom centre (phones) or bottom left (desktop), ink background, paper text, 2px left border (green for success, crimson for error), `role="status"` (errors `role="alert"`), auto-dismiss 3s, slide-up 200ms. |
| Banner | Full-width inside forms, crimson 2px left border, `--paper-light` background. |
| Skeleton | Paper-shade blocks with a very slow 1.6s shimmer. |
| Dashboard panel | "Desk" surface: `rgba(242,239,232,.7)` background, 1px `--rule` border, 24px padding. |
| Tables (dashboards) | Hairline row rules, header Inter 600 13px `--ink-soft`, row hover `rgba(255,255,255,.35)`. **Below 1024px each row becomes a stacked card** (title, status chip, then actions). |
| Empty state | Instrument Serif italic 1.6rem title, one Inter sentence, and the next action as a button. |

## 11. Images and the six seed illustrations
`frontend/public/seed-images/seed-1.svg` to `seed-6.svg`, each 1200 x 675, at most 20 KB, no text, no external references. Style: simple editorial woodcut-like geometry using only `--ink`, `--paper-shade`, `--paper-light` and `--crimson`, with halftone dot patterns (`<pattern>`) for shading. Subjects: 1 a library bookshelf and a desk screen, 2 a football and goalposts, 3 a bicycle on a marked lane beside a river, 4 an umbrella in rain, 5 loaves on a bakery counter, 6 branching coral shapes. They must look like one set. The hero must look good with and without images.

## 12. Motion (restrained)
- **One orchestrated moment, on the front page only:** the masthead name fades in (opacity 0 to 1, 500ms), and the double rule draws from the centre outwards (`scaleX` 0 to 1, 700ms, ease-out). Under one second in total. Nothing else animates on load (the nav row is always visible immediately). **No fade-and-slide entrances on cards or sections.**
- Motion that answers an action is fine: headline underline colour on hover (120ms), like pop, toast and dialog entrance, drawer slide (220ms).
- `@media (prefers-reduced-motion: reduce)`: remove all of the above; everything appears instantly.

## 13. Responsive rules
Breakpoints: up to 479, 480 to 767, 768 to 1023, 1024 and up (1440 sets the max width). Required behaviours:
- No horizontal page scroll at any width (check at 360, 390, 768, 1024, 1440). Wide content (tables, nav) scrolls inside its own container.
- Touch targets at least 44px. No hover-only functionality.
- Inputs 16px font size. Respect safe areas: `padding: env(safe-area-inset-*)` for the fixed bottom bar and drawer. Use `100dvh`, not `100vh`.
- Images use `max-width: 100%`, intrinsic `width`/`height` or `aspect-ratio` to prevent layout shift, `loading="lazy"` except the lead image.
- Dashboard tables become stacked cards below 1024px. Dialogs become bottom sheets below 768px.

## 14. Accessibility floor
Landmarks (`header`, `nav aria-label="Categories"`, `main id="main"`, `footer`), one `<h1>` per page, `lang="en"`, descriptive alt text (the article title) on content images, labelled form fields, errors linked by `aria-describedby`, toasts in live regions, visible keyboard focus, full keyboard operation of the drawer, dialogs and menus, contrast at least 4.5:1 for text (7:1 for body), reduced-motion respected.

## 15. Copy and voice
Plain, sentence case, active voice. A button says what happens ("Submit for review", "Post comment") and the toast uses the same verb ("Article submitted for review", "Comment posted"); exact strings are in `04-api-contract.md` section 6 and `05-page-map.md`. Errors say what happened and how to fix it, without apologising. No exclamation marks except the Google welcome message from the server. Use the word "article". Never write "Welcome back", "Oops", "Awesome" or similar filler. No middle-dot-joined meta strings, no arrows on links, no all-caps labels.

## 16. Never do
Dark mode. A fourth font family. Icon or UI libraries. Radius above 2px. Card shadows. Gradient washes beyond the two paper lights. Purple or blue accents. Copying any asset or wording from the reference site. A weather widget, e-paper link or Subscribe button. Fade-up card entrances. Pure white page backgrounds. Fixed background attachment.

## 17. Quality gate (frontend agent, milestone F3)
1. Take screenshots at 360, 390, 768, 1024 and 1440 wide of: front page, article, log in, My articles, review queue, review article. Save to `docs/progress/screens/`.
2. Self-critique each screenshot against sections 2 to 16. Fix what fails. Then "remove one accessory": note at most three things you removed or simplified.
3. Confirm by search that the CSS contains only the three font families (via tokens), no hard-coded hex colours outside `tokens.css`, and no `dangerouslySetInnerHTML`.
4. Confirm at 360px: no horizontal scroll, bottom action bar clear of the safe area, drawer works by keyboard.
