import assert from "node:assert/strict";
import test from "node:test";
import { fetchWeather, normalizeWeather, readWeatherCache, weatherStaleAfter, weatherSummary } from "../src/weather.mjs";

const now = Date.parse("2026-12-04T10:00:00.000Z");
function fixture() {
  return { latitude: 12.97, longitude: 77.72, utc_offset_seconds: 19800,
    current: {time: now / 1000, temperature_2m: 24.5, relative_humidity_2m: 54, wind_speed_10m: 7},
    current_units: { time: "unixtime", temperature_2m: "°C", relative_humidity_2m: "%", wind_speed_10m: "km/h" },
    hourly_units: { time: "unixtime", temperature_2m: "°C", precipitation: "mm", precipitation_probability: "%" },
    hourly: { time: Array.from({ length: 72 }, (_, i) => (now - 12 * 3600000 + i * 3600000) / 1000),
      temperature_2m: Array.from({length:72}, (_,i) => 20 + i % 6), precipitation: Array(72).fill(2), precipitation_probability: Array(72).fill(60) } };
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
    r => r.current.relative_humidity_2m = null, r => r.hourly.temperature_2m[5] = null,
    r => r.current_units.wind_speed_10m = "mph", r => r.current.time -= 14400, r => r.utc_offset_seconds = 0, r => r.latitude = 50, r => r.hourly.time = r.hourly.time.map(t => t - 1000000)]) {
    const raw = fixture(); edit(raw); assert.throws(() => normalizeWeather(raw, now));
  }
});

test("optional weather fetch omits credentials and rejects server or malformed responses", async () => {
  let options;
  const snapshot = await fetchWeather(async (_, init) => { options = init; return { ok: true, text: async () => JSON.stringify(fixture()) }; }, now);
  assert.equal(snapshot.fetchedAt, now); assert.equal(options.credentials, "omit"); assert.ok(options.signal); assert.equal(options.cache, "no-store");
  await assert.rejects(fetchWeather(async () => ({ ok: false }), now), /unavailable/);
  await assert.rejects(fetchWeather(async () => ({ ok: true, text: async () => "not JSON" }), now));
  await assert.rejects(fetchWeather(async () => ({ ok: true, text: async () => "x".repeat(100001) }), now), /too large/);
});

test("a genuinely dry provider response preserves exact zero rain and the changing hourly temperatures", () => {
  const raw = fixture();
  raw.hourly.precipitation.fill(0);
  raw.hourly.precipitation_probability.fill(0);
  const snap = normalizeWeather(raw, now);
  const summary = weatherSummary(snap, now);
  assert.equal(summary.total, 0);
  assert.equal(summary.probability, 0);
  assert.equal(summary.hours[0].temperature, raw.hourly.temperature_2m[13]);
  assert.equal(summary.hours.at(-1).temperature, raw.hourly.temperature_2m[36]);
  assert.equal(snap.current.time, now);
  assert.equal(snap.current.temperature, 24.5);
  assert.equal(readWeatherCache(JSON.stringify({...snap, version:1}), now), null);
});
