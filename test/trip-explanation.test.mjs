import assert from "node:assert/strict";
import test from "node:test";
import { initialScenario, scenarioAnalysis, travelChoices } from "../src/exercise.mjs";
import { compareTravelModes, preferredTravelReason, tripLegs } from "../src/trip-explanation.mjs";

test("the road comparison identifies the closed link on the normal route", () => {
  const analysis = scenarioAnalysis(initialScenario());
  const travel = travelChoices(analysis, "mara", "itpl");
  const modes = compareTravelModes(analysis, travel, "mara", "itpl");
  const road = modes.find(mode => mode.id === "drive");
  assert.deepEqual(road.affected, ["Marathahalli Underpass"]);
  assert.equal(road.change, "+11.6 min");
  assert.equal(modes.find(mode => mode.id === "metro").change, "Unchanged");
  assert.match(preferredTravelReason(travel), /two minutes longer/);
});

test("the metro itinerary adds up and describes the actual direction of travel", () => {
  const analysis = scenarioAnalysis(initialScenario());
  const journey = { from: "mara", to: "itpl" };
  const path = travelChoices(analysis, journey.from, journey.to).routes.find(route => route.id === "metro").path;
  const legs = tripLegs(path, journey);
  assert.deepEqual(legs.map(leg => leg.minutes), [24, 3, 5]);
  assert.equal(legs.reduce((sum, leg) => sum + leg.minutes, 0), path.minutes);
  assert.equal(legs[0].start, "Marathahalli");
  assert.equal(legs.at(-1).end, "ITPL");
});

test("the walking itinerary follows the detour, and disconnected trips are described without a time", () => {
  const settings = initialScenario();
  const journey = { from: "mara", to: "kad" };
  const closure = scenarioAnalysis({ ...settings, closed: ["mara-kad"] });
  const travel = travelChoices(closure, journey.from, journey.to);
  const path = travel.routes.find(route => route.id === "walk").path;
  assert.deepEqual(tripLegs(path, journey).map(leg => [leg.start, leg.end, leg.minutes]), [
    ["Marathahalli", "Munnekollal", 10], ["Munnekollal", "Kadubeesanahalli", 19]
  ]);
  const isolated = scenarioAnalysis({ ...settings, closed: ["mara-kad", "outer-mara", "mara-kund", "mara-mun", "hal-mara"] });
  const blocked = travelChoices(isolated, journey.from, journey.to);
  const mode = compareTravelModes(isolated, blocked, journey.from, journey.to).find(item => item.id === "walk");
  assert.equal(mode.change, "Route unavailable");
  assert.equal(mode.scenario, Infinity);
});
