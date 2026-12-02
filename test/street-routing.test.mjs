import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { closureOptions, streetPilotTrip } from "../src/street-pilot.mjs";
import { routeOnStreets } from "../src/street-routing.mjs";

const data = JSON.parse(readFileSync(new URL("../src/data/marathahalli-streets.json", import.meta.url)));

test("street routing respects one-way links in both directions and closes all parts of a way", () => {
  const fixture = {
    points: [[0, 0], [0, .001], [0, .002], [.001, .001], [0, .003]],
    ways: [
      [1, "Forward", 30, 1, [[0, 1], [2, 4]]],
      [2, "Reverse", 30, -1, [[2, 1]]],
      [3, "Alternate", 20, 0, [[0, 3, 2]]]
    ]
  };
  assert.deepEqual(routeOnStreets(fixture, 0, 2).nodes, [0, 1, 2]);
  assert.deepEqual(routeOnStreets(fixture, 2, 0).nodes, [2, 3, 0]);
  assert.deepEqual(routeOnStreets(fixture, 0, 2, 1).nodes, [0, 3, 2]);
  assert.equal(routeOnStreets(fixture, 0, 4, 1), null);
});

test("the bundled Marathahalli trip detours around a closed mapped segment", () => {
  const trip = streetPilotTrip(data, closureOptions[0].id);
  assert.equal(data.retrievedOn, "2026-12-02");
  assert.equal(trip.normal.minutes.toFixed(1), "4.9");
  assert.equal(trip.disruption.minutes.toFixed(1), "9.8");
  assert.ok(trip.normal.steps.some(step => step.way === closureOptions[0].id));
  assert.ok(trip.disruption.steps.every(step => step.way !== closureOptions[0].id));
  assert.ok(trip.disruption.distance > trip.normal.distance);
  assert.deepEqual(trip.disruption.coordinates[0], trip.endpoints[0]);
  assert.deepEqual(trip.disruption.coordinates.at(-1), trip.endpoints[1]);
});

test("the pilot preserves unchanged and disconnected routes as distinct outcomes", () => {
  const open = streetPilotTrip(data, 0);
  assert.deepEqual(open.disruption, open.normal);
  assert.deepEqual(open.closed, []);
  assert.equal(streetPilotTrip(data, closureOptions[2].id).disruption, null);
});

test("changing the street origin recalculates the route on the same extract", () => {
  const trip = streetPilotTrip(data, 0, "varthur", "cross");
  assert.deepEqual(trip.endpointNames, ["Varthur Road", "1st Cross Road"]);
  assert.equal(trip.normal.minutes.toFixed(1), "2.8");
  assert.equal(streetPilotTrip(data, 0, "cross", "cross").normal, null);
});
