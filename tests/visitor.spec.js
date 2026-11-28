// @ts-check
// Visitor greeting: remembered name, visit counter and time-on-page timer.
import { test, expect } from "./fixtures.js";
import { openPage } from "./helpers.js";

test.describe("Visitor greeting (English)", () => {
  test("a first visit greets by time of day and counts visit 1", async ({ page }) => {
    await openPage(page, "en.html");
    await expect(page.locator("#visitor-greeting")).toHaveText(/^Good (morning|afternoon|evening)! Glad you stopped by\.$/);
    await expect(page.locator("#visit-count")).toHaveText("Visit 1");
    await expect(page.getByLabel("What should I call you?")).toBeVisible();
  });

  test("an empty or invalid name shows an error and saves nothing", async ({ page }) => {
    await openPage(page, "en.html");
    const input = page.getByLabel("What should I call you?");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("#visitor-name-error")).toHaveText("Please type your name first.");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await input.fill("<script>");
    await input.press("Enter");
    await expect(page.locator("#visitor-name-error")).toHaveText("Use letters, spaces, hyphens or apostrophes only.");
    await input.fill("Sara");
    await expect(page.locator("#visitor-name-error")).toBeEmpty();
    expect(await page.evaluate(() => localStorage.getItem("visitor-name"))).toBeNull();
  });

  test("saving a name greets the visitor, fills the contact form and survives a reload", async ({ page }) => {
    await openPage(page, "en.html");
    await page.getByLabel("What should I call you?").fill("  Sara   Al-Amri ");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("#visitor-greeting")).toHaveText("Nice to meet you, ⁨Sara Al-Amri⁩!");
    await expect(page.locator("#visitor-form")).toBeHidden();
    await expect(page.locator("#name")).toHaveValue("Sara Al-Amri");
    await page.reload();
    await expect(page.locator("#visitor-greeting")).toContainText("Sara Al-Amri");
    // A reload in the same tab session is not a new visit.
    await expect(page.locator("#visit-count")).toHaveText("Visit 1");
  });

  test("a returning visitor is welcomed back and the count goes up", async ({ page, context }) => {
    await openPage(page, "en.html");
    const second = await context.newPage();
    await openPage(second, "en.html");
    await expect(second.locator("#visit-count")).toHaveText("Visit 2");
    await expect(second.locator("#visitor-greeting")).toContainText("welcome back!");
  });

  test("Forget my name clears the saved name and the pre-filled field", async ({ page }) => {
    await openPage(page, "en.html");
    await page.getByLabel("What should I call you?").fill("Sara");
    await page.getByRole("button", { name: "Save" }).click();
    await page.getByRole("button", { name: "Not you? Forget my name" }).click();
    await expect(page.locator("#visitor-form")).toBeVisible();
    await expect(page.locator("#name")).toHaveValue("");
    expect(await page.evaluate(() => localStorage.getItem("visitor-name"))).toBeNull();
  });

  test("a corrupted stored name is ignored", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("visitor-name", "<b>x</b>"));
    await openPage(page, "en.html");
    await expect(page.locator("#visitor-form")).toBeVisible();
    await expect(page.locator("#visitor-greeting")).not.toContainText("<b>");
  });

  test("the timer counts the time on the page", async ({ page }) => {
    await page.clock.install();
    await openPage(page, "en.html");
    await page.clock.runFor(65_000);
    await expect(page.locator("#visit-timer")).toHaveText("01:05");
  });
});

test.describe("Visitor greeting (Arabic)", () => {
  test("accepts an Arabic name and greets in Arabic", async ({ page }) => {
    await openPage(page, "index.html");
    await expect(page.locator("#visit-count")).toHaveText("الزيارة رقم 1");
    await page.getByLabel("بماذا أناديك؟").fill("بهاء");
    await page.getByRole("button", { name: "حفظ" }).click();
    await expect(page.locator("#visitor-greeting")).toHaveText("تشرفت بمعرفتك يا ⁨بهاء⁩!");
  });
});
