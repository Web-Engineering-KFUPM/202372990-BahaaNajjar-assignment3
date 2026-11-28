// @ts-check
// GitHub feed: API data, language filter + sort, caching, and error handling.
import { test, expect, REPOS, VISIBLE_REPOS } from "./fixtures.js";
import { openPage, trackErrors } from "./helpers.js";

const names = (page) => page.locator(".repo-name").allTextContents();
const clean = (list) => list.map((name) => name.replace(" ↗", ""));

test.describe("GitHub feed (English)", () => {
  test("shows the first six repositories, skipping forks, archives and the profile repo", async ({ page }) => {
    const errors = trackErrors(page);
    await openPage(page, "en.html");
    await expect(page.locator("#repo-status")).toHaveText(`Showing 6 of ${VISIBLE_REPOS} repositories`);
    const shown = clean(await names(page));
    expect(shown).toEqual(["pragma", "refit-app", "daily-chinese", "translate-screen", "CountryTracker", "ideas-explorer"]);
    expect(shown).not.toContain("forked-lib");
    await expect(page.locator(".repo-card").last()).toContainText("Updated");
    expect(errors).toEqual([]);
  });

  test("Show all expands the list and Show fewer collapses it", async ({ page }) => {
    await openPage(page, "en.html");
    const more = page.locator("#repo-more");
    await expect(more).toHaveText(`Show all (${VISIBLE_REPOS})`);
    await more.click();
    await expect(page.locator(".repo-card")).toHaveCount(VISIBLE_REPOS);
    await expect(page.locator(".repo-card").last()).toContainText("No description yet.");
    await more.click();
    await expect(page.locator(".repo-card")).toHaveCount(6);
  });

  test("filter by language, then sort by stars", async ({ page }) => {
    await openPage(page, "en.html");
    await page.getByLabel("Language").selectOption("Swift");
    await expect(page.locator("#repo-status")).toHaveText("Showing all 3 repositories");
    await page.getByLabel("Sort by").selectOption("stars");
    expect(clean(await names(page))).toEqual(["translate-screen", "daily-chinese", "CountryTracker"]);
    await expect(page.locator("#repo-more")).toBeHidden();
  });

  test("sorts by name and by newest", async ({ page }) => {
    await openPage(page, "en.html");
    await page.getByLabel("Sort by").selectOption("name");
    expect(clean(await names(page))[0]).toBe("CountryTracker");
    await page.getByLabel("Sort by").selectOption("created");
    expect(clean(await names(page))[0]).toBe("interactive-study-notes");
  });

  test("language options are built from the data, most used first", async ({ page }) => {
    await openPage(page, "en.html");
    await expect(page.locator("#repo-language option")).toHaveText([
      "All languages", "Swift (3)", "TypeScript (2)", "Dart (1)", "JavaScript (1)", "Other (1)",
    ]);
  });

  test("the chosen view is remembered after a reload", async ({ page }) => {
    await openPage(page, "en.html");
    await page.getByLabel("Language").selectOption("TypeScript");
    await page.getByLabel("Sort by").selectOption("name");
    await page.reload();
    await expect(page.getByLabel("Language")).toHaveValue("TypeScript");
    await expect(page.getByLabel("Sort by")).toHaveValue("name");
    expect(clean(await names(page))).toEqual(["ideas-explorer", "pragma"]);
  });

  test("a second visit within 15 minutes uses the cache, not the network", async ({ page }) => {
    let calls = 0;
    await page.route("https://api.github.com/**", (route) => {
      calls += 1;
      return route.fulfill({ json: REPOS });
    });
    await openPage(page, "en.html");
    await expect(page.locator(".repo-card")).toHaveCount(6);
    await page.reload();
    await expect(page.locator(".repo-card")).toHaveCount(6);
    expect(calls).toBe(1);
  });

  test("API text is rendered as text, never as HTML", async ({ page }) => {
    await page.route("https://api.github.com/**", (route) =>
      route.fulfill({ json: [{ ...REPOS[0], description: "<img src=x onerror=alert(1)>" }] }),
    );
    await openPage(page, "en.html");
    await expect(page.locator(".repo-description")).toHaveText("<img src=x onerror=alert(1)>");
    await expect(page.locator(".repo-card img")).toHaveCount(0);
  });
});

test.describe("GitHub feed errors", () => {
  test("a server error shows a friendly message, and Try again recovers", async ({ page }) => {
    let fail = true;
    await page.route("https://api.github.com/**", (route) =>
      fail ? route.fulfill({ status: 500, body: "" }) : route.fulfill({ json: REPOS }),
    );
    await openPage(page, "en.html");
    await expect(page.locator("#repo-status")).toHaveText("GitHub couldn’t load my repositories right now (error 500).");
    await expect(page.locator("#repo-tools")).toBeHidden();
    await expect(page.getByRole("link", { name: "Browse them on GitHub" })).toBeVisible();
    fail = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.locator(".repo-card")).toHaveCount(6);
    await expect(page.locator("#repo-error")).toBeHidden();
  });

  test("the rate limit message names the reset time", async ({ page }) => {
    await page.route("https://api.github.com/**", (route) =>
      route.fulfill({
        status: 403,
        headers: {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 600),
          "access-control-expose-headers": "x-ratelimit-remaining, x-ratelimit-reset",
        },
        body: "",
      }),
    );
    await openPage(page, "en.html");
    await expect(page.locator("#repo-status")).toContainText("hourly request limit was reached. Please try again after");
  });

  test("a network failure shows a message instead of breaking the page", async ({ page }) => {
    await page.route("https://api.github.com/**", (route) => route.abort("failed"));
    await openPage(page, "en.html");
    await expect(page.locator("#repo-status")).toHaveText(/couldn’t be reached|offline/);
    await expect(page.locator("#repo-retry")).toBeVisible();
  });

  test("when a refresh fails, the saved list is shown with a note", async ({ page }) => {
    await page.addInitScript((repos) => {
      const old = repos.slice(0, 2).map((r) => ({
        name: r.name, description: r.description, url: r.html_url, language: r.language,
        stars: r.stargazers_count, updated: r.pushed_at, created: r.created_at,
      }));
      localStorage.setItem("github-repos-v1", JSON.stringify({ savedAt: Date.now() - 3600000, repos: old }));
    }, REPOS);
    await page.route("https://api.github.com/**", (route) => route.abort("failed"));
    await openPage(page, "en.html");
    await expect(page.locator(".repo-card")).toHaveCount(2);
    await expect(page.locator("#repo-status")).toContainText("because GitHub couldn’t be reached");
  });
});

test.describe("GitHub feed (Arabic)", () => {
  test("uses Arabic copy with Western digits", async ({ page }) => {
    await openPage(page, "index.html");
    await expect(page.locator("#repo-status")).toHaveText(`المستودعات المعروضة: 6 من ${VISIBLE_REPOS}`);
    await expect(page.locator(".repo-card").first()).toContainText("آخر تحديث");
    expect(await page.locator("#github").textContent()).not.toMatch(/[٠-٩]/);
  });
});
