# Bahaa Najjar — Portfolio with Advanced Functionality (SWE363 Assignment 3)

A responsive, bilingual (Arabic/English) personal portfolio built with plain HTML, CSS and JavaScript. Assignment 3 adds live data from the GitHub API with filtering and sorting, a visitor greeting that remembers the visitor and times the visit, and a performance pass that cut the assets from 22 MB to 1 MB and removed a large layout shift on mobile.

| | |
| --- | --- |
| **Student** | Bahaa Mamdouh Najjar · ID `202372990` |
| **Course** | SWE363 — Assignment 3: Advanced Functionality |
| **Repository** | [`202372990-BahaaNajjar-assignment3`](https://github.com/Web-Engineering-KFUPM/202372990-BahaaNajjar-assignment3) (public) |
| **Live demo** | <https://web-engineering-kfupm.github.io/202372990-BahaaNajjar-assignment3/> (Arabic) · [English](https://web-engineering-kfupm.github.io/202372990-BahaaNajjar-assignment3/en.html) |

## What's new in Assignment 3

| Requirement | Feature |
| --- | --- |
| **API integration** (§2) | **Fresh from GitHub:** my public repositories, loaded live from the GitHub REST API. It shows skeleton cards while loading and caches results for 15 minutes. Failures get specific, friendly messages (offline, timeout, rate limit with the reset time, server error), a **Try again** button and a link to GitHub. If a refresh fails, the last saved list is shown instead. |
| **Complex logic** (§3) | Repositories can be **filtered by language and sorted** (recently updated, newest, most stars, name). The language list is built from the data, with counts. A **greeting** changes with the time of day, whether you saved a name, and whether it's your first visit. A **visit counter** counts each tab session once, and a **time-on-page timer** pauses while the tab is hidden. The **name check** accepts any script, including Arabic. The project filter + search and the validated contact form carry over from A2. |
| **State management** (§4) | Saved in `localStorage`: the visitor's name (which also pre-fills the contact form), the visit count, the repository filter and sort, the API cache, and the light/dark theme. Saved values are validated on load, and blocked storage never breaks the page. |
| **Performance** (§5) | Lighthouse mobile performance went from 74–81 to 90–96, with layout shift (CLS) down from 0.34 to about 0. Accessibility, Best Practices and SEO all score 100. The portrait moved from a 504 KB PNG to a 36 KB WebP, and about 21 MB of unused images and fonts were removed. Details: [technical documentation §11](docs/technical-documentation.md#11-performance-a3-5). |
| **Testing** | 1,187 passing Playwright tests on Chromium, Firefox, WebKit, Pixel 7 and iPhone 14. The GitHub API is mocked, so runs are deterministic. |

Carried over from Assignments 1 and 2: Arabic (default) and English pages, project filter chips and accent-insensitive live search, a saved light/dark theme, animations that respect reduced motion, form validation, brand identity, an accessible mobile menu and a skip link.

## Run locally

The site has **no dependencies and no build step**. It needs an internet connection only for the GitHub section.

**Option A: just open it.** Double-click `index.html` (Arabic) or `en.html` (English).

**Option B: local server** (recommended; matches how it's hosted). Node.js 20+:

```sh
git clone https://github.com/Web-Engineering-KFUPM/202372990-BahaaNajjar-assignment3.git
cd 202372990-BahaaNajjar-assignment3
npm start                  # node scripts/serve.mjs 4173 — no install needed
```

Or with Python: `python3 -m http.server 4173`. Then open <http://127.0.0.1:4173>. Stop with <kbd>Ctrl</kbd>+<kbd>C</kbd>.

## Using the site

- **Say hello:** the card under the hero buttons greets you. Type your first name and press **Save**: the site remembers it, welcomes you back next time, and fills it into the contact form. **Not you? Forget my name** clears it. The card also shows your visit number and how long you've been on the page.
- **GitHub repositories:** in **GitHub** (header link), choose a **Language** and a **Sort by** order. Your choice is remembered. **Show all** reveals every repository. If GitHub can't be reached, the message says why; press **Try again** or follow the link to GitHub.
- **Browse projects:** pick a category chip, or type in **Search projects** (try `Flutter`, `game`, or `لعبة`). **Reset filters** appears when nothing matches.
- **Project details:** select a cover image or **Behind the project**.
- **Theme and language:** the moon/sun button switches light and dark (saved). `EN` / `ع` switches language and keeps your place.
- **Contact:** the form checks your input in the browser only, and **nothing is sent**. Use the email link to actually get in touch.

## Run the tests

```sh
npm install              # installs Playwright (dev only)
npx playwright install   # downloads the three browser engines, once
npm test                 # all browsers and device profiles
npm run test:chromium    # faster: one browser
npm run test:report      # open the HTML report
```

Playwright starts the local server automatically. What each spec covers is listed in [technical documentation §13](docs/technical-documentation.md#13-testing).

## Project structure

```text
├── index.html                 Arabic page (default)
├── en.html                    English page
├── css/styles.css             Design tokens (light + dark), components, responsive rules
├── js/script.js               Menu, filters/search, form, visitor greeting, GitHub feed, theme, motion
├── assets/
│   ├── images/                Portrait (WebP), brand logos, project screenshots (WebP)
│   └── font/                  The three Thmanyah Sans WOFF2 files used by the Arabic page
├── tests/                     Playwright end-to-end specs (+ fixtures.js: GitHub API mock)
├── scripts/
│   ├── serve.mjs              Zero-dependency static server
│   └── make-og-images.mjs     Renders link-preview images from og-image.html
├── docs/
│   ├── ai-usage-report.md     AI usage report, usage log and declaration
│   ├── technical-documentation.md
│   ├── design-docs.md         Design system decisions (soft-mono)
│   ├── website-structure.md
│   └── course/                Assignment guidelines
├── playwright.config.js
└── package.json               Dev-only (tests); the site needs nothing installed
```

## Deploying

The site is static and served by **GitHub Pages** from the `main` branch root (*Settings → Pages*). Any static host works. If the address changes, update the absolute `canonical`, `hreflang`, `og:url` and `og:image` URLs in both HTML files.

## Editing content

Project facts, links and translations live in the HTML. **Edit both `index.html` and `en.html`.** To add a project, copy an `<article class="project">`, set its `data-categories` (any of `web mobile games ai`), and give the cover link and `<details>` a matching id. GitHub repositories need no editing: new public repos appear automatically within 15 minutes. To show another account, change `GITHUB_USER` in `js/script.js`.

## AI use

I used **Claude Code (Claude Opus 5.5)** in the terminal, along with my own Claude Code agents:

- **Planning:** checking the Assignment 2 site against every Assignment 3 requirement and proposing features. I chose which ones to build.
- **Code:** the GitHub feed, the visitor card, and the storage guard.
- **Tests:** the API mock fixture and the new specs.
- **Performance:** Lighthouse runs, and finding the source of the layout shift.
- **Docs:** drafts of this README and the technical documentation.

Everything is declared, with the full log and my verification, in **[docs/ai-usage-report.md](docs/ai-usage-report.md)**. AI-assisted commits carry an `Assisted-by:` trailer.

## Documentation

- [Technical documentation](docs/technical-documentation.md): architecture, the API integration, logic and state (§2–4), performance (§11), compatibility and testing
- [Design decisions](docs/design-docs.md): tokens and components; Assignment 3 components in §20
- [AI usage report](docs/ai-usage-report.md)
