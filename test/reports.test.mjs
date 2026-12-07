import assert from "node:assert/strict";
import test from "node:test";
import { initialScenario, scenarioAnalysis, travelChoices } from "../src/exercise.mjs";
import { createReport, readReports, reportFileLimit, reportLifetime, reportPreview, reviewReport, saveReportStore, serializeReports } from "../src/reports.mjs";

const now = Date.parse("2026-12-04T10:00:00.000Z");
const input = { assetId: "mara-kund", condition: "restored", source: "Exercise observation", note: "Underpass reopening for this exercise.", observedAt: new Date(now - 60000).toISOString() };
const report = createReport(input, now, "report-1");
const reviewed = reviewReport(report, "Checked the exercise scenario.", now + 1000);

test("reports require local review and expire before they can change an exercise", () => {
  assert.throws(() => reportPreview(initialScenario(), report, now), /Review/);
  assert.throws(() => reviewReport(report, "", now), /review note/);
  assert.throws(() => reviewReport(report, "Checked", now + reportLifetime), /recent/);
  assert.throws(() => reportPreview(initialScenario(), reviewed, now + reportLifetime), /recent/);
  assert.throws(() => reportPreview(initialScenario(), { ...reviewed, status: "dismissed" }, now + 1000), /Review/);
});

test("a reviewed reopening restores 6300 residents and preserves every other exercise setting", () => {
  const settings = initialScenario(), result = reportPreview(settings, reviewed, now + 1000);
  assert.equal(result.careChange, 6300);
  assert.equal(result.communities.reduce((sum, p) => sum + p.residents, 0), 6300);
  assert.deepEqual(result.next.closed, settings.closed.filter(id => id !== "mara-kund"));
  assert.equal(result.next.threshold, settings.threshold);
  assert.equal(result.next.shift, settings.shift);
  assert.deepEqual(result.next.unavailableCare, settings.unavailableCare);
  assert.equal(settings.closed.length, 3);
  const after = scenarioAnalysis(result.next);
  assert.equal(after.coverage.covered - scenarioAnalysis(settings).coverage.covered, result.careChange);
  assert.ok(travelChoices(after, "mara", "itpl").routes[0].path);
  assert.equal(reportPreview(result.next, reviewed, now + 1000).changed, false);
});

test("care reports use the same outage state and an applied closure is idempotent", () => {
  const care = reviewReport(createReport({ ...input, assetId: "mah", condition: "blocked" }, now, "care"), "Exercise care-site outage.", now);
  const preview = reportPreview(initialScenario(), care, now);
  assert.deepEqual(preview.next.unavailableCare, ["mah"]);
  assert.ok(preview.careChange < 0);
  assert.deepEqual(reportPreview(preview.next, care, now).next.unavailableCare, ["mah"]);
});

test("report imports reset trust while local storage preserves reviewed history", () => {
  const applied = { ...reviewed, appliedAt: new Date(now + 2000).toISOString() };
  const source = serializeReports([applied]);
  assert.doesNotMatch(source, /reviewedAt|reviewNote|appliedAt/);
  const imported = readReports(source, now + 3000)[0];
  assert.equal(imported.status, "pending");
  assert.equal(imported.appliedAt, null);
  const forged = JSON.parse(source); forged.reports[0].status = "reviewed";
  assert.equal(readReports(JSON.stringify(forged), now + 3000)[0].status, "pending");
  assert.deepEqual(readReports(saveReportStore([applied]), now + 3000, true), [applied]);
});

test("report files reject malformed, oversized, duplicated, future and unknown data", () => {
  assert.throws(() => readReports("not json", now), /JSON/);
  assert.throws(() => readReports("x".repeat(reportFileLimit + 1), now), /512 KB/);
  const base = JSON.parse(serializeReports([report]));
  for (const patch of [{ id: null }, { assetId: "unknown" }, { condition: "free" }, { source: "Officially verified" },
    { note: "" }, { observedAt: "2026-12-05T00:00:00.000Z" }, { observedAt: "2026-02-30T00:00:00.000Z" }]) {
    assert.throws(() => readReports(JSON.stringify({ ...base, reports: [{ ...base.reports[0], ...patch }] }), now));
  }
  assert.throws(() => readReports(JSON.stringify({ ...base, reports: [report, report] }), now), /Duplicate/);
  assert.throws(() => readReports(JSON.stringify({ ...base, reports: Array(101).fill(report) }), now), /at most 100/);
  const literal = createReport({ ...input, note: "<img src=x onerror=alert(1)>" }, now, "literal");
  assert.equal(readReports(serializeReports([literal]), now)[0].note, literal.note);
});

test("a full Unicode report register can export and import within the byte limit", () => {
  const reports = Array.from({ length: 100 }, (_, i) => createReport({ ...input, note: "ಕ".repeat(500) }, now, "r" + i));
  assert.equal(readReports(serializeReports(reports), now).length, 100);
});
