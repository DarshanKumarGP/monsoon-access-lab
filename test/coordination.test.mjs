import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { once } from "node:events";
import { request } from "node:http";
import { CoordinationStore, restoreBackup } from "../server/store.mjs";
import { createCoordinationServer } from "../server/http.mjs";
import { initialScenario } from "../src/exercise.mjs";
import { reportLifetime } from "../src/reports.mjs";

async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), "mal-team-"));
  let now = Date.now();
  const filename = path.join(directory, "team.sqlite");
  const store = new CoordinationStore(filename, { now: () => now });
  t.after(async () => { if (store.db.isOpen) store.close(); await rm(directory, { recursive: true, force: true }); });
  const accounts = {};
  for (const role of ["reporter", "reviewer", "coordinator", "admin"]) accounts[role] = await store.addUser(role, role);
  const input = () => ({ assetId: "mara-kund", condition: "restored", source: "Exercise observation", note: "Test reopening observation", observedAt: new Date(now).toISOString() });
  return { store, accounts, input, directory, filename, advance: n => { now += n; } };
}
const fails = (fn, status) => assert.throws(fn, error => error.status === status);
// Node fetch normalizes Host; use the HTTP transport to test Host-header defenses.
function rawFetch(url, options = {}) {
  return new Promise((resolve, reject) => {
    const req = request(url, options, res => {
      const chunks = []; res.on("data", chunk => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode, headers: new Headers(Object.entries(res.headers).map(([k, v]) => [k, Array.isArray(v) ? v.join(", ") : v])), json: async () => JSON.parse(Buffer.concat(chunks).toString()) }));
    });
    req.on("error", reject); req.end(options.body);
  });
}

test("server enforces independent review, role permissions, atomic application and attributed history", async t => {
  const { store, input } = await fixture(t);
  const report = store.submit("reporter", { ...input(), status: "reviewed", reviewer: "admin", author: "admin" });
  assert.equal(report.status, "pending"); assert.equal(report.author, "reporter");
  fails(() => store.decide("reporter", report.id, { revision: 1, action: "review", note: "check" }), 403);
  fails(() => store.apply("reviewer", report.id, { revision: 1, scenarioRevision: 1 }), 403);
  assert.throws(() => store.apply("coordinator", report.id, { revision: 1, scenarioRevision: 1 }), /Review a recent/);
  const own = store.submit("reviewer", input());
  fails(() => store.decide("reviewer", own.id, { revision: 1, action: "review", note: "check" }), 403);
  const reviewed = store.decide("reviewer", report.id, { revision: 1, action: "review", note: "Checked exercise source" });
  assert.equal(reviewed.reviewer, "reviewer"); assert.equal(reviewed.revision, 2);
  store.db.exec("CREATE TRIGGER test_audit_failure BEFORE INSERT ON audit WHEN NEW.action='report.applied' BEGIN SELECT RAISE(ABORT, 'test audit failure'); END;");
  assert.throws(() => store.apply("coordinator", report.id, { revision: 2, scenarioRevision: 1 }), /test audit failure/);
  assert.equal(store.report(report.id).appliedAt, null); assert.equal(store.report(report.id).revision, 2);
  assert.deepEqual(store.scenario(), { revision: 1, settings: initialScenario() });
  store.db.exec("DROP TRIGGER test_audit_failure");
  const applied = store.apply("coordinator", report.id, { revision: 2, scenarioRevision: 1 });
  assert.equal(applied.revision, 2); assert.ok(!applied.settings.closed.includes("mara-kund"));
  assert.equal(store.report(report.id).appliedBy, "coordinator");
  const events = store.audit("reporter");
  assert.equal(events[0].action, "report.applied"); assert.equal(events[0].actor, "coordinator");
  assert.deepEqual(events[0].detail.after, applied.settings);
  fails(() => store.apply("coordinator", report.id, { revision: 3, scenarioRevision: 2 }), 409);
  assert.equal(store.audit("admin").length, events.length);
  assert.throws(() => store.db.exec("DELETE FROM audit"), /cannot be deleted/);
  assert.throws(() => store.db.exec("UPDATE audit SET actor='other'"), /cannot be changed/);
  for (let i = 0; i < 105; i++) store.log("console", "test.event", String(i));
  const first = store.audit("admin"), older = store.audit("admin", first.at(-1).id);
  assert.equal(first.length, 100); assert.equal(older.length, events.length + 5);
  assert.ok(older.every(row => row.id < first.at(-1).id));
});

test("optimistic revisions reject competing review and scenario updates without partial writes", async t => {
  const { store, input } = await fixture(t);
  const report = store.submit("reporter", input());
  store.decide("reviewer", report.id, { revision: 1, action: "review", note: "Reviewed" });
  fails(() => store.decide("admin", report.id, { revision: 1, action: "dismiss", note: "Late edit" }), 409);
  const next = store.publish("admin", { revision: 1, settings: { ...initialScenario(), threshold: 20 }, note: "New target" });
  const history = store.audit("admin").length;
  fails(() => store.apply("coordinator", report.id, { revision: 2, scenarioRevision: 1 }), 409);
  assert.equal(store.report(report.id).appliedAt, null); assert.equal(store.audit("admin").length, history);
  assert.deepEqual(store.scenario(), next);
  fails(() => store.publish("admin", { revision: 1, settings: initialScenario(), note: "Stale" }), 409);
  fails(() => store.publish("reporter", { revision: 2, settings: initialScenario(), note: "No role" }), 403);
  fails(() => store.publish("admin", { settings: initialScenario(), note: "No revision" }), 400);
});

test("invalid and expired inputs cannot change shared state; dismissed and applied reports are terminal", async t => {
  const { store, input, advance } = await fixture(t);
  for (const changes of [{ assetId: "unknown" }, { observedAt: "bad" }, { note: "" }, { condition: "safe" }, { source: "invented" }, { note: "x".repeat(501) }]) assert.throws(() => store.submit("reporter", { ...input(), ...changes }));
  assert.equal(store.snapshot("reporter").reports.length, 0);
  const report = store.submit("reporter", input());
  const other = store.submit("reporter", input());
  store.decide("reviewer", report.id, { revision: 1, action: "review", note: "Recent" });
  advance(reportLifetime);
  assert.throws(() => store.apply("coordinator", report.id, { revision: 2, scenarioRevision: 1 }), /recent/);
  assert.throws(() => store.decide("reviewer", other.id, { revision: 1, action: "review", note: "Old" }), /recent/);
  store.decide("reviewer", other.id, { revision: 1, action: "dismiss", note: "Too old" });
  fails(() => store.decide("admin", other.id, { revision: 2, action: "review", note: "Reopen" }), 409);
  for (const settings of [{ ...initialScenario(), closed: ["unknown"] }, { ...initialScenario(), closed: ["mara-kund", "mara-kund"] }, { ...initialScenario(), threshold: NaN }, { ...initialScenario(), shift: 101 }]) assert.throws(() => store.publish("admin", { revision: 1, settings, note: "Invalid" }));
  assert.deepEqual(store.scenario().settings, initialScenario());
});

test("sessions expire, rotate and revoke on password change and account disable; stored credentials are hashed", async t => {
  const { store, accounts, advance } = await fixture(t);
  await assert.rejects(store.login("reporter", "wrong-password-long-enough"), e => e.status === 401);
  await assert.rejects(store.login("nonexistent", accounts.reporter.password), e => e.status === 401);
  const session = await store.login("reporter", accounts.reporter.password);
  assert.ok(store.session(session.token));
  assert.notEqual(store.user("reporter").password, accounts.reporter.password);
  assert.equal(store.db.prepare("SELECT token FROM sessions").get().token.includes(session.token), false);
  const second = await store.login("reporter", accounts.reporter.password);
  assert.equal(store.session(session.token), null);
  await store.changePassword("reporter", accounts.reporter.password, "new-private-password-example");
  assert.equal(store.session(second.token), null);
  await assert.rejects(store.login("reporter", accounts.reporter.password), e => e.status === 401);
  const changed = await store.login("reporter", "new-private-password-example");
  store.disableUser("admin", "reporter"); assert.equal(store.session(changed.token), null);
  fails(() => store.submit("reporter", {}), 401);
  fails(() => store.disableUser("admin", "admin"), 400);
  const admin = await store.login("admin", accounts.admin.password);
  advance(8 * 3600000); assert.equal(store.session(admin.token), null);
  assert.equal(JSON.stringify(store.audit("admin")).includes(accounts.admin.password), false);
});

test("SQLite persists decisions and restores a backup to a new file with all sessions revoked", async t => {
  const { store, input, directory, filename, accounts } = await fixture(t);
  const report = store.submit("reporter", input());
  const session = await store.login("admin", accounts.admin.password);
  const backup = path.join(directory, "backup.sqlite"), restoredFile = path.join(directory, "restored.sqlite");
  await store.backupTo(backup);
  await assert.rejects(store.backupTo(backup), /already exists/);
  await assert.rejects(restoreBackup(backup, filename), /never overwrites/);
  await restoreBackup(backup, restoredFile);
  const restored = new CoordinationStore(restoredFile);
  try { assert.equal(restored.report(report.id).note, input().note); assert.equal(restored.session(session.token), null); assert.equal(restored.audit("admin")[0].action, "database.restored"); }
  finally { restored.close(); }
  store.close(); const reopened = new CoordinationStore(filename);
  try { assert.equal(reopened.report(report.id).author, "reporter"); assert.ok(reopened.session(session.token)); }
  finally { reopened.close(); }
  assert.ok((await readFile(backup)).length > 0);
});

test("HTTP protects authenticated APIs, origin, CSRF, body bounds, traversal and rate limits", async t => {
  const { store, accounts, input } = await fixture(t);
  const origin = "http://127.0.0.1:4174";
  const server = createCoordinationServer({ store, origin, loginLimit: 4, writeLimit: 10 });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const address = "http://127.0.0.1:" + server.address().port;
  const call = (route, input, headers = {}) => rawFetch(address + "/api/coordination/" + route, { method: input === undefined ? "GET" : "POST", headers: { Host: "127.0.0.1:4174", Origin: origin, "Content-Type": "application/json", ...headers }, body: input === undefined ? undefined : JSON.stringify(input) });
  assert.equal((await call("workspace")).status, 401);
  assert.equal((await call("session")).status, 200);
  assert.equal((await call("login", accounts.admin, { Origin: "https://evil.example" })).status, 403);
  const logged = await call("login", accounts.admin), info = await logged.json();
  const cookie = logged.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/); assert.match(cookie, /SameSite=Strict/);
  const headers = { Cookie: cookie.split(";")[0], "X-CSRF-Token": info.csrf };
  assert.equal((await call("reports", input(), { Cookie: headers.Cookie })).status, 403);
  assert.equal((await call("reports", input(), { ...headers, Origin: "" })).status, 403);
  assert.equal((await call("reports", input(), { ...headers, "Content-Type": "text/plain" })).status, 415);
  assert.equal((await call("reports", { ...input(), note: "x".repeat(17000) }, headers)).status, 413);
  assert.equal((await call("session", undefined, { Host: "evil.example" })).status, 403);
  assert.equal((await rawFetch(address + "/%2e%2e%5cserver%5cstore.mjs", { headers: { Host: "127.0.0.1:4174" } })).status, 404);
  const report = await (await call("reports", input(), headers)).json();
  const result = await call("reports/" + report.id + "/decide", { revision: 1, action: "review", note: "Cannot review own" }, headers);
  assert.equal(result.status, 403);
  const workspace = await call("workspace", undefined, headers);
  assert.equal(workspace.headers.get("cache-control"), "no-store"); assert.equal(workspace.headers.get("x-frame-options"), "DENY");
  assert.equal((await workspace.json()).reports.length, 1);
  for (let i = 0; i < 3; i++) await call("login", { username: "fake", password: "wrong-password-is-long" });
  assert.equal((await call("login", accounts.admin)).status, 429);
  await call("logout", {}, headers); assert.equal((await call("workspace", undefined, headers)).status, 401);
});

test("secure origins use a host-only Secure session cookie; remote HTTP is refused", async t => {
  const { store, accounts } = await fixture(t);
  assert.throws(() => createCoordinationServer({ store, origin: "http://example.org" }), /HTTPS/);
  const server = createCoordinationServer({ store, origin: "https://team.example.org" });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const response = await rawFetch("http://127.0.0.1:" + server.address().port + "/api/coordination/login", { method: "POST", headers: { Host: "team.example.org", Origin: "https://team.example.org", "Content-Type": "application/json" }, body: JSON.stringify(accounts.admin) });
  assert.equal(response.status, 200); assert.match(response.headers.get("set-cookie"), /^__Host-mal-session=.*; Secure$/);
});

test("submission receipts survive restart, isolate accounts and reject changed content", async t => {
  const { store, filename, input } = await fixture(t);
  const draft = { ...input(), requestKey: "sample-submission-001" };
  const first = store.submit("reporter", draft);
  store.decide("reviewer", first.id, { revision: 1, action: "review", note: "Checked observation" });
  const reopened = new CoordinationStore(filename);
  try {
    const retry = reopened.submit("reporter", draft);
    assert.equal(retry.id, first.id);
    assert.equal(retry.revision, 2);
    fails(() => reopened.submit("reporter", { ...draft, note: "Different observation" }), 409);
    fails(() => reopened.submit("reporter", { ...draft, requestKey: "" }), 400);
    assert.notEqual(reopened.submit("reviewer", draft).id, first.id);
    assert.equal(reopened.audit("admin").filter(e => e.action === "report.submitted").length, 2);
  } finally { reopened.close(); }
});
