import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PINNED = new Date("2026-12-26T10:00:00-05:00");

async function open(page: Page, path = "/app/") {
  await page.clock.setFixedTime(PINNED);
  await page.goto(path);
}

const sharedCycle = (over: Record<string, unknown> = {}) => ({
  regimenId: "ac", lastInfusion: "2026-12-20", cycleLength: 21, overrideStart: null, overrideEnd: null,
  location: "19104", gcsf: false, manualFluLevel: null, firstName: "Maria", language: "en", updated: "2026-12-26", ...over,
});
const shareLink = (c: object) => `/app/shared#d=${Buffer.from(JSON.stringify(c)).toString("base64url")}`;

const seedStore = (page: Page, state: Record<string, unknown>) =>
  page.addInitScript((st) => localStorage.setItem("nadir-cycle", JSON.stringify({ version: 1, state: st })), state);
const MARIA_STATE = { regimenId: "ac", lastInfusion: "2026-12-20", cycleLength: 21, location: "19104", acknowledged: true };

async function startMaria(page: Page) {
  await open(page);
  await page.getByRole("button", { name: /Try demo patient/ }).click();
  await expect(page.getByText("Day 6 of 21")).toBeVisible();
}

async function goCalendar(page: Page) {
  await page.getByRole("link", { name: "Calendar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your next 14 days" })).toBeVisible();
}

/** Press Tab until the focused element matches; proves the control is reachable by keyboard. */
async function tabTo(page: Page, matches: (label: string) => boolean, max = 60) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const label = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement | null;
      return e && ["A", "BUTTON", "INPUT", "SELECT"].includes(e.tagName) ? (e.getAttribute("aria-label") ?? e.textContent ?? "").trim() : "";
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
      await page.getByRole("link", { name: /30.*Likely lowest/ }).click(); // a bar in the Today chart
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
      await expect(page.getByText("दिन 4 / 21")).toBeVisible();
      await expect(page.getByText(/फ़्लू/).first()).toBeVisible();
      await page.getByRole("link", { name: /मुझे बुखार है/ }).click();
      await expect(page.getByText(/38°C \(100\.4°F\)/).first()).toBeVisible();
      await expect(page.locator('[lang="en"]').getByText(/Call your care team now/)).toBeVisible();
    });

    test("share link opens read-only in a fresh context; bad link shows a friendly error", async ({ page, browser }) => {
      await startMaria(page);
      await page.getByRole("button", { name: "Share", exact: true }).click();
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
      await other.getByRole("button", { name: /Dec 30.*Errands/ }).click();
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

    test("no WCAG A/AA violations and no horizontal scroll on core screens", async ({ page }) => {
      await open(page);
      const check = async (name: string) => {
        const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        expect(r.violations.map((v) => `${name}: ${v.id} ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${name} horizontal overflow`).toBeLessThanOrEqual(0);
      };
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await check("welcome");
      await page.getByRole("button", { name: /Try demo patient/ }).click();
      await expect(page.getByText("Day 6 of 21")).toBeVisible();
      await expect(page.getByText(/Showing data for/)).toBeVisible();
      await check("today");
      await page.getByRole("link", { name: "Calendar", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Your next 14 days" })).toBeVisible();
      await check("calendar");
      await page.getByRole("link", { name: /Dec 30.*Errands/ }).click();
      await expect(page.getByRole("heading", { name: "Why" })).toBeVisible();
      await expect(page.getByText(/Source:/).first()).toBeVisible();
      await check("day");
      await page.goto("/app/fever");
      await check("fever");
      await page.goto("/app/sources");
      await expect(page.getByText(/Used for/).first()).toBeVisible();
      await check("sources");
      await page.goto("/app/setup");
      await check("setup");
    });

    test("caregiver view labels a self-set flu level and shows the notes", async ({ page }) => {
      await page.clock.setFixedTime(PINNED);
      await page.goto(shareLink(sharedCycle({ location: "Nodata", manualFluLevel: "a_lot", regimenId: "docetaxel" })));
      await expect(page.getByText(/Shared by Maria/)).toBeVisible();
      await expect(page.getByText("set by you").first()).toBeVisible();
      await expect(page.getByText("A flu level you set is being used.")).toBeVisible();
    });

    test("print plan marks a self-set flu level", async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("nadir-cycle", JSON.stringify({ version: 1, state: {
        regimenId: "docetaxel", lastInfusion: "2026-12-20", cycleLength: 21, overrideStart: null, overrideEnd: null,
        location: "Nodata", gcsf: false, manualFluLevel: "a_lot", firstName: "", phone: "", language: "en", units: "C",
        acknowledged: true, demo: null, demoEventDate: null, saved: null } })));
      await page.clock.setFixedTime(PINNED);
      await page.goto("/app/print");
      await expect(page.getByRole("article")).toContainText("set by you");
    });

    test("caregiver language switch works and is never saved to the caregiver's own settings", async ({ page }) => {
      await page.clock.setFixedTime(PINNED);
      await page.goto(shareLink(sharedCycle({ language: "hi" })));
      await expect(page.getByRole("heading", { name: "आपके अगले 14 दिन" })).toBeVisible();
      await page.getByRole("button", { name: /^भाषा/ }).click();
      await page.getByRole("menuitemradio", { name: "English" }).click();
      await expect(page.getByRole("heading", { name: "Your next 14 days" })).toBeVisible();
      await page.waitForTimeout(600);
      await expect(page.getByRole("heading", { name: "Your next 14 days" })).toBeVisible(); // did not snap back
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("nadir-cycle") ?? "{}")?.state?.language ?? "en");
      expect(saved).toBe("en");
    });

    test("an old shared link says it is out of date instead of asking the caregiver to edit a cycle", async ({ page }) => {
      await page.clock.setFixedTime(PINNED);
      await page.goto(shareLink(sharedCycle({ lastInfusion: "2026-10-01" })));
      await expect(page.getByRole("alert")).toContainText("out of date");
      await expect(page.getByRole("alert")).not.toContainText("check your cycle details");
    });

    test("caregiver view shows the disclaimer, with English beneath Hindi", async ({ page }) => {
      await page.clock.setFixedTime(PINNED);
      await page.goto(shareLink(sharedCycle()));
      await expect(page.getByText(/It is not medical advice and does not diagnose/)).toBeVisible();
      await page.goto(shareLink(sharedCycle({ language: "hi" })));
      await expect(page.getByText(/यह चिकित्सा सलाह नहीं है/)).toBeVisible();
      await expect(page.locator('[lang="en"]').getByText(/It is not medical advice and does not diagnose/)).toBeVisible();
    });

    test("setup shows errors for an overlong name and phone", async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("nadir-cycle", JSON.stringify({ version: 1, state: { acknowledged: true } })));
      await page.clock.setFixedTime(PINNED);
      await page.goto("/app/setup");
      await page.getByLabel("Last infusion date").fill("20-12-2026");
      await page.getByLabel("City or ZIP code").fill("19104");
      await page.getByLabel(/First name/).fill("x".repeat(41));
      await page.getByLabel(/After-hours number/).fill("1".repeat(31));
      await page.getByRole("button", { name: "Show my 14 days" }).click();
      await expect(page.getByRole("alert").filter({ hasText: /name/i })).toBeVisible();
      await expect(page.getByRole("alert").filter({ hasText: /number|phone/i })).toBeVisible();
    });

    test("language dropdown is built from the language files and marks unreviewed ones as beta", async ({ page }) => {
      await open(page, "/app/welcome");
      const pick = async (name: string) => {
        await page.getByRole("button", { name: /^(Language|Idioma|भाषा)/ }).click();
        await page.getByRole("menuitemradio", { name }).click();
      };
      await page.getByRole("button", { name: /^Language/ }).click();
      await expect(page.getByRole("menuitemradio")).toHaveText(["English", "Español", "हिन्दी"]);
      await expect(page.getByRole("menuitemradio", { name: "English" })).toHaveAttribute("aria-checked", "true");
      await page.keyboard.press("Escape");
      await expect(page.getByText("Beta, machine-translated")).toHaveCount(0); // English is reviewed
      await pick("Español");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Qué días parecen de menor riesgo en este ciclo?");
      await expect(page.getByText("Beta, traducción automática")).toBeVisible();
      await pick("हिन्दी");
      await expect(page.getByText("बीटा, मशीन अनुवाद")).toBeVisible();
      await pick("English");
      await expect(page.getByText(/^Beta/)).toHaveCount(0);
    });

    test("translated screens always show the English disclaimer and fever card beneath", async ({ page }) => {
      await seedStore(page, { ...MARIA_STATE, language: "es" });
      await open(page, "/app/welcome");
      await expect(page.getByText("Beta, traducción automática")).toBeVisible();
      await expect(page.getByText(/No es un consejo médico|no es un consejo médico/).first()).toBeVisible();
      await expect(page.locator('[lang="en"]').getByText(/It is not medical advice and does not diagnose/)).toBeVisible();
      await page.goto("/app/fever");
      await expect(page.getByRole("heading", { name: "Plan para la fiebre" })).toBeVisible();
      await expect(page.locator('[lang="en"]').getByText(/Call your care team now/)).toBeVisible();
      await expect(page.locator('[lang="en"]').getByText(/100\.4°F \(38°C\)/)).toBeVisible();
      await page.goto("/app/sources");
      await expect(page.locator('[lang="en"]').getByText(/It is not medical advice and does not diagnose/)).toBeVisible();
    });

    test("print plan in Spanish keeps the English disclaimer and fever rule and still fits one page", async ({ page }) => {
      await seedStore(page, { ...MARIA_STATE, language: "es" });
      await open(page, "/app/print");
      await expect(page.locator('article [lang="en"]').getByText(/It is not medical advice and does not diagnose/)).toBeVisible();
      await expect(page.locator('article [lang="en"]').getByText(/Call your care team now/)).toBeVisible();
      await page.emulateMedia({ media: "print" });
      const pdf = await page.pdf({ preferCSSPageSize: true, format: "Letter" });
      expect((pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length).toBe(1);
    });

    test("no WCAG violations in Spanish on the calendar and fever screens", async ({ page }) => {
      await seedStore(page, { ...MARIA_STATE, language: "es" });
      await open(page, "/app/calendar");
      await expect(page.getByRole("heading", { name: "Tus próximos 14 días" })).toBeVisible();
      for (const where of ["/app/calendar", "/app/", "/app/fever"]) {
        if (where !== "/app/calendar") await page.goto(where);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        expect(r.violations.map((v) => `${where}: ${v.id}`)).toEqual([]);
      }
    });

    test("Today: yellow hero, stat tiles, range tabs, labeled chart and nadir shading", async ({ page }) => {
      await startMaria(page);
      await expect(page.getByLabel("Your plan for today")).toContainText("Recovering");
      await expect(page.getByText("Local virus level")).toBeVisible();
      await expect(page.getByText("Tonight's low")).toBeVisible();
      await expect(page.getByText("4of 4").or(page.getByText("of 4")).first()).toBeVisible();
      await expect(page.getByText(/°F/).first()).toBeVisible();
      const bars = page.locator('a[href^="/app/day/"]');
      await expect(bars).toHaveCount(14);
      await expect(bars.first().locator("svg")).toHaveCount(3); // every bar carries one icon per activity, not colour alone
      await page.getByRole("tab", { name: "7d" }).click();
      await expect(bars).toHaveCount(7);
      await page.getByRole("tab", { name: "14d" }).click();
      await expect(bars).toHaveCount(14);
      for (const w of ["Go", "Go with care", "Avoid if you can"]) await expect(page.getByRole("list", { name: "How to read this" }).getByText(w, { exact: true })).toBeVisible();
      await expect(page.getByText("Nadir window")).toBeVisible();
      await page.getByRole("tab", { name: "Cycle" }).click();
      await expect(page.getByRole("img", { name: /Typical phase of each day of your 21-day cycle/ })).toBeVisible();
      await expect(page.getByText("Typical lowest days: cycle day 10 to 14. Today is day 6.")).toBeVisible();
    });

    test("bottom navigation: Today, Calendar, Share, Settings", async ({ page }) => {
      await startMaria(page);
      const nav = page.getByRole("navigation", { name: "Main navigation" });
      await expect(nav.getByText(/^(Today|Calendar|Share|Settings)$/)).toHaveCount(4);
      await nav.getByRole("link", { name: "Settings" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Settings");
      await nav.getByRole("link", { name: "Calendar" }).click();
      await expect(page.getByRole("heading", { name: "Your next 14 days" })).toBeVisible();
      await nav.getByRole("link", { name: "Today" }).click();
      await expect(page.getByText("Day 6 of 21")).toBeVisible();
    });

    test("day detail: exposure curve and why cards with points that add up, no percentages", async ({ page }) => {
      await startMaria(page);
      await page.getByRole("link", { name: /30.*Likely lowest/ }).click();
      await expect(page.getByRole("heading", { name: "Exposure curve" })).toBeVisible();
      await expect(page.locator("section[aria-labelledby=why-h]").getByText("Score 4 of 5")).toBeVisible();
      const points = await page.locator("#why-h ~ ul [data-points]").allInnerTexts();
      const nums = points.map((x) => parseInt(x, 10));
      expect(nums.length).toBeGreaterThanOrEqual(2);
      expect(nums.reduce((a, b) => a + b, 0)).toBe(4); // phase 2 + community 2 = today's score of 4
      await expect(page.locator("#why-h ~ ul").first()).toContainText(/of 4/);
      await expect(page.locator("#why-h ~ ul").first()).not.toContainText("%"); // a share of a score must not read as a probability
    });

    test("the fever button never hides the end of a screen", async ({ page }) => {
      await startMaria(page);
      const clearOfFever = async (name: string) => {
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        const lastBottom = await page.evaluate(() => document.querySelector("main")!.lastElementChild!.getBoundingClientRect().bottom);
        const fever = await page.locator("[data-fever-button]").boundingBox();
        expect(lastBottom, `${name}: last content bottom vs fever button top`).toBeLessThanOrEqual(fever!.y);
      };
      await clearOfFever("today");
      await page.getByRole("link", { name: "Calendar", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Your next 14 days" })).toBeVisible();
      await clearOfFever("calendar");
      await page.goto("/app/day/2026-12-30");
      await expect(page.getByRole("heading", { name: "Why" })).toBeVisible();
      await clearOfFever("day");
      await page.goto("/app/welcome");
      await clearOfFever("welcome");
    });

    test("the demo button is visible on the first screen without scrolling, with a short notice above it", async ({ page }) => {
      await open(page, "/app/welcome");
      await expect(page.getByRole("button", { name: /Try demo patient/ })).toBeInViewport();
      await expect(page.getByRole("button", { name: /Try Delhi demo/ })).toBeAttached();
      await expect(page.getByTestId("short-notice")).toContainText(/not medical advice/i);
      await expect(page.getByTestId("short-notice")).toContainText(/100\.4°F \(38°C\)/);
      await expect(page.getByText(/It is not medical advice and does not diagnose/)).toBeVisible(); // full notice still on the page
    });

    test("each chart bar shows all three activities, not only the strictest", async ({ page }) => {
      await startMaria(page);
      const bar = page.getByRole("link", { name: /30.*Likely lowest/ });
      await expect(bar.locator("[data-activity]")).toHaveCount(3);
      await expect(page.getByText(/errands, visits and travel, top to bottom/i)).toBeVisible();
    });

    test("a slow first load tells the person the free server is waking up", async ({ page }) => {
      await seedStore(page, MARIA_STATE);
      await page.route("**/api/v1/plan", async (route) => { await new Promise((r) => setTimeout(r, 4500)); await route.continue(); });
      await open(page);
      await expect(page.getByTestId("wake-notice")).toBeVisible({ timeout: 4400 });
      await expect(page.getByTestId("wake-notice")).toContainText(/about a minute/i);
      await expect(page.getByText("Day 6 of 21")).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId("wake-notice")).toHaveCount(0);
    });

    test("privacy lines say what is sent to the server and to Open-Meteo", async ({ page }) => {
      await open(page, "/app/welcome");
      await expect(page.getByText(/sent to our server only to build your plan/i)).toBeVisible();
      await page.goto("/app/setup");
      await expect(page.getByText(/place to Open-Meteo/i)).toBeVisible();
    });

    test("the fever page opened directly, with no saved cycle, still has a way back", async ({ page }) => {
      await open(page, "/app/fever");
      await expect(page.getByRole("heading", { name: "Fever plan" })).toBeVisible();
      await page.getByRole("link", { name: /Back/ }).click();
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Which days look lower-risk");
    });

    test("every page can be reached from every other: Sources, Settings, Calendar, Today and back", async ({ page }) => {
      await seedStore(page, MARIA_STATE);
      await open(page, "/app/sources");
      const nav = page.getByRole("navigation", { name: "Main navigation" });
      await nav.getByRole("link", { name: "Calendar" }).click();
      await expect(page.getByRole("heading", { name: "Your next 14 days" })).toBeVisible();
      await nav.getByRole("link", { name: "Sources" }).click();
      await expect(page.getByRole("link", { name: /Back/ })).toBeVisible();
      await nav.getByRole("link", { name: "Settings" }).click();
      await page.getByRole("link", { name: "Print plan" }).click();
      await page.getByRole("link", { name: /Back/ }).click();
      await expect(page).toHaveURL(/\/app\/?$/);
    });

    test("keyboard-only core flow", async ({ page }) => {
      await open(page);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible(); // wait for the first render
      await tabTo(page, (l) => l.startsWith("Try demo patient"));
      await page.keyboard.press("Enter");
      await expect(page.getByText("Day 6 of 21")).toBeVisible();
      await tabTo(page, (l) => /30.*Likely lowest/.test(l));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { name: "Why" })).toBeVisible();
      await tabTo(page, (l) => l.includes("I have a fever"));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { name: "Fever plan" })).toBeVisible();
    });
  });
}
