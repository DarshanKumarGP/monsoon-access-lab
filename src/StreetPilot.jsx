import React, { useMemo, useState } from "react";
import { Route } from "lucide-react";
import { MapPanel } from "./MapPanel.jsx";
import { careMinutes, compareCareTimes } from "./exercise.mjs";
import { closureOptions, streetPilotTrip, streetPlaces } from "./street-pilot.mjs";
import data from "./data/marathahalli-streets.json";

function RouteResult({ label, route }) {
  return <div>
    <dt>{label}</dt>
    <dd>{route ? careMinutes(route.minutes) + " · " + route.distance.toFixed(1) + " km" : "No route within the pilot area"}</dd>
  </div>;
}

export function StreetPilot() {
  const [closure, setClosure] = useState(closureOptions[0].id);
  const [origin, setOrigin] = useState("dod");
  const [destination, setDestination] = useState("cross");
  const trip = useMemo(() => streetPilotTrip(data, closure, origin, destination), [closure, origin, destination]);
  const change = compareCareTimes(trip.normal?.minutes ?? Infinity, trip.disruption?.minutes ?? Infinity);
  return <div className="map-workspace section-gap">
    <MapPanel layer="streets" streetTrip={trip} />
    <section className="panel inner-panel" aria-labelledby="street-pilot-title">
      <div className="panel-heading tight title-with-icon"><Route size={18} /><h2 id="street-pilot-title">Test a street closure</h2></div>
      <p className="muted">Choose a trip within the Marathahalli pilot area.</p>
      <div className="input-pair">
        <div><label htmlFor="street-from">Street origin</label><select id="street-from" value={origin} onChange={event => setOrigin(event.target.value)}>
          {streetPlaces.map(place => <option key={place.id} value={place.id}>{place.name}</option>)}
        </select></div>
        <div><label htmlFor="street-to">Street destination</label><select id="street-to" value={destination} onChange={event => setDestination(event.target.value)}>
          {streetPlaces.map(place => <option key={place.id} value={place.id}>{place.name}</option>)}
        </select></div>
      </div>
      <label htmlFor="mapped-closure">Simulated closure</label>
      <select id="mapped-closure" value={closure} onChange={event => setClosure(Number(event.target.value))}>
        <option value={0}>No closure</option>
        {closureOptions.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>
      {origin === destination ? <p className="callout" role="status">Choose two different streets.</p> : <dl className="street-results" aria-live="polite">
        <RouteResult label="Normal route" route={trip.normal} />
        <RouteResult label="With closure" route={trip.disruption} />
        <div><dt>Time change</dt><dd>{trip.normal && !trip.disruption ? "No detour found" : change.label}</dd></div>
      </dl>}
      <p className="muted">Uses mapped streets and one-way links within the pilot area. Times use assumed speeds. This exercise uses dated data and simulated closures.</p>
    </section>
  </div>;
}
