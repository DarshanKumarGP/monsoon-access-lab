import assert from "node:assert/strict";
import test from "node:test";
import { fetchWeather, normalizeWeather, readWeatherCache, weatherStaleAfter, weatherSummary } from "../src/weather.mjs";

const now = Date.parse("2026-12-04T10:00:00.000Z");
function fixture() {
  return { latitude: 12.97, longitude: 77.72, utc_offset_seconds: 19800,
    hourly_units: { time: "unixtime", precipitation: "mm", precipitation_probability: "%" },
    hourly: { time: Array.from({ length: 72 }, (_, i) => (now - 12 * 3600000 + i * 3600000) / 1000),
      precipitation: Array(72).fill(2), precipitation_probability: Array(72).fill(60) } };
}

test("weather summarizes future hourly periods in consistent units and marks old cache", () => {
  const snapshot = normalizeWeather(fixture(), now), summary = weatherSummary(snapshot, now);
  assert.equal(summary.hours.length, 24); assert.equal(summary.total, 48); assert.equal(summary.peak, 2); assert.equal(summary.probability, 60);
  assert.equal(summary.stale, false); assert.ok(summary.hours.every(h => h.time > now));
  assert.equal(weatherSummary(snapshot, now + weatherStaleAfter).stale, true);
  assert.equal(weatherSummary(snapshot, now + 80 * 3600000).complete, false);
  assert.deepEqual(readWeatherCache(JSON.stringify(snapshot), now), snapshot);
  assert.equal(readWeatherCache(JSON.stringify(snapshot), now - 1), null);
  assert.equal(readWeatherCache("garbage", now), null);
});

test("forecast input rejects nulls, mismatched arrays, wrong units, locations and dates", () => {
  for (const edit of [r => r.hourly.precipitation[4] = null, r => r.hourly.precipitation_probability[8] = 101,
    r => r.hourly.time[9] += 1, r => r.hourly.precipitation.pop(), r => r.hourly_units.precipitation = "inch",
    r => r.utc_offset_seconds = 0, r => r.latitude = 50, r => r.hourly.time = r.hourly.time.map(t => t - 1000000)]) {
    const raw = fixture(); edit(raw); assert.throws(() => normalizeWeather(raw, now));
  }
});

test("optional weather fetch omits credentials and rejects server or malformed responses", async () => {
  let options;
  const snapshot = await fetchWeather(async (_, init) => { options = init; return { ok: true, text: async () => JSON.stringify(fixture()) }; }, now);
  assert.equal(snapshot.fetchedAt, now); assert.equal(options.credentials, "omit"); assert.ok(options.signal);
  await assert.rejects(fetchWeather(async () => ({ ok: false }), now), /unavailable/);
  await assert.rejects(fetchWeather(async () => ({ ok: true, text: async () => "not JSON" }), now));
  await assert.rejects(fetchWeather(async () => ({ ok: true, text: async () => "x".repeat(100001) }), now), /too large/);
});
