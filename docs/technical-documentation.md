# Technical documentation

Bahaa Najjar's portfolio for SWE363 Assignment 3. Sections 2–4 and 11 cover the Assignment 3 work; the rest documents features carried over from Assignments 1 and 2.

## 1. Architecture

A static, two-locale, single-page site with no runtime dependencies and no build step.

| Layer | File | Responsibility |
| --- | --- | --- |
| Content | `index.html` (Arabic, default, `dir="rtl"`), `en.html` (English) | All text, projects, and links. Both pages share one structure and must be edited together. |
| Presentation | `css/styles.css` | Design tokens (light + dark), components, RTL rules, breakpoints, motion. |
| Behavior | `js/script.js` | Progressive enhancement: menu, disclosures, project filter and search, form validation, visitor greeting and timer, GitHub feed, theme, reveals. |
| External data | GitHub REST API (`api.github.com`) | Public repositories for the "Fresh from GitHub" section. No key, no backend; cached in `localStorage`. |
| Pre-paint | Inline `<script>` in each `<head>` | Applies the saved or OS theme before the stylesheet paints, and adds `.js` to `<html>` so CSS can lay out script-built parts before first paint. |
| Tooling (dev only) | `package.json`, `playwright.config.js`, `scripts/serve.mjs`, `tests/` | Local server and the end-to-end test suite. Not needed to view the site. |

**Progressive enhancement is the main rule.** HTML holds all content, so the site is fully readable and navigable without JavaScript. Controls that only work with JavaScript (filter toolbar, theme toggle, form submit) ship `hidden` or `disabled` and are revealed by `script.js`.

`script.js` is a classic deferred script. It runs after the DOM is parsed, in this order: header/menu, disclosures, project filters, project hash links, active-section observer, contact form, scroll reveals, language links, storage helpers, visitor greeting, GitHub feed, theme. Each block is commented. `isArabic` (from `<html lang>`) selects every user-facing string, so one script serves both pages.

## 2. API integration: GitHub repositories (A3 §2)

The **Fresh from GitHub** section (`#github`) lists my public repositories live from the GitHub REST API: `GET https://api.github.com/users/0xffvirus/repos?per_page=100&sort=pushed`. The API is free and needs no key, so the site stays fully static.

**Flow (`loadRepos()`):**

1. **Cache check.** `localStorage["github-repos-v1"]` holds `{ savedAt, repos }`. If it is younger than 15 minutes, the list renders at once with no request. This makes repeat visits instant and keeps the page well under GitHub's limit of 60 unauthenticated requests per hour per IP.
2. **Loading state.** Six skeleton cards (`aria-hidden`) and the status text "Loading repositories from GitHub…". The grid has `aria-busy="true"`.
3. **Fetch with timeout.** `fetchRepos()` uses an `AbortController` that aborts after 8 seconds.
4. **Normalize.** Forks, archived repos and the profile README repo are skipped. Only the fields the page uses are kept: name, description, URL, language, stars, `pushed_at`, `created_at`.
5. **Save and render.** The normalized list is cached, then filtered, sorted and rendered (section 3).

**Error handling.** Every failure becomes a `GitHubError` with a `kind`, and each kind has its own message in both languages:

| Situation | Detected by | Message (English) |
| --- | --- | --- |
| No connection | `fetch` rejects and `navigator.onLine === false` | "You seem to be offline. Check your connection and try again." |
| Slow API | `AbortError` after 8 s | "GitHub is taking too long to respond…" |
| Rate limit | 403/429 with `x-ratelimit-remaining: 0` | "GitHub's hourly request limit was reached. Please try again after 10:42 PM." (time from `x-ratelimit-reset`) |
| Server/other HTTP error | `!response.ok` or a non-array body | "GitHub couldn't load my repositories right now (error 500)." |
| Other network failure | `fetch` rejects | "GitHub couldn't be reached right now…" |

The message is written to the polite live region `#repo-status`. **Try again** retries without the cache, and **Browse them on GitHub** is always offered as a way out. **Graceful degradation:** if a refresh fails but an older cached list exists, that list is shown with the note "saved 2 hours ago, because GitHub couldn't be reached" instead of an error.

**Security.** API text is never inserted as HTML. Cards are built with `createElement` and `textContent` (`repoCard()`), so a repository description such as `<img onerror=…>` shows as plain text (covered by a test). External links use `rel="noopener noreferrer"`.

## 3. Complex logic (A3 §3)

| Feature | Rules |
| --- | --- |
| **Repository filter + sort** | Step 1 filters by language, step 2 sorts. The language options are *built from the data*: counted, ordered by use, then by name, for example "Swift (3)". Repos without a language are grouped as "Other". Four sort orders: recently updated, newest, most stars (ties broken by the latest update), and name (case-insensitive). Six cards show at first; **Show all (N)** expands the list and reports `aria-expanded`. Changing the language collapses it again. |
| **Project filter + search** (from A2) | Category chip **and** every search word must match; Arabic/Latin normalization (section 5). |
| **Contact form checks** (from A2) | Required, trimmed, valid email, max length; submission is allowed only when every field passes, otherwise focus moves to the first invalid field (section 8). |
| **Visitor name check** | Trimmed and whitespace-collapsed; 1–40 characters; must start with a letter and contain only letters (any script, via Unicode `\p{L}`), spaces, `-` or `'`. Specific messages for empty and invalid input. Stored values are re-validated on load, so a corrupted key is ignored. |
| **Greeting that depends on the visitor** | `greetingFor()` combines three conditions: time of day (morning before 12, afternoon before 18, otherwise evening; Arabic uses صباح/مساء الخير), whether a name is saved, and whether it is the first or a returning visit. Right after saving, it says "Nice to meet you, Sara!". |
| **Visit counter** | Counted once per browser tab session: `sessionStorage["visit-counted"]` stops reloads and language switches from adding visits; the total lives in `localStorage["visit-count"]`. Invalid stored values reset to 0. |
| **Time-on-page timer** | Adds up only the stretches when the tab is visible (Page Visibility API + `performance.now()`), so a background tab doesn't count and throttled timers can't drift. Rendered every second as `mm:ss` (or `h:mm:ss`) in a `role="timer"` element, which screen readers don't announce every second. |

## 4. State management (A3 §4)

| State | Stored in | Updated by | Read by |
| --- | --- | --- | --- |
| Theme (A2) | `localStorage.theme` | theme toggle | pre-paint script, `script.js` |
| Visitor name | `localStorage["visitor-name"]` | **Save** / **Forget my name** | greeting, contact form pre-fill |
| Visit count | `localStorage["visit-count"]` + `sessionStorage["visit-counted"]` | page load (once per session) | visitor card |
| Repository view | `localStorage["github-repo-view"]` (`{ language, sort }`) | language and sort selects | GitHub feed on next load |
| Repository cache | `localStorage["github-repos-v1"]` | successful fetch | GitHub feed |
| Show all / fewer | in memory (`repoState.expanded`) | the toggle button | `renderRepos()` |

All feed state lives in one object, `repoState`. Every change goes through one function (`renderRepos()`), so the cards, the count, the status and the button can never disagree. Saved preferences are validated before use. An unknown sort falls back to "Recently updated", and a language that no longer exists falls back to "All languages".

**Storage failures.** `readStore()`/`writeStore()` wrap every access, including the `window.localStorage` getter itself, which some browsers make throw when storage is blocked. The page then works with in-memory state for that visit. The test suite caught this case: before the fix, blocking storage stopped `script.js` before the theme toggle was enabled.

## 5. Dynamic content: project filter and live search (A2 §2)

**Markup.** Each `article.project` has a `data-categories` attribute (for example `"web ai"`). Above the grid, `#project-tools` contains:

- a `role="group"` of `.chip` buttons with `data-filter` and `aria-pressed`
- a labelled `type="search"` input
- `#filter-status`, a `role="status"` live region

`#project-empty` follows the grid.

**Flow.**

1. On load, `searchIndex` maps each card to its categories and one normalized string: the title, caption, tags, project notes, and the category keys plus their localized chip names. Typing "games" or "الألعاب" therefore finds Last Trial.
2. `applyFilters()` runs on every chip click and every `input` event. A card is shown when it matches the active category and contains every search term (multi-word queries use AND). It sets `hidden` on cards and toggles the empty state.
3. The status text is written through `announceResults()`. Chip clicks and Reset write it at once. While the visitor types, it waits for a 450ms pause, so screen readers hear one announcement instead of one per keystroke.
4. Newly revealed cards fade in with a 60ms stagger (Web Animations API), unless reduced motion is requested. The card is also removed from the scroll-reveal observer, so the two animations never fight.
5. **Reset filters** clears the query, selects All, and moves focus to the search field, because the reset button itself disappears.
6. If a hash link targets a project that is currently filtered out (for example `#refit-details`), `openProjectDetails()` resets the filters first, so the link never lands on a hidden card.

**Search normalization (`normalizeSearch`).**

- `normalize("NFKD")` splits accented Latin letters, and Arabic hamza forms (أ إ آ ؤ ئ), into a base letter plus a combining mark.
- A regex then removes Latin combining marks, Arabic diacritics (harakat, shadda, sukun, superscript alef) and tatweel.
- `ى` maps to `ي` and `ة` to `ه`, followed by lowercasing.

So "resume" finds "résumé", and "اداره" finds "إدارة". Queries are only ever written with `textContent`, never as HTML, so arbitrary input cannot inject markup.

**Status wording.** English: "Showing all 5 projects", "Showing 3 of 5 projects", "No projects match “rust” in Web.". Arabic uses a grammar-neutral form with Western digits, following the brand's voice rules: "المشاريع المعروضة: 3 من 5". The echoed query is wrapped in Unicode isolates (U+2068/U+2069), so a Latin query like `C++` keeps its order inside Arabic text, and vice versa.

## 6. Data handling: theme saved in localStorage (A2 §3)

| Step | Where | What happens |
| --- | --- | --- |
| Before paint | inline `<head>` script | Reads `localStorage.theme`. `"dark"` and `"light"` are honored; anything else, or a storage error, falls back to `prefers-color-scheme`. Sets `<html data-theme>`. |
| Styles | `styles.css` | `:root[data-theme="dark"]` overrides the semantic tokens with the brand's dark palette (Black, Chalk, Soot, Carbon, Ash). Components never reference raw colors. The hero pattern image is a token too (`--hero-pattern`). |
| Toggle | `script.js` | Flips the theme, saves it, updates `aria-pressed` and `<meta name="theme-color">`. Uses `document.startViewTransition` for a cross-fade where available and motion is allowed. The current theme is tracked in a variable, because the transition applies the change asynchronously; rapid clicks each flip it. |
| OS change | `script.js` | Listens to `prefers-color-scheme`; follows it only while no explicit choice is saved. |

Storage failures are expected in some private modes. Every `localStorage` access is wrapped in `try`/`catch`, and the theme still applies for the current visit. The stored value is validated, so a corrupted key can't produce an unknown theme.

The contact form (§3, "simple form with validation and a confirmation message") still validates locally. See section 8.

## 7. Animation and transitions (A2 §4)

| Motion | Implementation |
| --- | --- |
| Hero entrance | CSS keyframes, staggered 80ms, after JS adds `.motion-ready` |
| Section reveal (once) | `IntersectionObserver` + Web Animations API, 650ms |
| Filter results | Fade + 12px rise, 400ms, 60ms stagger, new cards only |
| Theme switch | View Transitions cross-fade (progressive) |
| Form status | 200ms fade/slide when a success or error message appears |
| Menu, disclosures | Height and opacity animations that reverse smoothly on rapid toggles |
| Hover | Buttons lift 2px, covers zoom to 1.02, tags get a charcoal fill and a shine sweep (precise pointers only) |

Content is never hidden waiting for an animation. `prefers-reduced-motion: reduce` disables CSS animations and transitions globally, and each JS animation checks `reducedMotion.matches` first.

## 8. Error handling and user feedback (A2 §5)

| Situation | Feedback |
| --- | --- |
| Empty or whitespace-only field | Field-specific message, `aria-invalid="true"`, linked by `aria-describedby` |
| Malformed email | "Enter a valid email address, such as you@example.com." |
| Invalid submit | Summary in the polite status region; focus moves to the first invalid field |
| Valid submit | Confirmation that the checks passed and that **nothing was sent**, plus a pointer to the direct email link |
| No projects match | Status names the query and category; empty panel says what to try and offers Reset |
| Storage unavailable | Theme still works for the session; nothing breaks |
| JavaScript unavailable | All content visible; `<noscript>` note in the form; JS-only controls stay hidden |

The form is a frontend demo. There is no network request, so there is no loading or network-failure state, and the site never claims a message was delivered.

## 9. Brand identity

Elements from the owner's brand guidelines are integrated without changing the soft-mono look. Details and rationale are in `docs/design-docs.md` §19.

- **Echo pattern:** a CSS `::after` on the hero, shown from 1280px. It is masked toward the text and mirrored in RTL.
- **Diamond markers:** pure CSS (`::before`), in the filter chips and the Experience timeline (`.experience-row.is-current`).
- **Touch icon and link previews:** `apple-touch-icon`, Open Graph and Twitter tags per locale. Regenerate the preview images with `node scripts/make-og-images.mjs` after changing the hero text.

## 10. Accessibility

- One `h1`, landmark elements, a skip link, and logical heading order.
- Every control has a visible label or an accessible name. Chips and the theme toggle use `aria-pressed`; the theme toggle keeps a constant name ("Dark theme" / "الوضع الداكن").
- Focus is always visible (2px outline). Targets are at least 44×44px.
- Live regions announce form status and filter results politely.
- Arabic page: `lang="ar" dir="rtl"`, logical CSS properties, isolated Latin text, mirrored directional arrows.
- Contrast is AA in both themes; measured values are in `docs/design-docs.md` §18.

## 11. Performance (A3 §5)

**Assignment 3 changes**, measured with Lighthouse 12.8 (mobile preset = simulated slow 4G and a mid-range phone; local server):

| Page | Before (mobile) | After (mobile) | After (desktop) |
| --- | --- | --- | --- |
| `en.html` | Performance 81, CLS 0.338 | **Performance 96, CLS 0** | Performance 100 |
| `index.html` | Performance 74, CLS 0.338 | **Performance 90, CLS 0.015** | Performance 100 |

Accessibility and Best Practices are 100 on every run. SEO went from 91 to 100 after the `hreflang` links were made absolute.

| Change | Effect |
| --- | --- |
| **Removed the layout shift.** Without JavaScript the mobile nav sits in the page flow, and `script.js` then collapses it into the menu button. The whole page jumped up 278px (CLS 0.338). The inline `<head>` script now adds `.js` to `<html>`, and CSS applies the compact header and reserves the visitor card's space from the first paint. | CLS 0.338 → 0–0.015 |
| Portrait served as an 800px WebP instead of PNG | 504 KB → 36 KB |
| Removed unused full-size project PNGs (the pages only load the WebP variants) | −10 MB from the repository |
| Removed 27 font files that the CSS never loads (two other font families and OTF copies) | `assets/` 22 MB → 1 MB |
| GitHub data cached for 15 minutes; requests time out after 8 seconds | Repeat visits make no API call, and a slow API never hangs the section |
| Repo cards built in one `replaceChildren()` call; at most 6 rendered until **Show all** | One layout per update |

The layout-shift source was found with the `PerformanceObserver` `layout-shift` API on a throttled mobile load, rather than by guessing.

**Carried over from A1/A2:**

- No frameworks, no third-party scripts, and no web fonts on the English page. Arabic loads three local WOFF2 files with `font-display: swap`.
- Project screenshots are WebP in four widths with `srcset`/`sizes`, explicit `width`/`height` (no layout shift), `loading="lazy"` and `decoding="async"`.
- One stylesheet and one deferred script; the only inline code is a tiny pre-paint theme script.
- Filtering 5 cards is a linear scan over a precomputed index (no DOM re-querying while typing).

## 12. Compatibility

The site relies on widely supported features: CSS Grid/Flexbox, custom properties, logical properties, `:is()`, `inert`, `matchMedia`, `IntersectionObserver`, the Web Animations API, and `localStorage`. Newer features are optional and feature-detected, with a working fallback:

| Feature | Used for | Fallback |
| --- | --- | --- |
| `subgrid` | Aligning rows of neighboring project cards | Cards still lay out; rows may not align |
| View Transitions | Theme cross-fade | Instant switch |
| `element.animate` | Motion | No animation; final state applied |
| `IntersectionObserver` | Reveals, active nav link | Content shown without reveal |

The automated suite runs on Chromium, Firefox and WebKit (Safari's engine), at desktop size and on Pixel 7 and iPhone 14 profiles. See section 10.

## 13. Testing

End-to-end tests use [Playwright](https://playwright.dev/) and run against the real pages through `scripts/serve.mjs`.

```sh
npm install                 # once
npx playwright install      # once: downloads Chromium, Firefox, WebKit
npm test                    # all browsers and device profiles
npm run test:chromium       # quicker single-browser run
npm run test:report         # open the last HTML report
```

**Results (2026-11-28, Playwright 1.64.1):** 1,320 tests, **1,187 passed, 0 failed, 0 flaky**. The 133 skips are deliberate: layout-specific tests skip on the other layout, the overflow matrix runs in Chromium only, and Arabic-only checks skip on the English page.

**The GitHub API is mocked in every test.** `tests/fixtures.js` extends Playwright's `test` with an automatic fixture that answers `https://api.github.com/**` with fixed data (8 visible repos plus a fork, an archived repo and the profile repo, which must be skipped). Runs are deterministic, work offline, and never use up the real rate limit. Error specs override the route with 500, 403-rate-limit and network-failure responses.

| Project | Engine / device | Passed | Skipped |
| --- | --- | --- | --- |
| chromium | Desktop Chrome | 247 | 17 |
| firefox | Desktop Firefox | 237 | 27 |
| webkit | Desktop Safari | 237 | 27 |
| mobile-chrome | Pixel 7 | 233 | 31 |
| mobile-safari | iPhone 14 | 233 | 31 |

| Spec | Covers |
| --- | --- |
| `filter.spec.js` | Each chip's cards and count in both locales; search by title, caption, tag and notes; AND, case and accent folding; Arabic normalization (hamza, diacritics, tatweel, ة/ه); category-name search; chip + search; empty state and Reset focus; hash links to filtered-out projects (regression: scrolls into view); keyboard. |
| `theme.spec.js` | OS default; toggle state, storage, body color and theme-color; persistence across reload and languages; saved choice beats OS; live OS changes; invalid stored value; correct first paint before `script.js` runs; `localStorage` throwing; theme-color with a slow stylesheet (WebKit regression). |
| `form.spec.js` | Empty, whitespace and malformed-email errors with `aria-invalid` and focus; blur validation; maxlength; valid submission sends nothing and keeps input; errors clear on correction. |
| `navigation.spec.js` | `lang`/`dir`; desktop nav focus; mobile menu (button, Escape, outside click, link); cover and summary disclosures; language switch keeps the hash; skip link; footer year. |
| `progressive.spec.js` | JavaScript disabled: all projects visible, JS-only controls hidden, submit disabled, native details work, no overflow. |
| `motion.spec.js` | Reduced motion: no animations through every interaction. Motion allowed: revealed cards animate and finish. |
| `quality.spec.js` | No overflow at 360–1440px in both locales and themes; no console or page errors or failed requests; images load; alt text, link targets, `rel=noopener`, one h1, unique ids, accessible names, 44px targets. |
| `brand.spec.js` | Chip diamonds; timeline markers and rail; Western digits in Arabic; touch icon and 1200×630 previews; the Echo pattern stays on the end side, hidden below 1280px, never overlapping hero text (mutation-checked), and follows the theme; logo-only header below 390px; one announcement per typing pause; bidi-isolated query; rapid theme toggles. |
| `github.spec.js` (A3) | First six repos in order, skipping forks, archives and the profile repo; Show all / Show fewer; language filter then sort by stars; name and newest sorts; language options built from data with counts; remembered view after reload; 15-minute cache (one request across two loads); API text rendered as text, not HTML; HTTP 500 message and Try again recovery; rate-limit message with reset time; network failure; stale-cache fallback note; Arabic copy with Western digits. |
| `visitor.spec.js` (A3) | First-visit greeting and count; empty and invalid names rejected without saving; save → greeting, contact pre-fill, persists after reload, reload is not a new visit; second tab counts as visit 2 and says welcome back; Forget clears storage and the field; corrupted stored name ignored; timer shows 01:05 after 65 s (fake clock); Arabic name and greeting. |

**Bugs found by the suite and fixed:** in Firefox and WebKit, following a link to a filtered-out project didn't scroll to it. In WebKit, the theme-color tag could be left empty on load. Both are now regression tests.

## 14. Known limitations

- The contact form doesn't send messages (no backend, by design for this assignment). Direct email is the real channel.
- Without JavaScript the theme is always light, because the dark palette is applied by the pre-paint script.
- Content lives in two HTML files and must be kept in sync by hand.
- `og:image`, `og:url`, `canonical` and `hreflang` use the absolute GitHub Pages address. If the site moves, update them in both pages.
- The GitHub feed is unauthenticated. A visitor whose network has used up GitHub's 60 requests/hour sees the rate-limit message, unless a cached list exists.
- The visitor name and counters are per browser. Clearing site data resets them.
- Below 390px the header shows the logo without the name, because three controls leave no room. The full name is the hero heading right below.
- Automated tests don't replace a manual screen-reader pass or testing on physical devices.
