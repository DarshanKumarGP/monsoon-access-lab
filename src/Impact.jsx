import React, { useMemo, useState } from "react";
import { careMinutes, whole } from "./exercise.mjs";
import { compareImpacts, rankImpacts } from "./impact.mjs";

const number = value => whole.format(value);
const signed = value => value ? (value > 0 ? "+" : "−") + number(Math.abs(value)) : "0";

function CoverageBars({ before, after }) {
  return <div className="impact-bars" aria-label="Modeled residents within the care target">
    {[["Current exercise", before.covered], ["With this change", after.covered]].map(([label, value], index) =>
      <div key={label}><span>{label}</span><strong>{number(value)}</strong>
        <div className="impact-track" aria-hidden="true"><i className={index === 1 ? "proposed" : undefined}
          style={{ width: (value / before.total * 100) + "%" }} /></div></div>)}
  </div>;
}

export function Impact({ settings, analysis, updateSettings }) {
  const [direction, setDirection] = useState("recovery");
  const [metric, setMetric] = useState("care");
  const [selection, setSelection] = useState(null);
  const { before, cases } = useMemo(() => compareImpacts(settings, analysis, direction), [settings, analysis, direction]);
  const ranked = rankImpacts(cases, direction, metric);
  const result = ranked.find(item => item.id === selection) ?? ranked[0];
  return <>
    <div className="impact-workspace">
      <section className="panel inner-panel">
        <div className="panel-heading tight"><div><h2>Choose a change to test</h2>
          <p>Each option changes one road or care site. All other exercise inputs stay fixed.</p></div></div>
        <div className="impact-controls">
          <label htmlFor="impact-direction">Test</label>
          <select id="impact-direction" value={direction} onChange={event => { setDirection(event.target.value); setSelection(null); }}>
            <option value="recovery">Reopen a road or restore care</option>
            <option value="failure">Add a closure or care outage</option>
          </select>
          <label htmlFor="impact-metric">Rank options by</label>
          <select id="impact-metric" value={metric} onChange={event => { setMetric(event.target.value); setSelection(null); }}>
            <option value="care">Residents within the care target</option>
            <option value="road">Road trips without a route</option>
          </select>
          {result ? <>
            <label htmlFor="impact-change">Change to inspect</label>
            <select id="impact-change" value={result.id} onChange={event => setSelection(event.target.value)}>
              {ranked.map(item => <option key={item.id} value={item.id}>{item.label} ({signed(metric === "care" ? item.careChange : item.tripsChange)})</option>)}
            </select>
          </> : <p className="callout" role="status">{direction === "recovery" ?
            "There are no closed roads or unavailable care sites to restore." : "All modeled roads and care sites are already unavailable."}</p>}
        </div>
        {result && <button type="button" className="button-secondary wide-button" onClick={() => {
          updateSettings(result.next);
          window.location.hash = "#/overview";
        }}>Apply change and open Overview</button>}
      </section>
      {result && <section className="panel inner-panel" aria-labelledby="impact-result-heading">
        <div className="panel-heading tight"><div><h2 id="impact-result-heading">{result.label}</h2>
          <p>Modeled residents within {settings.threshold} minutes of care</p></div></div>
        <div aria-live="polite">
          <CoverageBars before={before} after={result.after} />
          <p className="impact-net"><strong>{signed(result.careChange)}</strong> net change in residents within reach</p>
          <dl className="street-results">
            <div><dt>Modeled road trips without a route</dt><dd>{number(before.unserved)} to {number(result.after.unserved)}</dd></div>
            <div><dt>Heavily loaded roads</dt><dd>{before.heavy} of {before.open} to {result.after.heavy} of {result.after.open} open roads</dd></div>
          </dl>
        </div>
      </section>}
    </div>
    {result && <section className="panel inner-panel section-gap" aria-labelledby="impact-communities-heading">
      <div className="panel-heading tight"><div><h2 id="impact-communities-heading">Communities that cross the care target</h2>
        <p>Shown when the change moves a community within or outside {settings.threshold} minutes of care.</p></div></div>
      {result.communities.length ? <div className="table-scroll" tabIndex={0} aria-label="Scrollable community impact results">
        <table><thead><tr><th scope="col">Community</th><th scope="col">Current</th><th scope="col">With change</th>
          <th scope="col">Result</th><th scope="col">Modeled residents</th></tr></thead>
          <tbody>{result.communities.map(place => <tr key={place.id}><th scope="row">{place.name}</th>
            <td>{careMinutes(place.before)}</td><td>{careMinutes(place.after)}</td>
            <td className={place.gained ? "positive-text" : "warning-text"}>{place.gained ? "Newly within target" : "Newly outside target"}</td>
            <td>{number(place.residents)}</td></tr>)}</tbody></table>
      </div> : <p className="muted">No community crosses the target. Travel times can still change without crossing it.</p>}
    </section>}
    <p className="muted">Road trips without a route count the demand left on roads after modeled transit uptake. Options tied on that count are ordered by care reach.</p>
  </>;
}
