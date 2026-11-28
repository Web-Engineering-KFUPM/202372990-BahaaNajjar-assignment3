# AI Usage Report — Assignment 3

| | |
| --- | --- |
| **Project** | Bahaa Najjar — Portfolio with Advanced Functionality (SWE363 Assignment 3) |
| **Student** | Bahaa Mamdouh Najjar |
| **Student ID** | `202372990` |
| **Report date** | 2026-11-28 |

This report covers Assignment 3 only. Assignment 2's AI use is declared in that repository.

## 1. AI tools used

| Tool | Model | How I used it |
| --- | --- | --- |
| **Claude Code** (Anthropic's terminal coding agent) | Claude Opus 5.5 (`claude-opus-5-5`) | Main assistant. It found the Assignment 3 guidelines in the course repository, compared them with my Assignment 2 site, and asked me to decide the plan. It then implemented, tested, measured and documented the features, and created and pushed this repository with my permission. |
| Lighthouse 12.8 (run by Claude Code) | n/a (a measuring tool, not AI) | Performance, accessibility, best-practice and SEO audits before and after the changes. |

The same Claude Code session continued into Assignment 4. Its A4 work is declared in the A4 report.

## 2. Use cases: what AI helped with

| Area | Assistance |
| --- | --- |
| Requirements analysis | Found that I had no Assignment 3 repository and fetched the official A3 guidelines from the course repo. It mapped each requirement (§2–§5) onto features that build on my A2 site. |
| API integration | Wrote the GitHub feed: fetch with an 8-second timeout, normalized data, a 15-minute cache, skeleton loading, five specific error messages, Try again, and a fallback to the last saved list. |
| Complex logic | Wrote the language filter built from the data, four sort orders, Show all/fewer, and the greeting rules (time of day × saved name × first or returning visit). Also the once-per-session visit counter and the visible-time timer. |
| State management | Persisted the visitor name, visit count, repository view and API cache, with validation on load. Added a storage guard. |
| Debugging | The test suite showed the page broke when the browser blocks `localStorage` entirely. The AI traced it to reading `localStorage` outside the `try` block and fixed it. For the Lighthouse layout shift (CLS 0.338), it recorded `layout-shift` entries on a throttled mobile load, found that the no-JS mobile header was collapsing after load (a 278px jump), and fixed it with a pre-paint `.js` class. |
| Performance | Converted the portrait to WebP and found and removed about 21 MB of unused images and fonts. Ran Lighthouse on both pages, mobile and desktop, before and after. |
| Testing | Wrote an automatic Playwright fixture that mocks the GitHub API, plus `github.spec.js` and `visitor.spec.js`. Updated older tests for the new nav link and absolute URLs. |
| Documentation | Drafted the README, technical documentation §2–4, §11, §13 and §14, design-docs §20, and this report. |

## 3. Decisions I made

Claude Code asked before each product decision. My answers:

1. **Build on my Assignment 2 site** rather than starting from scratch.
2. **A separate Assignment 3 repository**, created through `gh` in the course organization, before starting Assignment 4.
3. **API:** my GitHub repositories (rather than weather, quotes or images).
4. **Deployment:** GitHub Pages.
5. **Commits are authored by me only.** No AI co-author line. AI-assisted commits carry the course's `Assisted-by:` trailer.
6. **Keep it simple:** no frameworks, no build step, no backend.

The AI proposed the rest (visitor card, timer, sort orders, cache length, error wording, which files to delete), and I accepted those proposals after seeing the result.

## 4. How the main AI-generated code works

My explanation of the important parts:

- **Fetching safely:** `fetchRepos()` starts an `AbortController` and aborts after 8 seconds, so a hanging API can't leave the section loading forever. It checks `response.ok` and looks at GitHub's rate-limit headers to tell a "limit reached" 403 apart from other errors. Each failure becomes a `GitHubError` with a `kind`, which `errorMessage()` turns into a friendly sentence in the page's language.
- **Cache first:** `loadRepos()` reads `{ savedAt, repos }` from `localStorage`. If it is under 15 minutes old, nothing is fetched. If a fetch fails and an old cache exists, the old list is shown with a note instead of an error.
- **One render path:** all feed state is in `repoState`. Changing the language or sort only updates `repoState` and calls `renderRepos()`, which filters, then sorts, then renders. So the cards, the count and the button always agree.
- **No HTML injection:** cards are built with `createElement` and `textContent`, never `innerHTML`, so text from the API can't run as code.
- **Counting visits once:** a `sessionStorage` flag marks the tab session as counted. A reload or switching language keeps the flag, but a new tab or a new day starts a new session.
- **Accurate timer:** instead of adding 1 every second (browsers slow down timers in background tabs), it stores `performance.now()` when the tab becomes visible and adds the elapsed time when it is hidden.
- **No layout jump:** the inline `<head>` script adds the `.js` class before the page paints. CSS uses it to lay out the compact mobile header and the visitor card right away, instead of after `script.js` runs.

## 5. Verification and my edits

**Verification performed during the session** (by Claude Code, in my terminal):

- `node --check js/script.js` after every JavaScript change.
- The full Playwright suite on Chromium, Firefox, WebKit, Pixel 7 and iPhone 14: **1,187 passed, 0 failed, 0 flaky** (133 deliberate skips). The GitHub API is mocked, including the error cases.
- Screenshots of the hero card and GitHub section in English (light, 1280px) and Arabic (dark, 390px), using the real GitHub API (40 repositories loaded).
- Lighthouse, mobile and desktop, on both pages, before and after: mobile performance 74–81 → 90–96, and CLS 0.338 → 0–0.015. Accessibility, Best Practices and SEO 100.
- `PerformanceObserver` `layout-shift` measurement to find the cause of the CLS before changing anything.

**My own edits and checks:**

- None to the generated code: reviewed and kept as generated.
- *(Student: before submitting, add anything you changed or tested yourself, such as trying the live site on your phone or saving your name and reloading.)*

## 6. Benefits, challenges, and what I learned

**Benefits**

- The AI found the official A3 guidelines and turned each rubric line into a concrete feature, so nothing was missed.
- Mocking the GitHub API in tests made 1,300 test runs possible without hitting GitHub's 60 requests/hour limit.
- Measuring before fixing (Lighthouse, then the layout-shift entries) found a real problem from Assignment 1 that I hadn't noticed: the mobile header jump.

**Challenges** (things that actually happened)

- The Playwright browsers weren't installed on this machine, so every test failed at first until they were downloaded.
- The first fix for the layout shift (reserving the visitor card's space) didn't change the score. Only the measurement showed the real cause was the header.
- The tests caught a crash when storage is fully blocked. The new code had passed `localStorage` itself as an argument, which already throws before the `try`.
- Making the preview URLs absolute broke an older test that expected relative links, so the test was updated to check the new, stricter rule.
- GitHub's API returns the profile README repository and forks, so they had to be filtered out to keep the list meaningful.

**What I learned** *(Student: rewrite in your own words.)*

- How to call a public REST API with `fetch`, handle every failure with a clear message, and cache responses to respect rate limits.
- Why `innerHTML` with API data is dangerous, and how `textContent` avoids it.
- The difference between `localStorage` and `sessionStorage`, and how to combine them to count visits correctly.
- How to find and fix layout shift (CLS) with Lighthouse and the `layout-shift` performance entries.
- How to mock external services in end-to-end tests.

## 7. Usage Log

One row per AI conversation (`C…`) or AI-generated artifact (`A…`). Full conversations go in the evidence ZIP under `conversations/`; the AI's output before my edits goes under `artifacts/` (section 8).

| ID | Tool (model) | Date | Purpose | Files affected | What you changed and how you verified it |
|----|--------------|------|---------|----------------|------------------------------------------|
| C01 | Claude Code (Claude Opus 5.5) | 2026-11-28 | Main session: found the A3 guidelines, planned with my decisions (§3), implemented, tested, measured, documented and pushed A3 (it then continued into A4) | All files listed in A01–A05 | Verified with the Playwright suite, screenshots, and Lighthouse (§5). **My changes:** none to the generated code. I made the decisions in §3. |
| A01 | Claude Code (Claude Opus 5.5) | 2026-11-28 | GitHub feed and visitor greeting (commit `ea7d05a`) | `index.html`, `en.html`, `css/styles.css`, `js/script.js` | Feature specs on 5 browser profiles; screenshots with real API data. **My changes:** None: reviewed and kept as generated. |
| A02 | Claude Code (Claude Opus 5.5) | 2026-11-28 | API mock fixture, new specs, updated expectations (commit `3800dc4`) | `tests/*` | Full suite passing. **My changes:** None: reviewed and kept as generated. |
| A03 | Claude Code (Claude Opus 5.5) | 2026-11-28 | Performance: WebP portrait, unused asset removal, layout-shift fix, storage-getter fix, accessible-name fix (commit `930a95d`) | `assets/*`, `css/styles.css`, `js/script.js`, `index.html`, `en.html`, `scripts/optimize_screenshots.py` (removed) | Lighthouse before/after; full suite. **My changes:** None: reviewed and kept as generated. |
| A04 | Claude Code (Claude Opus 5.5) | 2026-11-28 | Absolute canonical/hreflang/Open Graph URLs (commit `2f12cee`) | `index.html`, `en.html`, `tests/brand.spec.js`, `tests/quality.spec.js` | Lighthouse SEO 91 → 100; quality and brand specs. **My changes:** None: reviewed and kept as generated. |
| A05 | Claude Code (Claude Opus 5.5) | 2026-11-28 | Documentation drafts: README, technical documentation, design-docs §20, website structure, this report (the "docs:" commit) | `README.md`, `docs/*.md` | Checked against the code and the test/Lighthouse output. **My changes:** None: reviewed and kept as generated. |

## 8. AI evidence ZIP

Submitted on Blackboard as `202372990-bahaanajjar-assignment3-ai-evidence.zip`, together with the repository link. **Not committed** to this repository (`.gitignore` excludes `conversations/`, `artifacts/` and `*-ai-evidence.zip`).

```text
202372990-bahaanajjar-assignment3-ai-evidence.zip
├── conversations/
│   ├── C01-claude-code-main-session.md      # /export from Claude Code
│   └── C01-claude-code-main-session.jsonl   # raw, unedited transcript
└── artifacts/
    └── A01…A05 *.patch                      # AI output before my edits (git format-patch)
```

## 9. Declaration

> I declare that this report and the attached evidence document all of my AI use in this assignment, with complete and unedited conversations, and that I understand and can explain all the code I submitted. I understand that undeclared AI use or a false declaration will be treated as plagiarism according to KFUPM regulations.

**Name:** Bahaa Mamdouh Najjar
**Student ID:** `202372990`
**Date:** 2026-11-28
