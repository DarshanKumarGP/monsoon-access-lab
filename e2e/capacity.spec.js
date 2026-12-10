import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { readFile } from "node:fs/promises";

for (const offline of [false, true]) {
  test("capacity allocation, review and portable scenario " + (offline ? "offline on mobile" : "web"), async ({ page }) => {
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    if (offline) {
      await page.route(/^https?:/, route => route.abort());
      await page.setViewportSize({ width: 320, height: 740 });
    }
    const base = offline ? pathToFileURL(path.resolve("releases/monsoon-access-lab.html")).href : "/";
    await page.goto(base + "#/relief");
    const button = name => page.getByRole("button", { name });
    const summary = page.locator(".shift-summary");
    const relief = () => page.getByRole("link", { name: "Relief", exact: true }).click();
    const brief = () => page.getByRole("link", { name: "Prepare brief for this plan" }).click();
    await button("Response capacity").click();
    await expect(summary).toContainText("420 of 527 served");
    await page.getByLabel("Available teams").selectOption("1");
    await expect(summary).toContainText("370 of 527 served");
    await page.getByLabel("Available teams").selectOption("2");
    await expect(summary).toContainText("420 of 527 served");
    await expect(page.locator(".capacity-note")).toContainText("25 more requests");
    await expect(page.getByLabel("Shift allocation")).toContainText("150 of 150 outreach kits used");
    await page.getByLabel("Inspect scenario on map").selectOption("1");
    await expect(summary).toContainText("49 outside target");
    await expect(summary).toContainText("58 lack capacity");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByLabel("Shared outreach kits").selectOption("175");
    await expect(summary).toContainText("445 of 527 served");
    await button("Alternative plan").click();
    await brief();
    await expect(page.locator("pre")).toContainText("Requests served: 445 of 527");
    await expect(button("Simulate dispatch")).toBeDisabled();
    await button("Mark reviewed").click();
    await button("Simulate dispatch").click();
    await expect(page.locator("pre")).toContainText("Dispatch simulated");
    const download = page.waitForEvent("download");
    await button("Save scenario file").click();
    const buffer = await readFile(await (await download).path());
    await relief();
    await page.getByLabel("Shared outreach kits").selectOption("0");
    await expect(page.locator(".capacity-note")).toContainText("No kits available");
    await expect(summary).toContainText("270 of 527 served");
    await brief();
    await expect(button("Download brief")).toBeDisabled();
    await button("Mark reviewed").click();
    await expect(button("Simulate dispatch")).toBeDisabled();
    await page.getByLabel("Load scenario file").setInputFiles({ name: "capacity.json", mimeType: "application/json", buffer });
    await expect(page.locator("pre")).toContainText("Requests served: 445 of 527");
    await expect(button("Download brief")).toBeDisabled();
    await relief();
    await expect(button("Alternative plan")).toHaveAttribute("aria-pressed", "true");
    await page.getByLabel("Available teams").selectOption("0");
    await page.getByLabel("Mahadevapura slots").selectOption("0");
    await page.getByLabel("Whitefield slots").selectOption("0");
    await expect(summary).toContainText("0 of 527 served");
    await page.getByLabel("Requests per 1,000").selectOption("0");
    await expect(summary).toContainText("0 of 0 served");
    await button("Geographic reach").click();
    await expect(page.getByLabel("Available teams")).toHaveValue("1");
    expect(errors).toEqual([]);
  });
}
