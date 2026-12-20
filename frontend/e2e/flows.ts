import { expect, test, type Page } from "@playwright/test";

const PINNED = new Date("2026-12-26T10:00:00-05:00");

async function open(page: Page, path = "/app/") {
  await page.clock.setFixedTime(PINNED);
  await page.goto(path);
}

async function startMaria(page: Page) {
  await open(page);
  await page.getByRole("button", { name: /Try demo patient/ }).click();
  await expect(page.getByRole("heading", { name: "Your next 14 days" })).toBeVisible();
}

/** Press Tab until the focused element matches; proves the control is reachable by keyboard. */
async function tabTo(page: Page, matches: (label: string) => boolean, max = 60) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const label = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement | null;
      return e ? (e.getAttribute("aria-label") ?? e.textContent ?? "").trim() : "";
    });
    if (matches(label)) return;
  }
  throw new Error("element not reachable by keyboard");
}

export function registerFlows(label: string) {
  test.describe(`Nadir ${label}`, () => {
    test("Maria flow: calendar, Dec 30 detail with why, fever card", async ({ page }) => {
      await startMaria(page);
      await expect(page.getByText("Likely lowest-immunity days: Dec 30 to Jan 3")).toBeVisible();
      await expect(page.getByText(/Showing data for Philadelphia, Pennsylvania/)).toBeVisible();
      await expect(page.getByText(/week ending Dec 12/).first()).toBeVisible();
      await page.getByRole("link", { name: /^Dec 30, Errands/ }).click();
      await expect(page.getByRole("heading", { name: /Wednesday, December 30|Wednesday, Dec/ })).toBeVisible();
      await expect(page.getByText("Day 10 of your cycle")).toBeVisible();
      await expect(page.getByText(/Likely lowest \(nadir\)/).first()).toBeVisible();
      await expect(page.getByRole("heading", { name: "Why" })).toBeVisible();
      await expect(page.getByText(/typical lowest-immunity days/)).toBeVisible();
      await expect(page.getByText("Avoid if you can").first()).toBeVisible();
      await page.getByRole("link", { name: /I have a fever/ }).click();
      await expect(page.getByRole("heading", { name: "Fever plan" })).toBeVisible();
      await expect(page.getByText(/100\.4°F \(38°C\)/)).toBeVisible();
    });

    test("Delhi demo is Hindi with Celsius first and English beneath the fever card", async ({ page }) => {
      await open(page);
      await page.getByRole("button", { name: /Try Delhi demo/ }).click();
      await expect(page.getByRole("heading", { name: "आपके अगले 14 दिन" })).toBeVisible();
      await expect(page.getByText(/फ़्लू/).first()).toBeVisible();
      await page.getByRole("link", { name: /मुझे बुखार है/ }).click();
      await expect(page.getByText(/38°C \(100\.4°F\)/).first()).toBeVisible();
      await expect(page.locator('[lang="en"]').getByText(/Call your care team now/)).toBeVisible();
    });

    test("share link opens read-only in a fresh context; bad link shows a friendly error", async ({ page, browser }) => {
      await startMaria(page);
      await page.getByRole("button", { name: /Share with caregiver/ }).click();
      await expect(page.getByText("Anyone with this link can see this plan.")).toBeVisible();
      const url = await page.getByRole("textbox").inputValue();
      expect(url).toContain("/app/shared#d=");
      expect(url).not.toMatch(/phone|555/);
      const ctx = await browser.newContext({ timezoneId: "America/New_York", locale: "en-US" });
      const other = await ctx.newPage();
      await other.clock.setFixedTime(PINNED);
      await other.goto(url);
      await expect(other.getByText(/Shared by Maria, updated Dec 26/)).toBeVisible();
      await expect(other.getByText("Read-only view")).toBeVisible();
      await expect(other.getByRole("link", { name: "My cycle" })).toHaveCount(0);
      await other.getByRole("button", { name: /^Dec 30, Errands/ }).click();
      await expect(other.getByRole("heading", { name: "Why" })).toBeVisible();
      await other.goto("/app/shared#d=garbage!!");
      await expect(other.getByRole("alert")).toContainText("damaged or incomplete");
      await ctx.close();
    });

    test("print page renders on exactly one page", async ({ page }) => {
      await startMaria(page);
      await page.goto("/app/print");
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Nadir plan");
      await page.emulateMedia({ media: "print" });
      const pdf = await page.pdf({ preferCSSPageSize: true, format: "Letter" });
      const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
      expect(pages.length).toBe(1);
    });

    test("keyboard-only core flow", async ({ page }) => {
      await open(page);
      await tabTo(page, (l) => l.startsWith("Try demo patient"));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { name: "Your next 14 days" })).toBeVisible();
      await tabTo(page, (l) => l.startsWith("Dec 30, Errands"));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { name: "Why" })).toBeVisible();
      await tabTo(page, (l) => l.includes("I have a fever"));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { name: "Fever plan" })).toBeVisible();
    });
  });
}
