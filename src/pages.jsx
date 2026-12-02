import React, { useState } from "react";
import { Activity, BusFront, CarFront, CircleCheck, Clock3, CloudRain, Download, FileText, Footprints, GitCompareArrows, HeartPulse, Layers3, Radio, Route, ShieldCheck, TrainFront, TriangleAlert } from "lucide-react";
import { pilot } from "../site/data/east-bengaluru.mjs";
import { MapPanel } from "./MapPanel.jsx";
import { StreetPilot } from "./StreetPilot.jsx";
import { Timetable } from "./Timetable.jsx";
import { careMinutes, compareCareTimes, initialScenario, makeBrief, minutes, places, whole } from "./exercise.mjs";

const number = value => whole.format(value);
const primaryRoads = new Set(pilot.scenarios.at(-1).closed);
const modeIcons = { drive: CarFront, bus: BusFront, metro: TrainFront, walk: Footprints };
const audiences = ["Municipal incident coordination", "Transit operations", "Community relief organization"];

function PageHeading({ title, copy, analysis, overview }) {
  return <div className={"page-heading" + (overview ? " home-heading" : "")}>
    <div>
      <div className="overline"><span /> EAST BENGALURU <span className="dot-separator">/</span> PLANNING WORKSPACE</div>
      <h1 tabIndex={-1} id="page-title">{title}</h1>
      <p>{copy}</p>
    </div>
    {analysis && <div className="scenario-chip"><CloudRain size={19} /><div><span>Active scenario</span><strong>{analysis.name}</strong></div></div>}
  </div>;
}

function Stat({ icon: Icon, tone, title, value, help }) {
  return <div className="panel stat">
    <span className={"stat-icon " + tone}><Icon size={19} aria-hidden="true" /></span>
    <div><p>{title}</p><strong>{value}</strong><small>{help}</small></div>
  </div>;
}

function Range({ id, label, value, min, max, step, unit, onChange }) {
  return <div className="range">
    <label htmlFor={id}>{label}</label><output htmlFor={id}>{value}{unit}</output>
    <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(+event.target.value)} />
  </div>;
}

function ScenarioPanel({ settings, updateSettings }) {
  function toggleRoad(id) {
    updateSettings(previous => ({
      ...previous, closed: previous.closed.includes(id) ? previous.closed.filter(road => road !== id) : [...previous.closed, id]
    }));
  }
  const roadCheckbox = road => <label key={road.id} className="check-row">
    <input type="checkbox" checked={settings.closed.includes(road.id)} onChange={() => toggleRoad(road.id)} />
    <span>{road.name}</span>
  </label>;
  return <section className="panel inner-panel scenario-controls">
    <div className="panel-heading tight"><div className="title-with-icon"><Layers3 size={17} /><h2>Set up the exercise</h2></div>
      <button className="text-button" type="button" onClick={() => updateSettings(initialScenario())}>Reset</button>
    </div>
    <label htmlFor="scenario">Scenario preset</label>
    <select id="scenario" value={settings.preset} onChange={event => {
      const selected = pilot.scenarios.find(item => item.id === event.target.value);
      updateSettings(previous => ({ ...previous, preset: selected.id, closed: [...selected.closed] }));
    }}>{pilot.scenarios.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
    <fieldset><legend>Road closures <span className="label-count">{settings.closed.length}</span></legend>
      <div className="check-list">{pilot.roads.filter(road => primaryRoads.has(road.id)).map(roadCheckbox)}</div>
      <details><summary>More roads</summary>
        <div className="check-list more-list">{pilot.roads.filter(road => !primaryRoads.has(road.id)).map(roadCheckbox)}</div>
      </details>
    </fieldset>
    <fieldset>
      <legend>Care sites out of service</legend>
      <div className="check-list">{pilot.clinics.map(site => <label key={site.node} className="check-row">
        <input type="checkbox" checked={settings.unavailableCare.includes(site.node)} onChange={() => updateSettings(previous => ({
          ...previous, unavailableCare: previous.unavailableCare.includes(site.node)
            ? previous.unavailableCare.filter(id => id !== site.node) : [...previous.unavailableCare, site.node]
        }))} />
        <span>{site.name}</span>
      </label>)}</div>
    </fieldset>
    <Range id="threshold" label="Time to reach care" value={settings.threshold} min={10} max={60} step={5} unit=" min"
      onChange={threshold => updateSettings(previous => ({ ...previous, threshold }))} />
  </section>;
}

function CoverageTable({ analysis, threshold }) {
  const rows = analysis.communities.map(row => ({ ...row, change: compareCareTimes(row.baseline, row.minutes) }))
    .sort((a, b) => Number(b.lost) - Number(a.lost) || b.change.severity - a.change.severity || a.name.localeCompare(b.name));
  return <section className="panel inner-panel" aria-label="Access to care by community">
    <div className="panel-heading tight"><div><h2>Access to care by community</h2><p>Modeled road travel to the nearest care site. Target {threshold} minutes. Use Change to see differences hidden by rounding.</p></div></div>
    <div className="table-scroll" tabIndex={0} aria-label="Scrollable care access results">
      <table><thead><tr><th scope="col">Community</th><th scope="col">Normal</th><th scope="col">With disruption</th><th scope="col">Change</th><th scope="col">Modeled residents</th></tr></thead><tbody>
        {rows.map(row => <tr key={row.id}><th scope="row">{row.name}</th><td>{careMinutes(row.baseline)}</td>
          <td className={row.lost ? "warning-text" : undefined}>{careMinutes(row.minutes)}{row.lost && " · outside target"}</td>
          <td className={row.change.severity > 0 ? "warning-text" : row.change.severity < 0 ? "positive-text" : undefined}>{row.change.label}</td><td>{number(row.residents)}</td></tr>)}
      </tbody></table>
    </div>
  </section>;
}

export function OverviewPage({ title, analysis, settings, updateSettings }) {
  const [layer, setLayer] = useState("access");
  return <>
    <PageHeading title={title} copy="Choose a scenario to see which trips still work, who loses access to care, and where relief can help." analysis={analysis} overview />
    <div className="stats" aria-live="polite">
      <Stat icon={HeartPulse} tone="mint" title="Within reach of care" value={number(analysis.coverage.covered)} help={"Of " + number(analysis.coverage.total) + " modeled residents"} />
      <Stat icon={TriangleAlert} tone="amber" title="Newly outside the care target" value={number(analysis.lost)} help={"More than " + settings.threshold + " minutes to care"} />
      <Stat icon={Activity} tone="blue" title="Heavily loaded roads" value={number(analysis.heavy.length)} help={"Of " + number(analysis.disruption.roads.filter(road => !road.closed).length) + " open roads in the model"} />
    </div>
    <div className="map-workspace">
      <MapPanel analysis={analysis} layer={layer} setLayer={setLayer} />
      <ScenarioPanel settings={settings} updateSettings={updateSettings} />
    </div>
    <div className="jump-grid">
      <a className="panel jump" href="#/travel"><Route size={20} /><span><strong>Compare travel options</strong><small>See road, bus, and metro trips.</small></span></a>
      <a className="panel jump" href="#/relief"><HeartPulse size={20} /><span><strong>Find relief sites</strong><small>Compare where teams can help.</small></span></a>
      <a className="panel jump" href="#/brief"><FileText size={20} /><span><strong>Prepare a brief</strong><small>Summarize findings for review.</small></span></a>
    </div>
    <CoverageTable analysis={analysis} threshold={settings.threshold} />
  </>;
}

function PlaceSelect({ id, label, value, onChange }) {
  return <div><label htmlFor={id}>{label}</label><select id={id} value={value} onChange={event => onChange(event.target.value)}>
    {pilot.nodes.map(place => <option key={place.id} value={place.id}>{place.name}</option>)}
  </select></div>;
}

export function TravelPage({ title, analysis, settings, updateSettings, journey, updateJourney, travel }) {
  const [mode, setMode] = useState(null);
  const active = travel.routes.find(route => route.id === mode && route.path) ?? travel.preference;
  return <>
    <PageHeading title={title} copy="Check a modeled trip and see what happens when more people choose transit." analysis={analysis} />
    <a className="button-secondary timetable-link" href="#/travel/timetables"><TrainFront size={16} aria-hidden="true" />Compare scheduled bus and metro</a>
    <div className="map-workspace">
      <MapPanel analysis={analysis} layer="traffic" shownRoute={active?.path} />
      <section className="panel inner-panel">
        <div className="panel-heading tight title-with-icon"><Route size={18} /><h2>Choose a trip</h2></div>
        <div className="input-pair">
          <PlaceSelect id="from" label="From" value={journey.from} onChange={from => updateJourney(previous => ({ ...previous, from }))} />
          <PlaceSelect id="to" label="To" value={journey.to} onChange={to => updateJourney(previous => ({ ...previous, to }))} />
        </div>
        <p className="callout" aria-live="polite">{journey.from === journey.to ? "Choose two different locations." :
          travel.preference ? travel.preference.label + " is the suggested option in this exercise." : "The model found no route for this trip."}</p>
        <div className="route-list">{travel.routes.map(({ id, label, path }) => {
          const Icon = modeIcons[id];
          const info = path && (id === "drive" || id === "walk" ? path.nodes.map(place => places.get(place)).join(" · ") :
            path.service + " · " + minutes(path.access.minutes + path.egress.minutes) + " walking · " + minutes(path.wait) + " wait");
          return <button type="button" className="route-choice" key={id} disabled={!path} aria-pressed={active?.id === id} onClick={() => setMode(id)}>
            <span className={"mode-icon " + id}><Icon size={18} /></span>
            <span><strong>{label}</strong><small>{info ?? "Unavailable in this scenario"}</small></span>
            <b>{path ? minutes(path.minutes) : "—"}</b>
          </button>;
        })}</div>
        <p className="muted">Road is a shared estimate for cars, cabs, autos and motorbikes. Walk uses open links in the exercise network.</p>
        <Range id="shift" label="Eligible trips switching to transit" value={settings.shift} min={0} max={60} step={5} unit="%"
          onChange={shift => updateSettings(previous => ({ ...previous, shift }))} />
      </section>
    </div>
    <div className="stats travel-stats" aria-live="polite">
      <Stat icon={Activity} tone="amber" title="Heavy roads before switch" value={number(analysis.heavyBeforeShift)} help="Within this closure scenario" />
      <Stat icon={GitCompareArrows} tone="mint" title="Heavy roads after switch" value={number(analysis.heavy.length)} help="At least 85% modeled capacity" />
      <Stat icon={TrainFront} tone="blue" title="Modeled trips moved to transit" value={number(analysis.disruption.diverted)} help="Assumes enough transit capacity" />
    </div>
    <StreetPilot />
  </>;
}

export function TimetablePage({ title }) {
  return <>
    <PageHeading title={title} copy="Choose a date and time to compare sampled bus and metro departures. Test what happens if bus boarding is suspended." />
    <a className="timetable-back" href="#/travel">Back to travel exercise</a>
    <Timetable />
  </>;
}

export function ReliefPage({ title, settings, analysis, budget, changeBudget, plans, plan, planIndex, selectPlan }) {
  const [inspection, setInspection] = useState(0);
  const outcome = plan.results[inspection];
  const mapAnalysis = { ...analysis, disruption: analysis.incidents[inspection].model };
  const ordered = [...outcome.communities].sort((a, b) =>
    Number(b.restored) - Number(a.restored) || Number(a.covered) - Number(b.covered) || a.name.localeCompare(b.name));
  return <>
    <PageHeading title={title} copy="Choose how many teams are available and compare how many people each plan brings within reach of care." analysis={analysis} />
    <div className="map-workspace">
      <MapPanel analysis={mapAnalysis} layer="relief" relief={outcome} />
      <section className="panel inner-panel">
        <div className="panel-heading tight title-with-icon"><HeartPulse size={18} /><h2>Compare relief plans</h2></div>
        <label htmlFor="budget">Available teams</label>
        <select id="budget" value={budget} onChange={event => changeBudget(+event.target.value)}><option value="1">1 team</option><option value="2">2 teams</option></select>
        <p className="muted">Plans favor reaching more people in the worst scenario tested. Both scenarios use the selected care-site outages.</p>
        <div className="relief-list" aria-live="polite">{plans.map((option, index) => <button type="button" key={option.sites.join(",")} className="relief-choice"
          aria-pressed={planIndex === index} onClick={() => selectPlan(index)}>
          <span>{index === 0 ? "Recommended plan" : "Alternative plan"}</span>
          <strong>{option.sites.map(id => places.get(id)).join(" + ") || "Existing care sites"}</strong>
          <small>{number(option.worstCovered)} within reach in worst case · {number(option.averageCovered)} on average</small>
          {option.longestDispatch !== null && <small>{minutes(option.longestDispatch)} longest dispatch</small>}
        </button>)}</div>
        <div className="section-gap">
          <label htmlFor="relief-scenario">Inspect scenario on map</label>
          <select id="relief-scenario" value={inspection} onChange={event => setInspection(Number(event.target.value))}>
            {plan.results.map((result, index) => <option key={result.name} value={index}>{result.name}</option>)}
          </select>
        </div>
        <a className="button-primary wide-button" href="#/brief">Prepare brief for this plan</a>
      </section>
    </div>
    <section className="panel inner-panel section-gap">
      <div className="panel-heading tight"><div><h2>How the selected plan performs</h2><p>Modeled residents within {settings.threshold} minutes of care. Each community is counted once.</p></div></div>
      <div className="table-scroll" tabIndex={0} aria-label="Scrollable relief outcomes">
        <table><thead><tr><th scope="col">Scenario</th><th scope="col">Without plan</th><th scope="col">With plan</th>
          <th scope="col">Additional people reached</th><th scope="col">Reachable outreach sites</th></tr></thead>
          <tbody>{plan.results.map(result => <tr key={result.name}><th scope="row">{result.name}</th>
            <td>{number(result.baselineCovered)}</td><td>{number(result.covered)}</td><td>+{number(result.restored)}</td>
            <td>{result.reachable.map(id => places.get(id)).join(", ") || "None"}</td></tr>)}</tbody></table>
      </div>
    </section>
    <section className="panel inner-panel section-gap" aria-labelledby="relief-communities-heading">
      <div className="panel-heading tight"><div><h2 id="relief-communities-heading">Community access with the selected plan</h2>
        <p aria-live="polite">{outcome.name} · {number(outcome.total - outcome.covered)} modeled residents still outside the target</p></div></div>
      <div className="table-scroll" tabIndex={0} aria-label="Scrollable community relief outcomes">
        <table><thead><tr><th scope="col">Community</th><th scope="col">Without plan</th><th scope="col">With plan</th>
          <th scope="col">Result</th><th scope="col">Modeled residents</th></tr></thead>
          <tbody>{ordered.map(place => <tr key={place.id}><th scope="row">{place.name}</th>
            <td>{careMinutes(place.before)}</td><td>{careMinutes(place.minutes)}</td>
            <td className={place.restored ? "relief-gained" : undefined}>{place.restored ? "Newly within target" :
              place.covered ? "Already within target" : "Outside target"}</td><td>{number(place.residents)}</td></tr>)}</tbody></table>
      </div>
    </section>
  </>;
}

export function BriefPage({ title, analysis, settings, travel, journey, plan, audience, changeAudience, reviewed, dispatched, markReviewed, simulateDispatch }) {
  const [downloaded, setDownloaded] = useState(null);
  const status = dispatched ? "Dispatch simulated at " + dispatched : reviewed ? "Reviewed in this session" : "Draft for review";
  const brief = makeBrief({ settings, analysis, travel, journey, plan, audience, status });
  function download() {
    const url = URL.createObjectURL(new Blob([brief + "\n"], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "monsoon-exercise-brief.txt";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloaded(brief);
  }
  return <>
    <PageHeading title={title} copy="Review the changes, travel option, and proposed relief deployment before exporting a tabletop exercise brief." analysis={analysis} />
    <div className="brief-grid">
      <section className="panel inner-panel">
        <div className="panel-heading tight title-with-icon"><Radio size={18} /><h2>Review &amp; export</h2></div>
        <label htmlFor="audience">Intended review team</label>
        <select id="audience" value={audience} onChange={event => changeAudience(event.target.value)}>
          {audiences.map(name => <option key={name}>{name}</option>)}
        </select>
        <div className="review-state" aria-live="polite"><ShieldCheck size={19} /><div><strong>{status}</strong>
          <p>{reviewed ? "This review applies to the current scenario and selected plan." : "Changes to the scenario, trip, plan, or team require a fresh review."}</p>
        </div></div>
        <div className="brief-actions">
          <button className="button-primary" type="button" disabled={reviewed} onClick={markReviewed}><CircleCheck size={16} />Mark reviewed</button>
          <button className="button-secondary" type="button" disabled={!reviewed || !!dispatched || !plan.results[0].deployments.length} onClick={simulateDispatch}><Clock3 size={16} />Simulate dispatch</button>
          <button className="button-secondary" type="button" disabled={!reviewed} onClick={download}><Download size={16} />Download brief</button>
        </div>
        {reviewed && downloaded === brief && <p className="muted" role="status">Brief downloaded.</p>}
      </section>
      <section className="panel inner-panel brief-paper">
        <div className="panel-heading tight title-with-icon"><FileText size={18} /><h2>Brief preview</h2></div>
        <pre tabIndex={0}>{brief}</pre>
      </section>
    </div>
  </>;
}
