import test from "node:test";
import assert from "node:assert/strict";
import { initialScenario, makeBrief, reliefChoices, scenarioAnalysis, travelChoices } from "../src/exercise.mjs";

test("overview, travel, and brief use the same edited exercise", () => {
  const settings = { ...initialScenario(), closed: ["mara-kund", "kad-mun"], shift: 30 };
  const analysis = scenarioAnalysis(settings);
  const journey = { from: "mara", to: "itpl" };
  const travel = travelChoices(analysis, journey.from, journey.to);
  const [plan] = reliefChoices(analysis, settings.threshold, 2);
  const brief = makeBrief({ settings, analysis, travel, journey, plan, audience: "Transit operations", status: "Draft" });
  assert.match(analysis.name, /edited/);
  assert.ok(analysis.disruption.diverted > 0);
  assert.ok(travel.preference);
  assert.match(brief, /Marathahalli Underpass/);
  assert.doesNotMatch(brief, /Varthur Lake Road/);
  assert.match(brief, /Transit operations/);
});

test("the trip chooser treats matching stops as a form state instead of a route", () => {
  const analysis = scenarioAnalysis(initialScenario());
  const choices = travelChoices(analysis, "mara", "mara");
  assert.equal(choices.preference, null);
  assert.ok(choices.routes.every(route => route.path === null));
});

test("care-site outages affect regional coverage, relief comparisons, and the exported brief", () => {
  const normalExercise = initialScenario();
  const before = scenarioAnalysis(normalExercise);
  const settings = { ...normalExercise, unavailableCare: ["mah", "white"] };
  const analysis = scenarioAnalysis(settings);
  assert.ok(before.coverage.covered > 0);
  assert.equal(analysis.coverage.covered, 0);
  assert.equal(analysis.baseCoverage.covered, before.baseCoverage.covered);
  assert.ok(analysis.incidents.every(incident => incident.model.unavailableCare.size === 2));
  const [plan] = reliefChoices(analysis, settings.threshold, 2);
  assert.ok(plan.results.every(result => result.restored === result.covered && result.restored > 0));
  const journey = { from: "mara", to: "itpl" };
  const travel = travelChoices(analysis, journey.from, journey.to);
  const brief = makeBrief({ settings, analysis, travel, journey, plan, audience: "Municipal coordination", status: "Draft" });
  assert.match(brief, /Care sites out of service.*Mahadevapura.*Whitefield/);
});
