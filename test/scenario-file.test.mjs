import assert from "node:assert/strict";
import test from "node:test";
import { initialScenario, makeAlert, makeBrief, reliefChoices, scenarioAnalysis, travelChoices } from "../src/exercise.mjs";
import { maxScenarioFileSize, readScenarioFile, serializeScenario } from "../src/scenario-file.mjs";

const settings = { ...initialScenario(), closed: ["mara-kund", "outer-mara"], unavailableCare: ["mah"], shift: 25, threshold: 20 };
const journey = { from: "var", to: "krp" };
const audience = "Transit operations";

function context(settings, journey, budget, planIndex, audience) {
  const analysis = scenarioAnalysis(settings);
  return {
    settings, journey, budget, audience, analysis, status: "Draft for review",
    travel: travelChoices(analysis, journey.from, journey.to),
    plan: reliefChoices(analysis, settings.threshold, budget)[planIndex]
  };
}

const original = context(settings, journey, 1, 1, audience);
const exported = serializeScenario(original);

test("a portable scenario reproduces the same alert and dispatch brief", () => {
  const snapshot = readScenarioFile(exported);
  assert.deepEqual(snapshot, { settings, journey, budget: 1, planIndex: 1, audience });
  const reopened = context(snapshot.settings, snapshot.journey, snapshot.budget, snapshot.planIndex, snapshot.audience);
  assert.equal(makeBrief(reopened), makeBrief(original));
  assert.equal(makeAlert(reopened), makeAlert(original));
});

test("the separate alert captures modeled closures and consequences with an exercise label", () => {
  const alert = makeAlert(original);
  assert.match(alert, /PLANNING EXERCISE ALERT/);
  assert.match(alert, /For review by: Transit operations/);
  assert.match(alert, /Road closures in the exercise: Outer Ring Road at Marathahalli, Marathahalli Underpass/);
  assert.match(alert, /Mahadevapura care site/);
  assert.match(alert, /Varthur to KR Puram/);
  assert.match(alert, /20-minute target/);
  assert.doesNotMatch(alert, /Relief deployment/);
});

test("review and dispatch state are excluded from scenario exports and imports", () => {
  const extra = { reviewed: true, dispatched: "2026-12-03T09:00:00Z" };
  assert.equal(serializeScenario({ ...original, ...extra }), exported);
  const parsed = { ...JSON.parse(exported), ...extra };
  assert.deepEqual(readScenarioFile(JSON.stringify(parsed)), readScenarioFile(exported));
});

test("malformed or incompatible files and invalid controls are rejected", () => {
  assert.throws(() => readScenarioFile("oops"), /JSON/);
  assert.throws(() => readScenarioFile(" ".repeat(maxScenarioFileSize + 1)), /16 KB/);
  const snapshot = JSON.parse(exported);
  assert.throws(() => readScenarioFile(JSON.stringify({ ...snapshot, version: 99 })), /compatible/);

  for (const patch of [{ closed: ["missing"] }, { closed: ["mara-kund", "mara-kund"] }, { preset: "unknown" },
    { unavailableCare: ["mara"] }, { shift: 21 }, { threshold: 9 }]) {
    assert.throws(() => readScenarioFile(JSON.stringify({ ...snapshot, settings: { ...settings, ...patch } })), /invalid/);
  }
  assert.throws(() => readScenarioFile(JSON.stringify({ ...snapshot, journey: { from: "missing", to: "krp" } })), /trip location/);
  assert.throws(() => readScenarioFile(JSON.stringify({ ...snapshot, relief: { budget: 1, sites: ["mara", "bell"] } })), /invalid relief plan/);
  assert.throws(() => readScenarioFile(JSON.stringify({ ...snapshot, relief: { budget: 1, sites: [] } })), /unavailable/);
});
