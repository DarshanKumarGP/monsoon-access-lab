import test from "node:test";
import assert from "node:assert/strict";
import { pilot } from "../site/data/east-bengaluru.mjs";
import {
  accessCoverage, analyzeScenario, extractPath, rankReliefPlans, roadGraph, shortestPaths,
  transitOption, validateNetwork
} from "../site/model.mjs";

const example = {
  nodes: [
    { id: "a", name: "A", x: 0, y: 0, residents: 100 },
    { id: "b", name: "B", x: 1, y: 2, residents: 200 },
    { id: "c", name: "C", x: 2, y: 2, residents: 300 },
    { id: "d", name: "D", x: 4, y: 0, residents: 400 }
  ],
  roads: [
    { id: "ab", from: "a", to: "b", drive: 5, walk: 15, capacity: 100 },
    { id: "bc", from: "b", to: "c", drive: 5, walk: 15, capacity: 100 },
    { id: "cd", from: "c", to: "d", drive: 5, walk: 15, capacity: 100 },
    { id: "ad", from: "a", to: "d", drive: 20, walk: 60, capacity: 100 }
  ],
  clinics: [{ node: "a" }],
  candidates: [{ node: "c" }, { node: "d" }],
  depot: "a", demand: [], scenarios: [],
  services: [
    { id: "red", name: "Red", mode: "bus", headway: 10, stops: ["b", "c", "d"], segments: [{ road: "bc" }, { road: "cd" }] },
    { id: "green", name: "Green", mode: "metro", headway: 4, stops: ["b", "d"], segments: [{ time: 3 }] }
  ]
};

test("pilot data validates and malformed road references are rejected", () => {
  assert.doesNotThrow(() => validateNetwork(pilot));
  const broken = structuredClone(pilot);
  broken.services[1].segments[0].road = "missing";
  assert.throws(() => validateNetwork(broken), /transit segment/);
});

test("shortest path uses the alternate path and excludes closed or disconnected roads", () => {
  const fastest = extractPath(shortestPaths(roadGraph(example, new Set(), "drive"), "a"), "d");
  assert.equal(fastest.minutes, 15);
  assert.deepEqual(fastest.nodes, ["a", "b", "c", "d"]);
  const detour = extractPath(shortestPaths(roadGraph(example, new Set(["bc"]), "drive"), "a"), "d");
  assert.equal(detour.minutes, 20);
  assert.deepEqual(detour.nodes, ["a", "d"]);
  assert.equal(extractPath(shortestPaths(roadGraph(example, new Set(["bc", "ad"]), "drive"), "a"), "d"), null);
});

test("bus segment closures apply while reachable metro includes walking and wait times", () => {
  const analysis = analyzeScenario(example, ["bc", "cd"]);
  assert.equal(transitOption(example, analysis.closed, analysis.times, "a", "d", "bus"), null);
  const metro = transitOption(example, analysis.closed, analysis.times, "a", "d", "metro");
  assert.equal(metro.minutes, 20);
  assert.equal(metro.wait, 2);
  assert.equal(metro.access.minutes, 15);
  assert.equal(metro.egress.minutes, 0);
});

test("traffic closes assignments, reports disconnected trips, and reassigns plausible transit uptake", () => {
  const busy = { ...example, demand: [{ from: "b", to: "d", count: 120 }] };
  const unshifted = analyzeScenario(busy, ["bc", "cd"]);
  const shifted = analyzeScenario(busy, ["bc", "cd"], 50);
  assert.equal(shifted.diverted, 60);
  assert.equal(unshifted.roads.find(road => road.id === "ad").count, 120);
  assert.equal(shifted.roads.find(road => road.id === "ad").count, 60);
  assert.equal(shifted.roads.find(road => road.id === "bc").count, 0);
  assert.equal(analyzeScenario({ ...busy, services: [] }, ["bc", "ad"]).unmetTrips, 120);
});

test("coverage does not double count neighborhoods and excludes disconnected sites from dispatch", () => {
  const normal = analyzeScenario(example, []);
  const closure = analyzeScenario(example, ["bc", "ad"]);
  assert.equal(accessCoverage(example, normal, 10, ["c"]).covered, 1000);
  assert.equal(accessCoverage(example, closure, 10).covered, 300);
  const plans = rankReliefPlans(example, [{ name: "normal", model: normal }, { name: "closure", model: closure }], 10, 2);
  assert.equal(plans[0].worstCovered, 300);
  assert.equal(plans[0].averageCovered, 650);
  assert.deepEqual(plans[0].results[1].deployments, []);
  assert.equal(plans[0].results[1].restored, 0);
  assert.equal(plans[0].results[0].restored, 400);
  assert.equal(plans[0].results[0].baselineCovered, 600);
  assert.deepEqual(plans[0].results[0].communities.filter(place => place.restored).map(place => [place.id, place.before, place.minutes]),
    [["d", 15, 5]]);
  assert.ok(plans[0].results[1].communities.every(place => !place.restored && place.before === place.minutes));
  assert.equal(plans[0].longestDispatch, 10);
});

test("baseline and disruption exercise deliver different computed results", () => {
  const normal = analyzeScenario(pilot, []);
  const disruption = analyzeScenario(pilot, pilot.scenarios[1].closed);
  const severe = analyzeScenario(pilot, pilot.scenarios[2].closed);
  assert.equal(accessCoverage(pilot, normal, 15).covered, 42200);
  assert.equal(accessCoverage(pilot, disruption, 15).covered, 35900);
  assert.ok(transitOption(pilot, disruption.closed, disruption.times, "mara", "itpl", "metro"));
  const plan = rankReliefPlans(pilot, [{ name: "disruption", model: disruption }, { name: "severe", model: severe }], 15, 2)[0];
  assert.ok(plan.results.every(result => result.restored > 0));
  assert.ok(plan.sites.length <= 2);
});

test("coverage ties favor the shorter deployment when the number of sites is the same", () => {
  const equalCoverage = { ...example, roads: example.roads.map(road => ({ ...road, drive: road.id === "ad" ? 7 : road.drive })) };
  const baseline = analyzeScenario(equalCoverage, []);
  const plans = rankReliefPlans(equalCoverage, [{ name: "normal", model: baseline }], 6, 1);
  assert.equal(plans[0].worstCovered, plans[1].worstCovered);
  assert.deepEqual(plans[0].sites, ["d"]);
  assert.equal(plans[0].longestDispatch, 7);
});

test("rejects unknown closure IDs and invalid mode-shift percentages", () => {
  assert.throws(() => analyzeScenario(pilot, ["missing"]), /unknown road/);
  assert.throws(() => analyzeScenario(pilot, [], -1), /between 0 and 100/);
});
