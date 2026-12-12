// Run after a production build. FFmpeg is needed only to refresh the published video.
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";

const scenes = [
  ["The disruption", "Three road closures put 6,300 more residents beyond a 15-minute trip to care."],
  ["Compare routes", "The road trip from Marathahalli to ITPL now takes almost 32 minutes."],
  ["Transit alternative", "The metro takes 32 minutes including walking and waiting."],
  ["Plan one shift", "Two teams share 150 kits. Together with the clinics they can serve 420 requests."],
  ["Test extra supplies", "With 175 kits, the plan serves 445 requests. That leaves 82 unmet."],
  ["Compare repairs", "Which single road reopening would restore access for the most people?"],
  ["Test a reopening", "Reopening Marathahalli Underpass brings 6,300 residents back within reach."],
  ["Review the decision", "In your own exercise, check the plan and review the brief before exporting it."]
];
const directory = path.resolve(".qa/recording");
await mkdir(directory, { recursive: true });
await mkdir("public", { recursive: true });
const server = await preview({ preview: { host: "127.0.0.1", port: 4189, strictPort: true, open: false } });
let browser;
try {
  browser = await chromium.launch({ channel: process.platform === "win32" ? "chrome" : undefined });
  const page = await browser.newPage({ viewport: { width: 1728, height: 972 }, reducedMotion: "reduce" });
  await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  await page.goto("http://127.0.0.1:4189/#/demo");
  await expect(page.locator(".tour-card")).toContainText("6,300");
  const button = name => page.getByRole("button", { name });
  for (const [index, [label, caption]] of scenes.entries()) {
    if ([1, 3, 5].includes(index)) await button(/Next/).click();
    if (index === 2) await button("Show metro route").click();
    if (index === 4) {
      await page.getByLabel("Shared outreach kits").selectOption("175");
      await expect(page.locator(".tour-card")).toContainText("445 / 527");
    }
    if (index === 6) {
      await button("Reopen Marathahalli Underpass").click();
      await expect(page.locator(".tour-card")).toContainText("42,200");
    }
    if (index === 7) {
      await page.getByRole("link", { name: "Relief", exact: true }).click();
      await button("Response capacity").click();
      await page.getByLabel("Shared outreach kits").selectOption("175");
      await page.getByRole("link", { name: "Prepare brief for this plan" }).click();
      await expect(page.locator("pre")).toContainText("445 of 527");
    }
    await page.evaluate(async ({ label, caption, index }) => {
      window.scrollTo(0, 0);
      await document.fonts.ready;
      document.getElementById("record-caption")?.remove();
      const banner = document.createElement("div");
      banner.id = "record-caption";
      banner.style.cssText = "position:fixed;z-index:5000;bottom:0;left:0;right:0;height:96px;display:flex;align-items:center;gap:35px;padding:0 54px;background:#e4f9f0;color:#102922;font-size:26px;font-weight:550;letter-spacing:-.02em;pointer-events:none";
      const title = document.createElement("strong");
      title.style.cssText = "color:#21634e;letter-spacing:.04em;font-size:19px;text-transform:uppercase";
      title.textContent = "0" + (index+1) + " / " + label;
      banner.append(title, document.createTextNode(caption));
      document.body.append(banner);
    }, { label, caption, index });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(directory, index + ".png") });
  }
} finally {
  await browser?.close();
  await server.close();
}

await writeFile(path.join(directory, "frames.txt"), scenes.map((_, i) => "file '" + i + ".png'\nduration 6\n").join("") + "file '7.png'\n");
execFileSync(process.env.FFMPEG || "ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0",
  "-i", path.join(directory, "frames.txt"), "-an", "-filter_complex",
  "[0:v]fps=24[base];color=c=0x207656:s=1728x6:r=24[bar];[base][bar]overlay=x=-W+W*t/48:y=H-h:shortest=1,format=yuv420p",
  "-c:v", "libx264", "-preset", "fast", "-threads", "4", "-crf", "18", "-movflags", "+faststart", "-t", "48", "public/walkthrough.mp4"],
  { windowsHide: true, stdio: "inherit" });
