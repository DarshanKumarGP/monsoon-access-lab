import { DatabaseSync, backup } from "node:sqlite";
import { randomBytes, createHash, scrypt, timingSafeEqual, randomUUID } from "node:crypto";
import { promisify } from "node:util";
import { existsSync } from "node:fs";
import { initialScenario } from "../src/exercise.mjs";
import { createReport, reviewReport, proposedReportSettings } from "../src/reports.mjs";
import { roles, canReview, canCoordinate, validateSharedSettings } from "../src/coordination-model.mjs";

const derive = promisify(scrypt);
const digest = text => createHash("sha256").update(text).digest("hex");
const secret = () => randomBytes(24).toString("base64url");
export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const requireThat = (condition, status, message) => { if (!condition) throw new HttpError(status, message); };
const usernamePattern = /^[a-z][a-z0-9_-]{2,31}$/;
function note(value) {
  requireThat(typeof value === "string" && value.trim().length > 0 && value.length <= 300 && !/[\u0000-\u0008\u000b-\u001f\u007f]/.test(value), 400, "Add a decision note of 1–300 characters.");
  return value.trim();
}
export async function passwordHash(password, salt = randomBytes(16).toString("hex")) {
  requireThat(typeof password === "string" && password.length >= 16 && password.length <= 128, 400, "Use a password of 16–128 characters.");
  const key = await derive(password, salt, 32, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
  return salt + ":" + key.toString("hex");
}
async function passwordMatches(password, encoded) {
  if (typeof password !== "string" || password.length < 16 || password.length > 128) return false;
  const [salt, hash] = encoded.split(":");
  const candidate = (await passwordHash(password, salt)).split(":")[1];
  return timingSafeEqual(Buffer.from(candidate, "hex"), Buffer.from(hash, "hex"));
}
const publicUser = u => ({ username: u.username, role: u.role, disabled: Boolean(u.disabled) });

export class CoordinationStore {
  constructor(filename, { now = Date.now } = {}) {
    this.now = now;
    this.db = new DatabaseSync(filename, { timeout: 5000 });
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS metadata (version INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS users (username TEXT PRIMARY KEY, role TEXT NOT NULL, password TEXT NOT NULL, disabled INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, username TEXT NOT NULL REFERENCES users(username), csrf TEXT NOT NULL, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, document TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS submission_receipts (
        actor TEXT NOT NULL REFERENCES users(username), request_key TEXT NOT NULL,
        report_id TEXT NOT NULL REFERENCES reports(id), PRIMARY KEY(actor, request_key)
      );
      CREATE TABLE IF NOT EXISTS scenario (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, document TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY AUTOINCREMENT, time TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, detail TEXT NOT NULL);
      CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT, 'Audit entries cannot be changed'); END;
      CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit BEGIN SELECT RAISE(ABORT, 'Audit entries cannot be deleted'); END;`);
    if (!this.db.prepare("SELECT version FROM metadata").get()) this.db.prepare("INSERT INTO metadata VALUES (1)").run();
    requireThat(this.db.prepare("SELECT version FROM metadata").get().version === 1, 500, "Unsupported coordination database version.");
    this.db.prepare("INSERT OR IGNORE INTO scenario VALUES (1,1,?)").run(JSON.stringify(initialScenario()));
  }
  close() { this.db.close(); }
  transaction(operation) {
    this.db.exec("BEGIN IMMEDIATE");
    try { const result = operation(); this.db.exec("COMMIT"); return result; }
    catch (error) { this.db.exec("ROLLBACK"); throw error; }
  }
  log(actor, action, target, detail = {}) {
    this.db.prepare("INSERT INTO audit(time,actor,action,target,detail) VALUES (?,?,?,?,?)")
      .run(new Date(this.now()).toISOString(), actor, action, target, JSON.stringify(detail));
  }
  user(username) { return this.db.prepare("SELECT * FROM users WHERE username=?").get(username); }
  authorize(actor, permission = () => true) {
    const user = this.user(actor);
    requireThat(user && !user.disabled, 401, "Sign in again to continue.");
    requireThat(permission(user.role), 403, "Your role cannot make this change.");
    return user;
  }
  async addUser(username, role, actor = "console") {
    requireThat(typeof username === "string" && usernamePattern.test(username) && roles.includes(role), 400, "Use a lowercase username (3–32 characters) and a known role.");
    const password = secret(), hash = await passwordHash(password);
    return this.transaction(() => {
      if (actor !== "console") this.authorize(actor, role => role === "admin");
      requireThat(!this.user(username), 409, "This username already exists.");
      requireThat(this.db.prepare("SELECT COUNT(*) AS n FROM users").get().n < 50, 409, "This pilot supports at most 50 accounts.");
      this.db.prepare("INSERT INTO users(username,role,password) VALUES (?,?,?)").run(username, role, hash);
      this.log(actor, "account.created", username, { role });
      return { username, role, password };
    });
  }
  async login(username, password) {
    const user = typeof username === "string" && usernamePattern.test(username) ? this.user(username) : null;
    // A fixed dummy salt/hash makes unknown-account checks take the same KDF path.
    const valid = await passwordMatches(password, user?.password ?? "00000000000000000000000000000000:" + "0".repeat(64));
    requireThat(user && !user.disabled && valid, 401, "Username or password is incorrect.");
    return this.transaction(() => {
      const current = this.authorize(username);
      requireThat(current.password === user.password, 401, "Sign in again to continue.");
      this.db.prepare("DELETE FROM sessions WHERE expires<=? OR username=?").run(this.now(), username);
      const token = secret(), csrf = secret(), expires = this.now() + 8 * 3600000;
      this.db.prepare("INSERT INTO sessions VALUES (?,?,?,?)").run(digest(token), username, csrf, expires);
      this.log(username, "session.started", username);
      return { token, csrf, user: publicUser(current), expires };
    });
  }
  session(token) {
    if (typeof token !== "string" || !/^[A-Za-z0-9_-]{32}$/.test(token)) return null;
    const row = this.db.prepare("SELECT sessions.*, users.role, users.disabled FROM sessions JOIN users USING(username) WHERE token=? AND expires>?").get(digest(token), this.now());
    return row && !row.disabled ? { ...row, user: publicUser(row) } : null;
  }
  logout(token) {
    const session = this.session(token);
    if (session) this.transaction(() => { this.db.prepare("DELETE FROM sessions WHERE token=?").run(digest(token)); this.log(session.username, "session.ended", session.username); });
  }
  async changePassword(actor, currentPassword, replacement) {
    const user = this.authorize(actor);
    requireThat(await passwordMatches(currentPassword, user.password), 401, "Current password is incorrect.");
    const hash = await passwordHash(replacement);
    this.transaction(() => {
      const current = this.authorize(actor);
      requireThat(current.password === user.password, 409, "The account changed. Sign in again.");
      this.db.prepare("UPDATE users SET password=? WHERE username=?").run(hash, actor);
      this.db.prepare("DELETE FROM sessions WHERE username=?").run(actor);
      this.log(actor, "account.password-changed", actor);
    });
  }
  async resetPassword(username) {
    requireThat(this.user(username), 404, "Unknown account.");
    const password = secret(), hash = await passwordHash(password);
    this.transaction(() => {
      this.db.prepare("UPDATE users SET password=? WHERE username=?").run(hash, username);
      this.db.prepare("DELETE FROM sessions WHERE username=?").run(username);
      this.log("console", "account.password-reset", username);
    });
    return { username, password };
  }
  disableUser(actor, username) {
    this.transaction(() => {
      this.authorize(actor, role => role === "admin");
      requireThat(actor !== username, 400, "You cannot disable your own account.");
      requireThat(this.user(username), 404, "Unknown account.");
      this.db.prepare("UPDATE users SET disabled=1 WHERE username=?").run(username);
      this.db.prepare("DELETE FROM sessions WHERE username=?").run(username);
      this.log(actor, "account.disabled", username);
    });
  }
  scenario() {
    const row = this.db.prepare("SELECT * FROM scenario WHERE id=1").get();
    return { revision: row.revision, settings: JSON.parse(row.document) };
  }
  report(id) {
    const row = this.db.prepare("SELECT * FROM reports WHERE id=?").get(id);
    requireThat(row, 404, "Report not found.");
    return { ...JSON.parse(row.document), revision: row.revision };
  }
  checkRevision(actual, expected) {
    requireThat(Number.isSafeInteger(expected) && expected > 0, 400, "A current revision is required.");
    requireThat(actual === expected, 409, "A teammate changed this item. Refresh the team workspace, compare the new version, and try again.");
  }
  snapshot(actor) {
    const user = this.authorize(actor);
    return { scenario: this.scenario(), reports: this.db.prepare("SELECT id FROM reports ORDER BY rowid DESC").all().map(r => this.report(r.id)),
      users: user.role === "admin" ? this.db.prepare("SELECT username,role,disabled FROM users ORDER BY username").all().map(publicUser) : undefined };
  }
  audit(actor, before = Number.MAX_SAFE_INTEGER) {
    this.authorize(actor);
    requireThat(Number.isSafeInteger(before) && before > 0, 400, "Invalid audit cursor.");
    return this.db.prepare("SELECT * FROM audit WHERE id<? ORDER BY id DESC LIMIT 100").all(before).map(r => ({ ...r, detail: JSON.parse(r.detail) }));
  }
  submit(actor, input) {
    return this.transaction(() => {
      this.authorize(actor);
      const key = input.requestKey;
      const report = { ...createReport(input, this.now(), randomUUID()), author: actor, reviewer: null, appliedBy: null };
      if (key !== undefined) {
        requireThat(typeof key === "string" && /^[a-zA-Z0-9_-]{16,80}$/.test(key), 400, "Invalid submission reference.");
        const receipt = this.db.prepare("SELECT report_id FROM submission_receipts WHERE actor=? AND request_key=?").get(actor, key);
        if (receipt) {
          const existing = this.report(receipt.report_id);
          const sameObservation = ["assetId", "condition", "source", "observedAt", "note"].every(field => existing[field] === report[field]);
          requireThat(sameObservation, 409, "This submission reference already belongs to a different observation.");
          return existing;
        }
      }
      requireThat(this.db.prepare("SELECT COUNT(*) AS n FROM reports").get().n < 500, 409, "The pilot register is full (500 reports). Export a backup before starting a new exercise server.");
      this.db.prepare("INSERT INTO reports VALUES (?,1,?)").run(report.id, JSON.stringify(report));
      if (key !== undefined) this.db.prepare("INSERT INTO submission_receipts VALUES (?,?,?)").run(actor, key, report.id);
      this.log(actor, "report.submitted", report.id, { assetId: report.assetId, condition: report.condition });
      return this.report(report.id);
    });
  }
  decide(actor, id, input) {
    return this.transaction(() => {
      this.authorize(actor, canReview);
      const current = this.report(id);
      this.checkRevision(current.revision, input.revision);
      requireThat(!current.appliedAt && current.status !== "dismissed", 409, "This report is already applied or dismissed.");
      requireThat(["review", "dismiss"].includes(input.action), 400, "Unknown decision.");
      const reason = note(input.note);
      let report;
      if (input.action === "review") {
        requireThat(current.author !== actor, 403, "Another team member must review your report.");
        report = { ...reviewReport(current, reason, this.now()), reviewer: actor };
      } else report = { ...current, status: "dismissed", dismissalNote: reason };
      this.db.prepare("UPDATE reports SET revision=revision+1,document=? WHERE id=?").run(JSON.stringify(report), id);
      this.log(actor, "report." + (input.action === "review" ? "reviewed" : "dismissed"), id, { revision: current.revision + 1, note: reason });
      return this.report(id);
    });
  }
  apply(actor, id, input) {
    return this.transaction(() => {
      this.authorize(actor, canCoordinate);
      const current = this.report(id), scenario = this.scenario();
      this.checkRevision(current.revision, input.revision);
      this.checkRevision(scenario.revision, input.scenarioRevision);
      requireThat(!current.appliedAt, 409, "This report has already been applied.");
      const next = proposedReportSettings(scenario.settings, current, this.now());
      const report = { ...current, appliedAt: new Date(this.now()).toISOString(), appliedBy: actor };
      this.db.prepare("UPDATE reports SET revision=revision+1,document=? WHERE id=?").run(JSON.stringify(report), id);
      this.db.prepare("UPDATE scenario SET revision=revision+1,document=? WHERE id=1").run(JSON.stringify(next));
      this.log(actor, "report.applied", id, { scenarioRevision: scenario.revision + 1, before: scenario.settings, after: next });
      return this.scenario();
    });
  }
  publish(actor, input) {
    return this.transaction(() => {
      this.authorize(actor, canCoordinate);
      const current = this.scenario(); this.checkRevision(current.revision, input.revision);
      const settings = validateSharedSettings(input.settings), reason = note(input.note);
      this.db.prepare("UPDATE scenario SET revision=revision+1,document=? WHERE id=1").run(JSON.stringify(settings));
      this.log(actor, "scenario.published", "scenario", { revision: current.revision + 1, note: reason, before: current.settings, after: settings });
      return this.scenario();
    });
  }
  async backupTo(destination) {
    requireThat(!existsSync(destination), 409, "Backup destination already exists. Choose a new filename.");
    await backup(this.db, destination);
  }
}

export async function restoreBackup(source, destination) {
  requireThat(existsSync(source) && !existsSync(destination), 400, "Use an existing backup and a new database path; restoration never overwrites a database.");
  const db = new DatabaseSync(source, { readOnly: true });
  try {
    requireThat(db.prepare("PRAGMA integrity_check").get().integrity_check === "ok" && db.prepare("SELECT version FROM metadata").get().version === 1, 400, "Invalid coordination backup.");
    validateSharedSettings(JSON.parse(db.prepare("SELECT document FROM scenario WHERE id=1").get().document));
    await backup(db, destination);
  } finally { db.close(); }
  const restored = new CoordinationStore(destination);
  try { restored.transaction(() => { restored.db.exec("DELETE FROM sessions"); restored.log("console", "database.restored", "database", { sessionsRevoked: true }); }); }
  finally { restored.close(); }
}
