import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { readFile } from "node:fs/promises";

test("reports preview impact, update the shared exercise, reset brief review and persist locally", async ({ page }) => {
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto("/#/brief");
  await page.getByRole("button", { name: "Mark reviewed", exact: true }).click();
  await page.getByRole("link", { name: "Monitor", exact: true }).click();
  await page.getByRole("button", { name: "Try demo reports" }).click();
  const card = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Marathahalli Underpass" }) });
  await expect(card.getByLabel("What did you check?")).toBeVisible({ timeout: 5000 });
  await expect(card.getByRole("button", { name: "Apply to exercise" })).toHaveCount(0);
  await card.getByLabel("What did you check?").fill("Reviewed the demo reopening against the exercise.");
  await card.getByRole("button", { name: "Mark locally reviewed" }).click();
  await expect(card).toContainText("+6,300 residents within reach of care");
  await card.getByRole("button", { name: "Apply to exercise" }).click();
  await expect(card.getByRole("button", { name: "Apply to exercise" })).toBeDisabled();
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page.getByLabel("Marathahalli Underpass", { exact: true })).not.toBeChecked();
  await page.getByRole("link", { name: "Brief", exact: true }).click();
  await expect(page.getByRole("button", { name: /Download/ }).first()).toBeDisabled();
  await page.getByRole("link", { name: "Monitor", exact: true }).click();
  await page.reload();
  await expect(card).toContainText("Locally reviewed");
  await expect(card.getByRole("button", { name: "Apply to exercise" })).toBeEnabled();
  expect(errors).toEqual([]);
});

function forecastFixture(dry) {
  const start = Math.floor(Date.now() / 3600000) * 3600;
  return {
    latitude: 12.97, longitude: 77.72, utc_offset_seconds: 19800,
    current: { time: start, temperature_2m: dry ? 25 : 22, relative_humidity_2m: 60, wind_speed_10m: 8.1 },
    current_units: { time: "unixtime", temperature_2m: "°C", relative_humidity_2m: "%", wind_speed_10m: "km/h" },
    hourly_units: { time: "unixtime", temperature_2m: "°C", precipitation: "mm", precipitation_probability: "%" },
    hourly: { time: Array.from({ length: 72 }, (_,i) => start + i * 3600),
      temperature_2m: Array.from({length:72}, (_,i) => (dry ? 24 : 20) + i % 6),
      precipitation: Array(72).fill(dry ? 0 : 2), precipitation_probability: Array(72).fill(dry ? 0 : 60) }
  };
}

test("dry and wet refreshes update current conditions, chart and hourly table together", async ({ page }) => {
  let calls = 0;
  await page.route("https://api.open-meteo.com/**", route => {
    calls++;
    if (calls > 2) return route.abort();
    return route.fulfill({ json: forecastFixture(calls === 1) });
  });
  await page.goto("/#/monitor");
  const panel = page.getByRole("region", {name:"Weather outlook"});
  expect(calls).toBe(0);
  await panel.getByRole("button", {name:"Load current forecast"}).click();
  await expect(panel).toContainText("No precipitation forecast");
  await expect(panel.getByLabel("Hourly chart")).toHaveValue("temperature");
  await expect(panel.locator("svg[role=img] circle")).toHaveCount(24);
  await panel.getByLabel("Hourly chart").selectOption("rain");
  await expect(panel.getByText("Precipitation is 0 mm in each of the 24 forecast hours.")).toBeVisible();
  const plot = panel.locator("svg[role=img]");
  await expect(plot.locator("circle[cy='97'][r='2.5']")).toHaveCount(24);
  await panel.getByLabel("Hourly chart").selectOption("probability");
  await expect(plot.locator("polyline")).toHaveCSS("stroke-width", "2px");
  await expect(plot.locator("polyline")).toHaveCSS("stroke", "rgb(129, 230, 186)");
  await expect(plot.locator("circle").first()).toBeVisible();
  await expect(plot.locator("circle[cy='97']")).toHaveCount(24);
  await expect(panel.getByText("Rain chance is 0% in each of the 24 forecast hours.")).toBeVisible();
  await panel.getByLabel("Hourly chart").selectOption("rain");
  await panel.getByText("View hourly values").click();
  const rows = panel.locator("tbody tr");
  await expect(rows).toHaveCount(24);
  await expect(rows.first()).toContainText("25 °C");
  await panel.getByRole("button", {name:"Refresh forecast"}).click();
  await expect(panel).toContainText("48.0 mm");
  await expect(rows.first()).toContainText("21 °C");
  await expect(rows.first()).toContainText("2 mm");
  await expect(rows.first()).toContainText("60%");
  await expect(panel.locator("rect[height='94']")).toHaveCount(24);
  await panel.getByLabel("Hourly chart").selectOption("probability");
  await expect(panel.locator("svg[role=img]")).toHaveAccessibleName(/Rain chance/);
  await page.reload();
  await expect(panel).toContainText("Saved forecast");
  expect(calls).toBe(2);
  await panel.getByRole("button", {name:"Refresh forecast"}).click();
  await expect(panel).toContainText("Saved · update failed");
  await expect(panel).toContainText("48.0 mm");
  await page.evaluate(() => localStorage.removeItem("mal.weather.v2"));
  await page.reload();
  await panel.getByRole("button", {name:"Load current forecast"}).click();
  await expect(panel).toContainText("Could not load a current forecast");
  await expect(panel.locator("svg[role=img]")).toHaveCount(0);
});

test("mixed forecasts preserve dry hours, light rain and peak probability across chart and table", async ({ page }) => {
  const raw = forecastFixture(true);
  raw.hourly.precipitation[2] = 0.04;
  raw.hourly.precipitation_probability[2] = 1;
  raw.hourly.precipitation_probability[3] = 100;
  await page.clock.install({time: new Date((raw.current.time + 60) * 1000)});
  await page.route("https://api.open-meteo.com/**", route => route.fulfill({json: raw}));
  await page.goto("/#/monitor");
  const panel = page.getByRole("region", {name: "Weather outlook"});
  await panel.getByRole("button", {name: "Load current forecast"}).click();
  await expect(panel).toContainText("0.04 mm of precipitation forecast");
  const plot = panel.getByRole("img", {name: /by hour/});
  await expect(plot.locator("circle[cy='97']")).toHaveCount(23);
  await expect(plot.locator("rect")).toBeVisible();
  expect(Number(await plot.locator("rect").getAttribute("height"))).toBeGreaterThan(30);
  await panel.getByText("View hourly values").click();
  await expect(panel.locator("tbody tr").nth(1)).toContainText("0.04 mm");
  await panel.getByLabel("Hourly chart").selectOption("probability");
  await expect(plot.locator("circle[cy='3']")).toHaveCount(1);
  await expect(plot.locator("circle[cy='97']")).toHaveCount(22);
  await expect(plot.locator("circle").nth(1).locator("title")).toHaveText(/1 %$/);
  await expect(panel.locator("tbody tr").nth(2)).toContainText("100%");
});

test("an opted-in rain-only cache upgrades and refreshes automatically while Monitor is visible", async ({page}) => {
  let calls = 0;
  const raw = forecastFixture(true);
  await page.clock.install({time: new Date((raw.current.time + 60) * 1000)});
  await page.addInitScript(() => localStorage.setItem("mal.weather.v1", JSON.stringify({version:1})));
  await page.route("https://api.open-meteo.com/**", route => {
    calls++;
    return route.fulfill({json: calls === 1 ? raw : forecastFixture(false)});
  });
  await page.goto("/#/monitor");
  const panel = page.getByRole("region", {name:"Weather outlook"});
  await expect(panel).toContainText("No precipitation forecast");
  await page.clock.fastForward(16 * 60000);
  await expect(panel).toContainText("48.0 mm");
  await expect(panel.getByLabel("Hourly chart")).toHaveValue("rain");
  expect(calls).toBe(2);
});

test("the explorer loads its bundled map and supports perspective, focus and standard fallback", async ({ page }) => {
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
  await page.goto("/#/explore");
  await expect(page.getByRole("heading", { name: "See the bigger picture" })).toBeVisible();
  await expect(page.locator(".city-canvas canvas")).toBeVisible();
  await expect(page.locator(".city-canvas")).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  await page.getByLabel("Focus on neighborhood").selectOption("mara");
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await expect(page.locator(".city-inspection")).toContainText("Marathahalli");
  await expect.poll(async () => {
    const marker = await page.getByRole("button", { name: "Marathahalli", exact: true }).boundingBox();
    const map = await page.locator(".city-canvas").boundingBox();
    return Math.abs(marker.x + marker.width / 2 - map.x - map.width / 2);
  }).toBeLessThan(80);
  await page.getByRole("button", { name: "Fit whole pilot area" }).click();
  await expect(page.getByRole("button", { name: "2D", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Use standard map" }).click();
  await expect(page.getByRole("button", { name: "Expand map" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("new and existing task pages fit a 320px screen with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 }); await page.emulateMedia({ reducedMotion: "reduce" });
  for (const route of ["monitor", "overview", "travel", "relief", "brief", "explore"]) {
    await page.goto("/#/" + route);
    await expect(page.locator("#page-title")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), route + " overflows").toBe(true);
  }
  await page.goto("/#/monitor"); await page.getByRole("button", { name: "Add report", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("untrusted imported notes render as text and never arrive reviewed", async ({ page }) => {
  await page.goto("/#/monitor");
  const note = '<img src=x onerror="window.reportScriptExecuted=true">';
  await page.getByLabel("Import reports", { exact: true }).setInputFiles({ name: "report.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({
    kind: "monsoon-access-lab-reports", network: "east-bengaluru-exercise", version: 1,
    reports: [{ id: "untrusted", assetId: "mara-kund", condition: "restored", source: "Public notice", note,
      observedAt: new Date().toISOString(), status: "reviewed" }]
  })) });
  const card = page.getByRole("article"); await expect(card).toContainText(note);
  await expect(card.getByRole("button", { name: "Apply to exercise" })).toHaveCount(0);
  expect(await page.evaluate(() => window.reportScriptExecuted)).toBeUndefined();
});

test("the standalone release runs reports and map workers with external requests blocked", async ({ page }) => {
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(pathToFileURL(path.resolve("releases/monsoon-access-lab.html")).href + "#/monitor");
  await expect(page.getByRole("heading", { name: "From reports to response" })).toBeVisible();
  await page.getByRole("button", { name: "Try demo reports" }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.getByRole("link", { name: "Explore", exact: true }).click();
  await expect(page.locator(".city-canvas")).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  await page.getByRole("link", { name: "Travel", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Compare ways to travel" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("a new report can be entered, reviewed and exported without transferring review authority", async ({ page }) => {
  await page.goto("/#/monitor");
  await page.getByRole("button", { name: "Add report", exact: true }).click();
  await page.getByLabel("Road or care site").selectOption("outer-north");
  await page.getByLabel("Observation", { exact: true }).fill("Exercise report: inspect the road before adding this closure.");
  await page.getByRole("button", { name: "Save for review" }).click();
  const card = page.getByRole("article");
  await expect(card).toContainText("Outer Ring Road North");
  await card.getByLabel("What did you check?").fill("Checked the exercise evidence.");
  await card.getByRole("button", { name: "Mark locally reviewed" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export reports" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("monsoon-report-register.json");
  const exported = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(exported.reports).toHaveLength(1);
  expect(exported.reports[0].assetId).toBe("outer-north");
  expect(exported.reports[0].status).toBeUndefined();
  expect(exported.reports[0].reviewNote).toBeUndefined();
  await card.getByRole("button", { name: "Dismiss report" }).click();
  await expect(page.getByRole("article")).toHaveCount(0);
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.getByRole("article")).toContainText("Dismissed");
});

test("expired reports cannot be reviewed and storage failure is visible without losing session data", async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException("Storage unavailable", "QuotaExceededError"); }; });
  await page.goto("/#/monitor");
  await page.getByLabel("Import reports", { exact: true }).setInputFiles({ name: "old-report.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({
    kind: "monsoon-access-lab-reports", network: "east-bengaluru-exercise", version: 1,
    reports: [{ id: "expired", assetId: "mara-kund", condition: "restored", source: "Exercise observation",
      note: "Old exercise observation", observedAt: new Date(Date.now() - 7 * 3600000).toISOString() }]
  })) });
  await expect(page.getByRole("article")).toContainText("Needs new observation");
  await expect(page.getByRole("button", { name: "Mark locally reviewed" })).toHaveCount(0);
  await expect(page.getByText(/could not be saved on this device/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Export reports" })).toBeEnabled();
});

test("online map failure is recoverable and missing WebGL selects the standard map", async ({ page }) => {
  await page.route("https://tiles.openfreemap.org/**", route => route.abort());
  await page.goto("/#/explore");
  await expect(page.locator(".city-canvas")).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  await page.getByRole("button", { name: "Load detailed map · online" }).click();
  await expect(page.getByRole("status")).toContainText("could not load");
  await page.getByRole("button", { name: "Use bundled map" }).click();
  await expect(page.getByRole("status")).toContainText("available offline");
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...options) { return /webgl/.test(type) ? null : original.call(this, type, ...options); };
  });
  await page.reload();
  await expect(page.getByText(/Standard map selected/)).toBeVisible();
  await page.getByRole("button", { name: "Expand map" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Expand map" })).toBeFocused();
});
