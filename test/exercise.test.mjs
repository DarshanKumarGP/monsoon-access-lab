import test from "node:test";
import assert from "node:assert/strict";
import { careMinutes, compareCareTimes, formatDispatchTime, initialScenario, makeBrief, reliefChoices, scenarioAnalysis, travelChoices } from "../src/exercise.mjs";

test("dispatch timestamps use Bengaluru time including a change of date", () => {
  assert.equal(formatDispatchTime("2026-12-02T18:45:55.000Z"), "3 Dec 2026, 00:15 IST");
});

test("rounded care estimates distinguish equal routes from small disruptions", () => {
  const analysis = scenarioAnalysis(initialScenario());
  const find = id => analysis.communities.find(community => community.id === id);
  const bellandur = find("bell");
  assert.equal(careMinutes(bellandur.baseline), "19.1 min");
  assert.equal(careMinutes(bellandur.minutes), "19.3 min");
  assert.equal(compareCareTimes(bellandur.baseline, bellandur.minutes).label, "+0.2 min");
  const itpl = find("itpl");
  assert.equal(careMinutes(itpl.baseline), careMinutes(itpl.minutes));
  assert.equal(compareCareTimes(itpl.baseline, itpl.minutes).label, "+<0.1 min");
  assert.equal(compareCareTimes(0, 0).label, "Unchanged");
  assert.equal(compareCareTimes(7, Infinity).label, "Access lost");
  assert.equal(compareCareTimes(Infinity, 7).label, "Access restored");
  assert.equal(compareCareTimes(Infinity, Infinity).label, "No route in either case");
});

test("overview, travel, and brief use the same edited exercise", () => {
  const settings = { ...initialScenario(), closed: ["mara-kund", "kad-mun"], shift: 30 };
  const analysis = scenarioAnalysis(settings);
  const journey = { from: "mara", to: "itpl" };
  const travel = travelChoices(analysis, journey.from, journey.to);
  const [plan] = reliefChoices(analysis, settings.threshold, 2);
  const outcome = plan.results[0];
  const brief = makeBrief({ settings, analysis, travel, journey, plan, audience: "Transit operations", status: "Draft" });
  assert.match(analysis.name, /edited/);
  assert.ok(analysis.disruption.diverted > 0);
  assert.ok(travel.preference);
  assert.match(brief, /Marathahalli Underpass/);
  const restored = outcome.communities.filter(place => place.restored);
  assert.equal(restored.reduce((sum, place) => sum + place.residents, 0), outcome.restored);
  assert.ok(restored.length > 0);
  assert.ok(brief.includes("Communities newly within target: " + restored.map(place => place.name).join(", ")));
  assert.doesNotMatch(brief, /Varthur Lake Road/);
  assert.match(brief, /Transit operations/);
});

test("the trip chooser treats matching stops as a form state instead of a route", () => {
  const analysis = scenarioAnalysis(initialScenario());
  const choices = travelChoices(analysis, "mara", "mara");
  assert.equal(choices.preference, null);
  assert.ok(choices.routes.every(route => route.path === null));
});

test("walking follows the shortest open pedestrian links and shows unavailable trips", () => {
  const settings = initialScenario();
  const walk = closed => travelChoices(scenarioAnalysis({ ...settings, closed }), "mara", "kad")
    .routes.find(route => route.id === "walk").path;
  assert.equal(walk([]).minutes, 15);
  const detour = walk(["mara-kad"]);
  assert.equal(detour.minutes, 29);
  assert.deepEqual(detour.nodes, ["mara", "mun", "kad"]);
  assert.ok(detour.steps.every(step => step.road !== "mara-kad"));
  assert.equal(walk(["mara-kad", "outer-mara", "mara-kund", "mara-mun", "hal-mara"]), null);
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
