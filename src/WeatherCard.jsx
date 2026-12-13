import React, { useCallback, useEffect, useRef, useState } from "react";
import { CloudRain, RefreshCw } from "lucide-react";
import { formatDispatchTime } from "./exercise.mjs";
import { fetchWeather, readWeatherCache, weatherCacheKey, weatherRefreshInterval, weatherSummary } from "./weather.mjs";

const clock = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const measures = { rain: ["Precipitation", "mm"], probability: ["Rain chance", "%"], temperature: ["Temperature", "°C"] };

function HourlyChart({ hours, metric, setMetric }) {
  const [label, unit] = measures[metric];
  const values = hours.map(hour => hour[metric]);
  const temperature = metric === "temperature";
  const peak = Math.max(...values);
  const allZero = !temperature && peak === 0;
  const line = metric !== "rain" || allZero;
  const color = temperature ? "var(--amber)" : metric === "probability" ? "var(--mint)" : "var(--blue)";
  const low = temperature ? Math.floor(Math.min(...values)) - 1 : 0;
  const rainCeiling = peak > 0 && peak < 1 ? Math.ceil(peak * 10) / 10 : Math.max(1, Math.ceil(peak));
  const high = { temperature: Math.ceil(peak) + 1, probability: 100, rain: rainCeiling }[metric];
  const y = value => 97 - 94 * (value - low) / (high - low);
  return <>
    <label className="weather-chart-label">Hourly chart
      <select value={metric} onChange={event => setMetric(event.target.value)}>
        {Object.entries(measures).map(([key, [name]]) => <option value={key} key={key}>{name}</option>)}
      </select>
    </label>
    <div className="forecast-plot">
      <div className="forecast-scale" aria-hidden="true"><span>{high} {unit}</span><span>{low} {unit}</span></div>
      <svg viewBox="0 0 480 100" preserveAspectRatio="none" role="img" aria-label={label + " by hour in " + unit + ". Exact values follow in the hourly table."}>
        {[3, 50, 97].map(pos => <line key={pos} x1="0" x2="480" y1={pos} y2={pos} stroke="var(--line)" />)}
        {line && <polyline points={values.map((v,i) => (i * 20 + 10) + "," + y(v)).join(" ")}
          fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />}
        {hours.map((hour,i) => {
          const x = i * 20 + 10, pos = y(hour[metric]);
          const tip = clock.format(hour.time) + " IST · " + hour[metric] + " " + unit;
          return line || hour[metric] === 0 ? <circle key={hour.time} cx={x} cy={pos} r="2.5" fill={color}><title>{tip}</title></circle> :
            <rect key={hour.time} x={x - 7} y={pos} width="14" height={97 - pos} rx="2" fill="var(--blue)"><title>{tip}</title></rect>;
        })}
      </svg>
    </div>
    <div className="chart-axis"><span>{clock.format(hours[0].time)} IST</span><span>{label} · {unit}</span><span>{clock.format(hours.at(-1).time)} IST</span></div>
    {allZero && <p className="chart-note">{metric === "rain" ? "Precipitation is 0 mm" : "Rain chance is 0%"} in each of the 24 forecast hours.</p>}
  </>;
}

function rainAmount(value) {
  return value > 0 && value < 0.1 ? new Intl.NumberFormat("en-IN", { maximumSignificantDigits: 2 }).format(value) : value.toFixed(1);
}

function initialWeather() {
  try {
    const saved = readWeatherCache(localStorage.getItem(weatherCacheKey));
    // Existing users who loaded the rain-only forecast can upgrade on their next visit.
    return { saved, enabled: !!saved || localStorage.getItem("mal.weather.v1") !== null };
  } catch { return { saved: null, enabled: false }; }
}

export function WeatherCard({ now }) {
  const [initial] = useState(initialWeather);
  const [snapshot, setSnapshot] = useState(initial.saved);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [status, setStatus] = useState(initial.saved ? "Saved forecast" : "Not loaded");
  const [message, setMessage] = useState("");
  const [choice, setChoice] = useState(null);
  const lastAttempt = useRef(initial.saved?.fetchedAt ?? 0);
  const request = useRef(null);
  const refresh = useCallback(async () => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    lastAttempt.current = Date.now();
    setEnabled(true); setStatus("Updating"); setMessage("");
    try {
      const data = await fetchWeather(fetch, Date.now(), controller.signal);
      if (controller.signal.aborted) return;
      setSnapshot(data); setStatus("Updated");
      try {
        localStorage.setItem(weatherCacheKey, JSON.stringify(data));
        localStorage.removeItem("mal.weather.v1");
      } catch { setMessage("Updated for this session. Browser storage is unavailable."); }
    } catch {
      if (!controller.signal.aborted) {
        setStatus("Update failed");
        setMessage("Could not load a current forecast. Check your connection and try again.");
      }
    } finally { if (request.current === controller) request.current = null; }
  }, []);
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  useEffect(() => {
    if (!enabled) return;
    function check() {
      if (document.visibilityState === "visible" && Date.now() - lastAttempt.current >= weatherRefreshInterval) refresh();
    }
    check();
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [enabled, now, refresh]);
  const summary = weatherSummary(snapshot, Math.max(now, Date.now()));
  const current = snapshot?.current;
  const statusText = status === "Update failed" && snapshot ? (summary?.stale ? "Stale forecast · update failed" : "Saved · update failed") : summary?.stale && status !== "Updating" ? "Stale saved forecast" : status;
  return <section className="panel weather-panel" aria-labelledby="weather-heading">
    <div className="panel-heading"><div className="title-with-icon"><CloudRain size={22}/><div>
      <h2 id="weather-heading">Weather outlook</h2><p>East Bengaluru · Open-Meteo</p>
    </div></div><span className="status-tag" role="status">{statusText}</span></div>
    {summary?.complete ? <>
      <p className="source-note">Modeled conditions at {formatDispatchTime(current.time)}</p>
      <div className="weather-metrics"><div><strong>{current.temperature}<small> °C</small></strong><span>Temperature</span></div>
        <div><strong>{current.humidity}<small>%</small></strong><span>Relative humidity</span></div>
        <div><strong>{current.wind}<small> km/h</small></strong><span>Wind speed</span></div></div>
      <h3>Next 24 hours</h3>
      <p className="weather-outlook">{summary.total === 0 ? "No precipitation forecast for these 24 hours." : rainAmount(summary.total) + " mm of precipitation forecast."}
        {" Highest rain chance " + summary.probability + "%. Peak hourly precipitation " + rainAmount(summary.peak) + " mm."}</p>
      <HourlyChart hours={summary.hours} metric={choice ?? (summary.peak > 0 ? "rain" : "temperature")} setMetric={setChoice}/>
      <details className="weather-table"><summary>View hourly values</summary>
        <div className="table-scroll" tabIndex={0} aria-label="Hourly forecast values"><table><thead><tr>
          <th scope="col">Hour (IST)</th><th scope="col">Temperature</th><th scope="col">Precipitation</th><th scope="col">Rain chance</th>
        </tr></thead><tbody>{summary.hours.map(h => <tr key={h.time}><th scope="row">{formatDispatchTime(h.time)}</th>
          <td>{h.temperature} °C</td><td>{h.rain} mm</td><td>{h.probability}%</td></tr>)}</tbody></table></div>
      </details>
    </> : <div className="weather-empty"><CloudRain size={42}/><h3>{snapshot ? "A newer forecast is needed" : "Check the weather for East Bengaluru"}</h3>
      <p>Load current conditions and the next 24 hourly forecasts. Once enabled, Monitor checks every 15 minutes while visible.</p></div>}
    <div className="weather-bottom"><button className="button-secondary" type="button" onClick={refresh} disabled={status === "Updating"}>
      <RefreshCw size={16}/>{status === "Updating" ? "Updating forecast…" : snapshot ? "Refresh forecast" : "Load current forecast"}</button>
      {snapshot && <span>Last fetched {formatDispatchTime(snapshot.fetchedAt)} · checks every 15 minutes while visible</span>}</div>
    {message && <p className="feedback warning-text" role="status">{message}</p>}
    <p className="source-note">Weather model estimates for 12.97° N, 77.72° E. Confirm road conditions with local authorities.
      {" "}<a href="https://open-meteo.com/en/docs" target="_blank" rel="noreferrer">Open-Meteo</a> · CC BY 4.0</p>
  </section>;
}
