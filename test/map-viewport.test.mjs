import test from "node:test";
import assert from "node:assert/strict";
import { coverZoom, googleMapUrl } from "../src/map-viewport.mjs";

test("cover framing fills the full width and height without stretching the map", () => {
  assert.equal(coverZoom(1200, 500, 600, 600), 1);
  assert.equal(coverZoom(500, 1200, 600, 600), 1);
  assert.equal(coverZoom(600, 600, 600, 600), 0);
});

test("the current viewport can open in Google Maps without a key", () => {
  const url = new URL(googleMapUrl(12.95778, 77.70225, 13.6));
  assert.equal(url.origin, "https://www.google.com");
  assert.equal(url.searchParams.get("api"), "1");
  assert.equal(url.searchParams.get("center"), "12.95778,77.70225");
  assert.equal(url.searchParams.get("zoom"), "14");
});
