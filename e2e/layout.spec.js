import { test, expect } from "@playwright/test";

const routes = {
  overview: "Overview", monitor: "Monitor", coordinate: "Team", explore: "Explore", travel: "Travel",
  relief: "Relief", brief: "Brief", demo: "Guided exercise", "overview/impact": "What-if",
  "travel/streets": "Street routes", "travel/timetables": "Timetables"
};

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`pages and Travel actions fit a ${width}px viewport`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.setViewportSize({width, height: 840});
    for (const [route, title] of Object.entries(routes)) {
      await page.goto("/#/" + route);
      await expect(page).toHaveTitle(title + " · Monsoon Access Lab");
      await expect(page.locator("h1")).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), {message: route}).toBeLessThanOrEqual(width);
      if (route === "travel") {
        const links = page.getByRole("navigation", {name: "Travel tools"}).getByRole("link");
        const first = await links.nth(0).boundingBox(), second = await links.nth(1).boundingBox();
        if (width <= 600) {
          expect(second.x).toBe(first.x);
          expect(second.width).toBe(first.width);
          expect(second.y - first.y - first.height).toBeGreaterThanOrEqual(8);
        } else {
          expect(second.y).toBe(first.y);
          expect(second.height).toBe(first.height);
          expect(second.x - first.x - first.width).toBeGreaterThanOrEqual(8);
        }
      }
    }
    expect(errors).toEqual([]);
  });
}
