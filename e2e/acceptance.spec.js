import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { readFile } from "node:fs/promises";

const offlineApp = pathToFileURL(path.resolve("releases/monsoon-access-lab.html")).href;
const nav = (page, name) => page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name, exact: true });
const button = (page, name) => page.getByRole("button", { name });
const fits = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

for (const offline of [false, true]) {
  test("guided exercise runs in isolation " + (offline ? "at 320px offline" : "on the production build"), async ({ page }) => {
    const errors = [], external = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route(/^https?:/, route => {
      if (!offline && new URL(route.request().url()).hostname === "127.0.0.1") return route.continue();
      external.push(route.request().url());
      return route.abort();
    });
    if (offline) await page.setViewportSize({ width: 320, height: 720 });
    await page.goto((offline ? offlineApp : "/") + "#/brief");
    await button(page, "Plan with slots and kits").click();
    await page.getByLabel("Shared outreach kits").selectOption("175");
    await nav(page, "Brief").click();
    await expect(page.locator("pre")).toContainText("445 of 527");
    await button(page, "Mark reviewed").click();
    await nav(page, "Overview").click();
    await page.getByRole("link", { name: "Start guided exercise" }).click();
    const card = page.getByRole("region", { name: "Exercise decision" });
    await expect(card).toContainText("6,300");
    await expect(page.locator("#page-title")).toBeFocused();
    await fits(page);
    await button(page, /Next.*Travel/).click();
    await expect(card).toContainText("31.9 min");
    await button(page, "Show metro route").click();
    await expect(page.locator(".map-key").first()).toContainText("Metro ride");
    await fits(page);
    await button(page, /Next.*Supplies/).click();
    await expect(card).toContainText("420 / 527");
    await page.getByLabel("Shared outreach kits").selectOption("175");
    await expect(card).toContainText("445 / 527");
    await expect(card).toContainText("17 more requests");
    await page.getByLabel("Shared outreach kits").selectOption("200");
    await expect(card).toContainText("462 / 527");
    await fits(page);
    await button(page, /Next.*Recovery/).click();
    await button(page, "Reopen Marathahalli Underpass").click();
    await expect(card).toContainText("42,200");
    await fits(page);
    await button(page, "Restart tour").click();
    await button(page, /03.*Supplies/).click();
    await expect(card).toContainText("420 / 527");
    await expect(page.getByRole("link", { name: "Watch the captioned demo" })).toHaveCount(offline ? 0 : 1);
    await nav(page, "Brief").click();
    await expect(page.locator("pre")).toContainText("445 of 527");
    await expect(button(page, "Download brief")).toBeEnabled();
    await button(page, "Simulate dispatch").click();
    await expect(page.locator("pre")).toContainText("IST");
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });
}

test("keyboard map, route focus, travel comparison, export and recovery", async ({ page }) => {
  await page.goto("/");
  const heading = page.locator("#page-title");
  await expect(heading).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Start guided exercise" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(heading).toHaveText("Who loses access to care?");
  await expect(heading).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(heading).toHaveText("Can the metro help?");
  await nav(page, "Overview").click();
  // Both routes have an Expand map button. Wait for the Overview route to
  // finish the keyboard handoff so we cannot operate the outgoing tour map.
  await expect(heading).toHaveText("Plan for flood disruptions");
  await expect(heading).toBeFocused();
  const expand = button(page, "Expand map");
  for (let key = 0; key < 24 && !await expand.evaluate(el => el === document.activeElement); key++) {
    await page.keyboard.press("Tab");
  }
  await expect(expand).toBeFocused();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Map layer").selectOption("population");
  await page.keyboard.press("Escape");
  await expect(expand).toBeFocused();
  await expect(page.getByLabel("Map layer")).toHaveValue("population");
  await nav(page, "Travel").click();
  await expect(page.getByLabel("Scrollable route comparison")).toContainText("20.3 min");
  await expect(page.getByLabel("Scrollable route comparison")).toContainText("31.9 min");
  await button(page, /Metro.*walking/).click();
  await expect(page.locator(".trip-total")).toContainText("32 min");
  await page.getByRole("link", { name: "Compare scheduled bus and metro" }).click();
  await expect(heading).toBeFocused();
  await page.getByLabel(/Simulate bus boarding/).check();
  await expect(page.getByText(/Bus boarding is suspended/)).toBeVisible();
  await nav(page, "Relief").click();
  await page.getByLabel("Available teams").selectOption("1");
  await expect(button(page, "Recommended plan")).toContainText("Bellandur");
  await expect(page.getByLabel("Scrollable relief outcomes")).toContainText("+7,600");
  await nav(page, "Brief").click();
  await expect(page.locator("pre")).toContainText("Geographic reach only");
  await button(page, "Exercise alert").click();
  await expect(page.locator("pre")).toContainText("PLANNING EXERCISE ALERT");
  await button(page, "Dispatch brief").click();
  await button(page, "Mark reviewed").click();
  await button(page, "Simulate dispatch").click();
  const pending = page.waitForEvent("download");
  await button(page, "Download brief").click();
  const downloaded = await readFile(await (await pending).path(), "utf8");
  expect(downloaded).toContain("Dispatch simulated");
  expect(downloaded).toContain("Bellandur");
  await nav(page, "Overview").click();
  await page.getByRole("link", { name: "Test what-if changes" }).click();
  await expect(page.locator("#impact-result-heading")).toContainText("Reopen Marathahalli Underpass");
  await button(page, "Apply change and open Overview").click();
  await expect(page.locator(".stats")).toContainText("42,200");
  await nav(page, "Brief").click();
  await expect(button(page, "Download brief")).toBeDisabled();
  await nav(page, "Team").click();
  await expect(heading).toHaveText("Coordinate a shared response");
  await expect(heading).toBeFocused();
});

test("initial page defers optional modules and the video until requested", async ({ page, request }) => {
  const requests = [];
  page.on("request", r => requests.push(r.url()));
  await page.goto("/");
  await expect(page.locator(".stats")).toContainText("35,900");
  expect(requests.some(url => /Walkthrough-|CityExplorer-|Coordination-|Timetable-|StreetPilot-|\.mp4/.test(url))).toBe(false);
  const video = await request.get("/walkthrough.mp4");
  expect(video.ok()).toBeTruthy();
  expect(video.headers()["content-type"]).toContain("video/mp4");
  const bytes = await video.body();
  expect(bytes.subarray(4, 8).toString()).toBe("ftyp");
  expect(bytes.length).toBeLessThan(5 * 1024 * 1024);
});
