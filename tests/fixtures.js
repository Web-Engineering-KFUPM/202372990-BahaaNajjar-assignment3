// Every spec imports `test` from here instead of @playwright/test. An automatic
// fixture answers the GitHub API with fixed data, so the suite is deterministic,
// works offline, and never uses up GitHub's 60 requests/hour limit.
import { test as base, expect } from "@playwright/test";

const day = 24 * 60 * 60 * 1000;
const iso = (daysAgo) => new Date(Date.now() - daysAgo * day).toISOString();
const repo = (name, language, stars, pushedDaysAgo, createdDaysAgo, extra = {}) => ({
  name,
  description: `${name} description`,
  html_url: `https://github.com/0xffvirus/${name}`,
  language,
  stargazers_count: stars,
  pushed_at: iso(pushedDaysAgo),
  created_at: iso(createdDaysAgo),
  fork: false,
  archived: false,
  ...extra,
});

// Eight visible repositories plus three the page must skip.
export const REPOS = [
  repo("pragma", "TypeScript", 4, 1, 40),
  repo("refit-app", "Dart", 9, 3, 200),
  repo("daily-chinese", "Swift", 2, 5, 90),
  repo("translate-screen", "Swift", 7, 8, 60),
  repo("CountryTracker", "Swift", 1, 12, 30),
  repo("ideas-explorer", "TypeScript", 0, 20, 300),
  repo("Storage-System", "JavaScript", 3, 40, 400),
  repo("interactive-study-notes", null, 0, 60, 10, { description: null }),
  repo("0xffvirus", null, 5, 2, 500),
  repo("forked-lib", "Go", 50, 1, 1, { fork: true }),
  repo("old-project", "C", 50, 1, 1, { archived: true }),
];
export const VISIBLE_REPOS = 8;

export const test = base.extend({
  githubApi: [
    async ({ page }, use) => {
      await page.route("https://api.github.com/**", (route) =>
        route.fulfill({ json: REPOS }),
      );
      await use();
    },
    { auto: true },
  ],
});
export { expect };
