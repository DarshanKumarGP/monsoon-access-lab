import React from "react";
import { careMinutes } from "./exercise.mjs";
import { compareTravelModes, preferredTravelReason, tripLegs } from "./trip-explanation.mjs";

export function TripDetails({ analysis, travel, journey, active }) {
  if (journey.from === journey.to) return null;
  const modes = compareTravelModes(analysis, travel, journey.from, journey.to);
  return <div className="trip-details section-gap">
    <section className="panel inner-panel">
      <div className="panel-heading tight"><div><h2>How the scenario changes this trip</h2>
        <p>Normal conditions use open roads and the original modeled traffic demand.</p></div></div>
      <div className="table-scroll" tabIndex={0} aria-label="Scrollable route comparison">
        <table><thead><tr><th scope="col">Mode</th><th scope="col">Normal</th><th scope="col">With scenario</th>
          <th scope="col">Change</th></tr></thead><tbody>
          {modes.map(mode => <tr key={mode.id}><th scope="row">{mode.label}</th><td>{careMinutes(mode.normal)}</td>
            <td>{careMinutes(mode.scenario)}</td><td>{mode.change}{mode.affected.length > 0 &&
              <small className="trip-affected">Normal route uses {mode.affected.join(", ")}, closed in this exercise.</small>}</td></tr>)}
        </tbody></table>
      </div>
    </section>
    <section className="panel inner-panel" aria-labelledby="trip-breakdown">
      <div className="panel-heading tight"><div><h2 id="trip-breakdown">Selected route breakdown</h2>
        <p>{preferredTravelReason(travel) || "The active scenario has no modeled route for this trip."}</p></div></div>
      {active && <div aria-live="polite">
        <p className="trip-total">{active.label} · {careMinutes(active.path.minutes)} total</p>
        <ol className="timetable-steps">
          {tripLegs(active.path, journey).map((leg, index) => <li key={index}><span>{leg.label}
            <small>{leg.start}{leg.start !== leg.end && " to " + leg.end}</small></span>
            <strong>{careMinutes(leg.minutes)}</strong></li>)}
        </ol>
      </div>}
    </section>
  </div>;
}
