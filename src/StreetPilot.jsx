import React, { useMemo, useState } from "react";
import { MapPanel } from "./MapPanel.jsx";
import { careMinutes, compareCareTimes } from "./exercise.mjs";
import { areaTrip, areas } from "./area-routing.mjs";
import mara from "./data/marathahalli-modes.json";
import hoodi from "./data/hoodi-modes.json";

const datasets = { marathahalli: mara, hoodi };
const modes = { drive: "Drive", walk: "Walk", cycle: "Cycle", bus: "Walk to a bus stop", metro: "Walk to a metro entrance" };

function Result({label,route}) {
  return <div><dt>{label}</dt><dd>{route ? <>{careMinutes(route.minutes)} · {route.distance.toFixed(2)} km<br/>{route.end.place.name}</> : "No route inside the mapped boundary"}</dd></div>;
}

function ClinicStatus({clinic}) {
  const key = "mal.facility-status." + clinic.id;
  const [record, setRecord] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      return saved && ["Reported available","Reported unavailable"].includes(saved.status) && Number.isFinite(saved.time) && saved.time <= Date.now() ? saved : null;
    } catch { return null; }
  });
  function observe(status) {
    const next = status ? { status, time: Date.now() } : null;
    setRecord(next);
    try { sessionStorage.setItem(key, JSON.stringify(next)); } catch { /* Available for the current view. */ }
  }
  return <div className="report-impact"><strong>{clinic.name}</strong>
    <p>{record ? "Exercise status: " + record.status + " · recorded " + new Date(record.time).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}) + " IST" : "Service status unknown."}</p>
    <label>Record a session-only facility observation<select value={record?.status ?? ""} onChange={e => observe(e.target.value)}>
      <option value="">Unknown</option><option>Reported available</option><option>Reported unavailable</option></select></label>
    <small>Observations describe the selected facility. Street travel estimates describe access to its vicinity.</small></div>;
}

function AreaPanel({area, setArea}) {
  const data = datasets[area], {places,closures} = areas[area];
  const [origin,setOrigin] = useState(area === "hoodi" ? "clinic" : places[0].id), [destination,setDestination] = useState(area === "hoodi" ? "circle" : places[1].id);
  const [mode,setMode] = useState("drive"), [closure,setClosure] = useState(closures[0].id);
  const trip = useMemo(() => areaTrip(data,area,origin,destination,mode,closure),[data,area,origin,destination,mode,closure]);
  const transit = mode === "bus" || mode === "metro";
  const options = places.map(p => <option key={p.id} value={p.id}>{p.name}</option>);
  const clinic = places.find(p => p.kind === "clinic");
  return <div className="map-workspace section-gap">
    <MapPanel layer="streets" streetTrip={trip}/>
    <section className="panel inner-panel" aria-labelledby="street-pilot-title">
      <h2 id="street-pilot-title">Test a street closure</h2>
      <div className="input-pair"><label>Street coverage<select value={area} onChange={e=>setArea(e.target.value)}>{Object.entries(areas).map(([id,a])=><option key={id} value={id}>{a.name}</option>)}</select></label>
        <label>Street travel mode<select value={mode} onChange={e=>setMode(e.target.value)}>{Object.entries(modes).filter(([id])=>area==="hoodi" || !["bus","metro"].includes(id)).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>
      <div className="input-pair"><label>Street origin<select value={origin} onChange={e=>setOrigin(e.target.value)}>{options}</select></label>
      {!transit && <label>Street destination<select value={destination} onChange={e=>setDestination(e.target.value)}>{options}</select></label>}</div>
      {transit && <p>Compares walking access to the sampled {mode === "bus" ? "bus stops" : "metro entrances"} and selects the quickest reachable one in each scenario. Times cover the approach only.</p>}
      <label>Simulated closure<select value={closure} onChange={e=>setClosure(Number(e.target.value))}><option value={0}>No closure</option>{closures.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
      {!transit && origin === destination ? <p>Choose two different streets.</p> : <dl className="street-results" aria-live="polite"><Result label="Normal route" route={trip.normal}/><Result label="With closure" route={trip.disruption}/>
        <div><dt>Time change</dt><dd>{trip.normal && trip.disruption ? compareCareTimes(trip.normal.minutes, trip.disruption.minutes).label : trip.normal ? "No detour found" : "No baseline route"}</dd></div>
      </dl>}
      <details><summary>Coverage and time estimates</summary><p>The dashed boundary marks the {areas[area].name} extract from {data.retrievedOn}. Routes follow connected street nodes with mode-specific access and direction rules. Endpoint gaps up to 120 m are estimated as straight walking links at 4.8 km/h. Their passability is unverified.</p><p>Origin link: {Math.round(trip.start.offset*1000)} m. Cycling assumes 15 km/h. Driving uses road-class speeds. Live conditions and turn restrictions are outside this model.</p></details>
      {clinic && <div hidden={origin !== clinic.id && (transit || destination !== clinic.id)}><ClinicStatus clinic={clinic}/></div>}
    </section>
  </div>;
}

export function StreetPilot() {
  const [area,setArea] = useState("marathahalli");
  return <AreaPanel key={area} area={area} setArea={setArea}/>;
}
