export const weatherEndpoint = "https://api.open-meteo.com/v1/forecast?latitude=12.97&longitude=77.72&hourly=precipitation,precipitation_probability&forecast_days=3&timeformat=unixtime&timezone=Asia%2FKolkata";
export const weatherCacheKey = "mal.weather.v1";
export const weatherCooldown = 15 * 60 * 1000;
export const weatherStaleAfter = 6 * 60 * 60 * 1000;
const finite = (value, min, max) => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

export function normalizeWeather(raw, fetchedAt = Date.now()) {
  const h = raw?.hourly, units = raw?.hourly_units;
  if (!finite(raw?.latitude, 12.7, 13.3) || !finite(raw?.longitude, 77.4, 78) || raw.utc_offset_seconds !== 19800 ||
      units?.time !== "unixtime" || units.precipitation !== "mm" || units.precipitation_probability !== "%" ||
      !Array.isArray(h?.time) || h.time.length < 24 || h.time.length > 96 ||
      !Array.isArray(h.precipitation) || !Array.isArray(h.precipitation_probability) ||
      h.precipitation.length !== h.time.length || h.precipitation_probability.length !== h.time.length ||
      !finite(fetchedAt, 0, 1e14)) throw new Error("The forecast has unexpected coordinates, units, or hourly data.");
  const hours = h.time.map((time, i) => {
    if (!finite(time, 0, 1e11) || (i && time - h.time[i - 1] !== 3600) ||
        !finite(h.precipitation[i], 0, 1000) || !finite(h.precipitation_probability[i], 0, 100)) {
      throw new Error("The forecast contains missing or invalid hourly values.");
    }
    return { time: time * 1000, rain: h.precipitation[i], probability: h.precipitation_probability[i] };
  });
  if (hours.filter(hour => hour.time > fetchedAt).length < 24 || hours[0].time > fetchedAt + 3600000) {
    throw new Error("This forecast does not cover the next 24 hours.");
  }
  return { version: 1, fetchedAt, hours };
}

export function readWeatherCache(source, now = Date.now()) {
  try {
    if (!source || source.length > 24000) return null;
    const value = JSON.parse(source);
    if (value.version !== 1 || !finite(value.fetchedAt, 0, now) || !Array.isArray(value.hours)) return null;
    const normalized = normalizeWeather({ latitude: 12.97, longitude: 77.72, utc_offset_seconds: 19800,
      hourly_units: { time: "unixtime", precipitation: "mm", precipitation_probability: "%" },
      hourly: { time: value.hours.map(h => h.time / 1000), precipitation: value.hours.map(h => h.rain),
        precipitation_probability: value.hours.map(h => h.probability) } }, value.fetchedAt);
    return normalized;
  } catch { return null; }
}

export function weatherSummary(snapshot, now = Date.now()) {
  if (!snapshot) return null;
  const hours = snapshot.hours.filter(h => h.time > now).slice(0, 24);
  return { hours, total: hours.reduce((sum, h) => sum + h.rain, 0), peak: Math.max(0, ...hours.map(h => h.rain)),
    probability: Math.max(0, ...hours.map(h => h.probability)), complete: hours.length === 24,
    stale: now - snapshot.fetchedAt >= weatherStaleAfter || now < snapshot.fetchedAt };
}

export async function fetchWeather(fetcher = fetch, now = Date.now()) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetcher(weatherEndpoint, { signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error("Forecast service unavailable. Try again later.");
    const source = await response.text();
    if (source.length > 100000) throw new Error("Forecast response is too large.");
    return normalizeWeather(JSON.parse(source), now);
  } finally { clearTimeout(timeout); }
}
