import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import path from "node:path";

for (const offline of [false,true]) {
  test("mapped street and transit approaches across two areas " + (offline ? "offline" : "online build"), async ({page})=>{
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    if (offline) {
      await page.route(/^https?:/,r=>r.abort());
      await page.setViewportSize({width:390,height:844});
    }
    const base=offline ? pathToFileURL(path.resolve("releases/monsoon-access-lab.html")).href : "/";
    await page.goto(base+"#/travel/streets");
    const panel=page.getByRole("region",{name:"Test a street closure"});
    await expect(panel.locator("dl")).toContainText("9.8 min");
    await panel.getByLabel("Street travel mode").selectOption("cycle");
    await expect(panel.locator("dl")).toContainText("16.6 min");
    await panel.getByLabel("Street coverage").selectOption("hoodi");
    const map=page.getByRole("region",{name:"Hoodi street map"});
    await expect(map.getByRole("heading",{name:"Hoodi street map"})).toBeVisible();
    for(const [mode,name] of [["bus","Bhoruka Steel"],["metro","Garudacharpalya Metro"]]){
      await panel.getByLabel("Street travel mode").selectOption(mode);
      await expect(panel.locator("dl")).toContainText(name);
    }
    await panel.getByLabel("Simulated closure").selectOption("82904910");
    await expect(panel.locator("dl")).toContainText("No route inside");
    await map.getByRole("button",{name:"Expand map"}).click();
    await expect(page.getByRole("dialog")).toContainText("Hoodi street map");
    await page.keyboard.press("Escape");
    await panel.getByLabel("Record a session-only facility observation").selectOption("Reported unavailable");
    await page.reload();
    await panel.getByLabel("Street coverage").selectOption("hoodi");
    await expect(panel).toContainText("Exercise status: Reported unavailable");
    await expect(panel).toContainText("IST");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}
