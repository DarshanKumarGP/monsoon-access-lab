import test from "node:test";
import assert from "node:assert/strict";
import streets from "../src/data/openstreetmap-east.json" with { type: "json" };
import population from "../src/data/worldpop-east.json" with { type: "json" };

test("the dated street extract contains renderable geography and mapped care", () => {
  const [west, south, east, north] = streets.bounds;
  const inBounds = ([lat, lon]) => lat >= south && lat <= north && lon >= west && lon <= east;
  const roads = Object.values(streets.roads).flat();
  assert.match(streets.snapshot, /^\d{8}_\d{6}_pt$/);
  assert.ok(streets.tiles > 0);
  assert.match(streets.inputSha256, /^[a-f0-9]{64}$/);
  assert.ok(roads.length > 100 && roads.every(path => path.length > 1 && path.every(inBounds)));
  assert.ok(streets.water.length > 0);
  assert.ok(streets.care.length > 0 && streets.care.every(item => inBounds(item) && item[2]));
});

test("WorldPop grid cells are distinct, nonnegative and aligned to the labeled study area", () => {
  const [west, south, east, north] = streets.bounds;
  assert.deepEqual(population.bounds, streets.bounds);
  assert.equal(population.epoch, 2020);
  assert.equal(population.resolutionArcSeconds, 30);
  assert.ok(population.cells.length > 0);
  assert.equal(new Set(population.cells.map(cell => cell.slice(0, 2).join(","))).size, population.cells.length);
  for (const [left, bottom, right, top, residents] of population.cells) {
    assert.ok(left < right && bottom < top);
    assert.ok(Number.isSafeInteger(residents) && residents >= 0);
    assert.ok(west <= (left + right) / 2 && (left + right) / 2 <= east);
    assert.ok(south <= (bottom + top) / 2 && (bottom + top) / 2 <= north);
  }
});
