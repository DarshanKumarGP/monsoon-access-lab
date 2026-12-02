import test from "node:test";
import assert from "node:assert/strict";
import { googleMapUrl } from "../src/map-viewport.mjs";
import { positionMapLabels } from "../src/map-labels.mjs";

test("nearby map labels choose separate placements that stay inside the viewport", () => {
  const points = [{ x: 75, y: 31, w: 80, h: 15 }, { x: 98, y: 33, w: 54, h: 15 }];
  const labels = positionMapLabels(points, 225, 130).map(([x, y], index) => ({
    x: points[index].x + x, y: points[index].y + y, w: points[index].w, h: points[index].h
  }));
  assert.ok(labels.every(label => label.x >= 4 && label.y >= 4 && label.x + label.w <= 221));
  const [a, b] = labels;
  assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
});

test("the current viewport can open in Google Maps without a key", () => {
  const url = new URL(googleMapUrl(12.95778, 77.70225, 13.6));
  assert.equal(url.origin, "https://www.google.com");
  assert.equal(url.searchParams.get("api"), "1");
  assert.equal(url.searchParams.get("center"), "12.95778,77.70225");
  assert.equal(url.searchParams.get("zoom"), "14");
});
