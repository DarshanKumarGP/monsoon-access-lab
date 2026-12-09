import { test, expect } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { once } from "node:events";
import { spawn, execFileSync } from "node:child_process";
import { CoordinationStore } from "../server/store.mjs";
import { createCoordinationServer } from "../server/http.mjs";

let store, server, directory, accounts;
const origin = "http://127.0.0.1:4176";
test.beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "mal-browser-team-"));
  store = new CoordinationStore(path.join(directory, "team.sqlite")); accounts = {};
  for (const role of ["reporter", "reviewer", "coordinator", "admin"]) accounts[role] = await store.addUser(role, role);
  server = createCoordinationServer({ store, origin }); server.listen(4176, "127.0.0.1"); await once(server, "listening");
});
test.afterEach(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); store.close(); await rm(directory, { recursive: true, force: true }); });
async function signIn(page, role) {
  await page.goto(origin + "/#/coordinate");
  await page.getByLabel("Username", { exact: true }).fill(role);
  await page.getByLabel("Password", { exact: true }).fill(accounts[role].password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Team reports", exact: true })).toBeVisible();
}
const reportCard = page => page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Marathahalli Underpass", exact: true }) });

test("three authenticated people submit, independently review and apply a report; loading resets the brief", async ({ browser }) => {
  const reporter = await browser.newContext(), reviewer = await browser.newContext(), coordinator = await browser.newContext();
  const p = await reporter.newPage(), r = await reviewer.newPage(), c = await coordinator.newPage();
  const errors = []; for (const page of [p, r, c]) page.on("pageerror", e => errors.push(e.message));
  try {
    await signIn(p, "reporter"); await signIn(r, "reviewer"); await signIn(c, "coordinator");
    await p.getByRole("button", { name: "Submit observation", exact: true }).click();
    await p.getByLabel("Reported condition").selectOption("restored");
    await p.getByLabel("Observation", { exact: true }).fill("Exercise report <img src=x onerror=alert(1)> reopening inspected.");
    await p.getByRole("button", { name: "Submit to team" }).click();
    await expect(reportCard(p)).toContainText("Submitted by reporter");
    await expect(reportCard(p).getByRole("button", { name: "Review report", exact: true })).toHaveCount(0);
    await r.getByRole("button", { name: "Refresh team" }).click();
    await reportCard(r).getByLabel("Decision note").fill("Compared the exercise observation with its source.");
    await reportCard(r).getByRole("button", { name: "Review report", exact: true }).click();
    await expect(reportCard(r)).toContainText("+6,300 residents");
    await expect(reportCard(r).getByRole("button", { name: "Apply to team scenario" })).toHaveCount(0);
    await c.getByRole("button", { name: "Refresh team" }).click();
    await reportCard(c).getByRole("button", { name: "Apply to team scenario" }).click();
    await expect(c.locator(".team-scenario")).toContainText("REVISION 2");
    await expect(c.locator(".team-scenario")).toContainText("42,200");
    await c.screenshot({ path: test.info().outputPath("team-desktop.png"), fullPage: true });
    await c.getByRole("link", { name: "Brief", exact: true }).click();
    await c.getByRole("button", { name: "Mark reviewed", exact: true }).click();
    await c.getByRole("link", { name: "Team", exact: true }).click();
    await c.getByRole("button", { name: "Load team scenario" }).click();
    await c.getByRole("link", { name: "Overview", exact: true }).click();
    await expect(c.getByLabel("Marathahalli Underpass", { exact: true })).not.toBeChecked();
    await c.getByRole("link", { name: "Brief", exact: true }).click();
    await expect(c.getByRole("button", { name: /Download/ }).first()).toBeDisabled();
    await c.getByRole("link", { name: "Team", exact: true }).click();
    await c.getByRole("button", { name: "History", exact: true }).click();
    await expect(c.locator(".team-history")).toContainText("Applied a report to the team scenario");
    await expect(c.locator(".team-history")).toContainText("coordinator");
    await p.reload(); await p.getByRole("button", { name: "All", exact: true }).click();
    await expect(reportCard(p)).toContainText("Applied by coordinator");
    expect(await p.locator(".team-report img").count()).toBe(0);
    expect(errors).toEqual([]);
  } finally { await reporter.close(); await reviewer.close(); await coordinator.close(); }
});

test("conflicts require refresh; failed requests preserve the draft; team pages fit mobile", async ({ page }) => {
  const raw = store.submit("reporter", { assetId: "mara-kund", condition: "restored", source: "Exercise observation", note: "Reopening test", observedAt: new Date().toISOString() });
  store.decide("reviewer", raw.id, { revision: 1, action: "review", note: "Reviewed" });
  await signIn(page, "coordinator");
  store.publish("admin", { revision: 1, settings: { ...store.scenario().settings, shift: 5 }, note: "A simultaneous team change" });
  await reportCard(page).getByRole("button", { name: "Apply to team scenario" }).click();
  await expect(page.getByRole("status")).toContainText("A teammate changed");
  expect(store.report(raw.id).appliedAt).toBeNull();
  await page.getByRole("button", { name: "Refresh team" }).click();
  await expect(page.locator(".team-scenario")).toContainText("REVISION 2");
  await page.getByRole("button", { name: "Submit observation" }).click();
  await page.getByLabel("Observation", { exact: true }).fill("Keep this draft when the connection fails");
  await page.route("**/api/coordination/reports", async route => { await route.fetch(); await route.abort(); });
  await page.getByRole("button", { name: "Submit to team" }).click();
  await expect(page.getByRole("status")).toContainText("Refresh before trying again");
  await expect(page.getByLabel("Observation", { exact: true })).toHaveValue("Keep this draft when the connection fails");
  await page.setViewportSize({ width: 320, height: 740 }); await page.emulateMedia({ reducedMotion: "reduce" });
  for (const view of ["Reports", "History", "Account"]) {
    await page.getByRole("button", { name: view, exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (view === "Reports") await page.screenshot({ path: test.info().outputPath("team-mobile.png"), fullPage: true });
  }
  await page.getByRole("button", { name: "Reports", exact: true }).click();
  await page.unroute("**/api/coordination/reports");
  await page.getByRole("button", { name: "Submit to team" }).click();
  await expect(page.getByRole("status")).toContainText("Observation submitted");
  expect(store.snapshot("coordinator").reports.filter(r => r.note === "Keep this draft when the connection fails")).toHaveLength(1);
  expect(store.audit("coordinator").filter(e => e.action === "report.submitted")).toHaveLength(2);
});

test("admin provisions and disables accounts; password changes revoke sessions; local publication is explicit", async ({ page }) => {
  await signIn(page, "admin");
  await page.getByRole("button", { name: "Account", exact: true }).click();
  await page.getByLabel("New username").fill("newreporter");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.locator(".team-credential")).toContainText("newreporter");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(page.locator(".team-credential")).toHaveCount(0);
  await page.getByRole("button", { name: "Disable newreporter" }).click();
  await expect(page.locator(".team-accounts li").filter({ hasText: "newreporter" })).toContainText("Disabled");
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await page.getByLabel("Marathahalli Underpass", { exact: true }).uncheck();
  await page.getByRole("link", { name: "Team", exact: true }).click();
  await page.getByText("Publish your local scenario to the team", { exact: true }).click();
  await page.getByLabel("Reason for replacing the team scenario").fill("A reviewed tabletop recovery alternative");
  await page.getByRole("button", { name: "Publish local scenario", exact: true }).click();
  await expect(page.locator(".team-scenario")).toContainText("REVISION 2");
  await page.getByRole("button", { name: "Account", exact: true }).click();
  await page.getByLabel("Current password", { exact: true }).fill(accounts.admin.password);
  await page.getByLabel("New password (16–128 characters)").fill("replacement-password-for-test");
  await page.getByRole("button", { name: "Change password", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sign in to your team" })).toBeVisible();
  accounts.admin.password = "replacement-password-for-test";
  await signIn(page, "admin");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sign in to your team" })).toBeVisible();
});

test("public and offline Team pages honestly explain the optional server and preserve standalone mode", async ({ page }) => {
  await page.goto("/#/coordinate");
  await expect(page.getByRole("heading", { name: "A free server you control" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sign in to your team" })).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const { pathToFileURL } = await import("node:url");
  await page.route(/^https?:/, route => route.abort());
  await page.goto(pathToFileURL(path.resolve("releases/monsoon-access-lab.html")).href + "#/coordinate");
  await expect(page.getByRole("heading", { name: "A free server you control" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("offline file works independently");
  const demo = page.getByRole("region", { name: "Rehearse a team handoff" });
  await demo.getByRole("button", { name: "Submit example report" }).click();
  await expect(demo).toContainText("35,900");
  await demo.getByRole("button", { name: "Review example report" }).click();
  await expect(demo).toContainText("+6,300");
  await demo.getByRole("button", { name: "Apply example reopening" }).click();
  await expect(demo).toContainText("42,200");
  await demo.getByRole("button", { name: "Restart walkthrough" }).click();
  await expect(demo).toContainText("35,900");
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page.getByLabel("Marathahalli Underpass", { exact: true })).toBeChecked();
});

test("the released server archive starts in a clean directory with no npm install", async ({ page }) => {
  const extracted = await mkdtemp(path.join(tmpdir(), "mal-packaged-team-"));
  let child;
  try {
    execFileSync("tar", ["-xzf", path.resolve("releases/monsoon-team-server.tar.gz"), "-C", extracted], { windowsHide: true });
    const env = { ...process.env, MAL_DB: path.join(extracted, "team.sqlite"), MAL_PORT: "4177", MAL_HOST: "127.0.0.1", MAL_ORIGIN: "http://127.0.0.1:4177" };
    const output = execFileSync(process.execPath, ["server/manage.mjs", "init"], { cwd: extracted, env, windowsHide: true, encoding: "utf8" });
    const password = output.match(/Password \(save privately\): (\S+)/)[1];
    child = spawn(process.execPath, ["server/main.mjs"], { cwd: extracted, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    await expect.poll(async () => { try { return (await fetch("http://127.0.0.1:4177/api/coordination/session")).status; } catch { return 0; } }).toBe(200);
    await page.goto("http://127.0.0.1:4177/#/coordinate");
    await page.getByLabel("Username", { exact: true }).fill("admin");
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Team reports", exact: true })).toBeVisible();
  } finally {
    if (child && child.exitCode === null) { const exited = once(child, "exit"); child.kill(); await exited; }
    await rm(extracted, { recursive: true, force: true });
  }
});
