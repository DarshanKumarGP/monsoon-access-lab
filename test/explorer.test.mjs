import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { bundledStyle, exerciseFeatures } from "../src/explorer-data.mjs";
import { initialScenario, scenarioAnalysis } from "../src/exercise.mjs";

test("explorer overlays use actual scenario closures and GeoJSON longitude-first coordinates", () => {
  const features = exerciseFeatures(scenarioAnalysis(initialScenario()), () => [12.97, 77.7]);
  assert.equal(features.features.filter(f => f.properties.closed).length, 3);
  assert.deepEqual(features.features[0].geometry.coordinates[0], [77.7, 12.97]);
  assert.equal(exerciseFeatures(scenarioAnalysis({ ...initialScenario(), closed: [] }), () => [12.97, 77.7]).features.filter(f => f.properties.closed).length, 0);
});

test("the bundled explorer style has valid water rings and no network dependencies", async () => {
  const streets = JSON.parse(await readFile(new URL("../src/data/openstreetmap-east.json", import.meta.url), "utf8"));
  const style = bundledStyle(streets);
  assert.ok(style.sources.streets.data.features.length > 100);
  assert.ok(style.sources.water.data.features.length > 0);
  for (const f of style.sources.water.data.features) {
    const ring = f.geometry.coordinates[0]; assert.ok(ring.length >= 4); assert.deepEqual(ring[0], ring.at(-1));
    assert.ok(ring.every(([lon, lat]) => lon > 77 && lon < 78 && lat > 12 && lat < 14));
  }
  for (const source of Object.values(style.sources)) { assert.equal(source.url, undefined); assert.equal(typeof source.data, "object"); }
  assert.equal(style.glyphs, undefined); assert.equal(style.sprite, undefined);
});
