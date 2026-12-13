import React, { useState } from "react";
import { Activity, BusFront, CarFront, CircleCheck, Clock3, CloudRain, Download, FileText, Footprints, GitCompareArrows, HeartPulse, Layers3, Radio, Route, ShieldCheck, TrainFront, TriangleAlert } from "lucide-react";
import { pilot } from "../site/data/east-bengaluru.mjs";
import { CapacityControls, CapacityDetails } from "./CapacityPanel.jsx";
import { MapPanel } from "./MapPanel.jsx";
const StreetPilot = React.lazy(() => import("./StreetPilot.jsx").then(module => ({ default: module.StreetPilot })));
const Timetable = React.lazy(() => import("./Timetable.jsx").then(module => ({ default: module.Timetable })));
import { defaults } from "./capacity.mjs";
import { Impact } from "./Impact.jsx";
import { TripDetails } from "./TripDetails.jsx";
import { audiences, careMinutes, compareCareTimes, exerciseLimits, formatDispatchTime, initialScenario, makeAlert, makeBrief, minutes, places, whole } from "./exercise.mjs";
import { maxScenarioFileSize, serializeScenario } from "./scenario-file.mjs";

const number = value => whole.format(value);
const primaryRoads = new Set(pilot.scenarios.at(-1).closed);
const modeIcons = { drive: CarFront, bus: BusFront, metro: TrainFront, walk: Footprints };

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
    <Range id="threshold" label="Time to reach care" value={settings.threshold} {...exerciseLimits.threshold} unit=" min"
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
    <div className="start-strip"><div><span className="eyebrow">FIRST VISIT?</span><strong>Follow one flood scenario through four decisions.</strong></div><a href="#/demo" className="tour-link">Start guided exercise</a><a href="#/monitor"><Radio size={17} />Review reports</a><a href="#/explore"><Layers3 size={17} />Explore the city</a></div>
    <a className="button-secondary timetable-link" href="#/overview/impact"><GitCompareArrows size={16} aria-hidden="true" />Test what-if changes</a>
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

export function ImpactPage({ title, analysis, settings, updateSettings }) {
  return <>
    <PageHeading title={title} copy="Compare recovery options or test how another disruption would affect this exercise." analysis={analysis} />
    <a className="timetable-back" href="#/overview">Back to overview</a>
    <Impact settings={settings} analysis={analysis} updateSettings={updateSettings} />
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
    <nav className="travel-tools" aria-label="Travel tools">
      <a className="button-secondary" href="#/travel/streets"><Route size={16} aria-hidden="true" />Explore mapped street routes</a>
      <a className="button-secondary" href="#/travel/timetables"><TrainFront size={16} aria-hidden="true" />Compare scheduled bus and metro</a>
    </nav>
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
            <b>{path ? careMinutes(path.minutes) : "—"}</b>
          </button>;
        })}</div>
        <p className="muted">Road is a shared estimate for cars, cabs, autos and motorbikes. Walk uses open links in the exercise network.</p>
        <Range id="shift" label="Eligible trips switching to transit" value={settings.shift} {...exerciseLimits.shift} unit="%"
          onChange={shift => updateSettings(previous => ({ ...previous, shift }))} />
      </section>
    </div>
    <div className="stats travel-stats" aria-live="polite">
      <Stat icon={Activity} tone="amber" title="Heavy roads before switch" value={number(analysis.heavyBeforeShift)} help="Within this closure scenario" />
      <Stat icon={GitCompareArrows} tone="mint" title="Heavy roads after switch" value={number(analysis.heavy.length)} help="At least 85% modeled capacity" />
      <Stat icon={TrainFront} tone="blue" title="Modeled trips moved to transit" value={number(analysis.disruption.diverted)} help="Assumes enough transit capacity" />
    </div>
    <TripDetails analysis={analysis} travel={travel} journey={journey} active={active} />
    <React.Suspense fallback={<p>Loading street routes…</p>}><StreetPilot /></React.Suspense>
  </>;
}

export function StreetPage({title}) {
  return <>
    <PageHeading title={title} copy="Compare a street trip before and after a closure in Marathahalli or Hoodi." />
    <a className="timetable-back" href="#/travel">Back to travel exercise</a>
    <React.Suspense fallback={<p>Loading street routes…</p>}><StreetPilot /></React.Suspense>
  </>;
}

export function TimetablePage({ title }) {
  return <>
    <PageHeading title={title} copy="Choose a date and time to compare sampled bus and metro departures. Test what happens if bus boarding is suspended." />
    <a className="timetable-back" href="#/travel">Back to travel exercise</a>
    <Timetable />
  </>;
}

export function ReliefPage({ title, settings, analysis, budget, changeBudget, capacity, changeCapacity, plans, plan, planIndex, selectPlan }) {
  const [inspection, setInspection] = useState(0);
  const outcome = plan.results[inspection];
  const requestRows = new Map(outcome.allocation?.rows.map(row => [row.id, row]));
  const mapAnalysis = { ...analysis, disruption: analysis.incidents[inspection].model };
  const ordered = [...outcome.communities].sort((a, b) =>
    Number(b.restored) - Number(a.restored) || Number(a.covered) - Number(b.covered) || a.name.localeCompare(b.name));
  return <>
    <PageHeading title={title} copy="Compare outreach sites across two flood scenarios. Inspect either case on the map. The brief uses the active scenario." analysis={analysis} />
    <CapacityControls {...{ capacity, changeCapacity, budget, changeBudget, outcome }} threshold={settings.threshold} sites={plan.sites} />
    <div className="map-workspace">
      <MapPanel analysis={mapAnalysis} layer="relief" relief={outcome} />
      <section className="panel inner-panel">
        <div className="panel-heading tight title-with-icon"><HeartPulse size={18} /><h2>Compare relief plans</h2></div>
        {capacity ? <p className="muted">Plans favor the most requests served in the worst case, then the best average, then fewer teams. The map shows geographic reach.</p> : <>
        <label htmlFor="budget">Available teams</label>
        <select id="budget" value={budget} onChange={event => changeBudget(+event.target.value)}><option value="1">1 team</option><option value="2">2 teams</option></select>
        <p className="muted">Plans favor reaching more people in the worst scenario. These counts measure proximity only.</p>
        <button type="button" className="button-secondary wide-button" onClick={() => changeCapacity(defaults)}>Check team slots and kits</button></>}
        <div className="relief-list" aria-live="polite">{plans.map((option, index) => <button type="button" key={option.sites.join(",")} className="relief-choice"
          aria-pressed={planIndex === index} onClick={() => selectPlan(index)}>
          <span>{index === 0 ? "Recommended plan" : "Alternative plan"}</span>
          <strong>{option.sites.map(id => places.get(id)).join(" + ") || "Existing care sites"}</strong>
          {capacity ? <small>{option.worstServed} served in worst case · {option.averageServed} on average</small> :
            <small>{number(option.worstCovered)} within reach in worst case · {number(option.averageCovered)} on average</small>}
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
    {capacity && <CapacityDetails outcome={outcome} plan={plan} />}
    <section className="panel inner-panel section-gap">
      <div className="panel-heading tight"><div><h2>{capacity ? "Geographic reach of selected sites" : "How the selected plan performs"}</h2><p>Modeled residents within {settings.threshold} minutes of care. Each community is counted once.</p></div></div>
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
          <th scope="col">Result</th><th scope="col">Modeled residents</th>
          {capacity && <><th scope="col">Served / requests</th><th scope="col">Unmet</th></>}</tr></thead>
          <tbody>{ordered.map(place => <tr key={place.id}><th scope="row">{place.name}</th>
            <td>{careMinutes(place.before)}</td><td>{careMinutes(place.minutes)}</td>
            <td className={place.restored ? "relief-gained" : undefined}>{place.restored ? "Newly within target" :
              place.covered ? "Already within target" : "Outside target"}</td><td>{number(place.residents)}</td>
            {capacity && <><td>{requestRows.get(place.id).served} / {requestRows.get(place.id).requests}</td>
              <td>{requestRows.get(place.id).unmet}</td></>}</tr>)}</tbody></table>
      </div>
    </section>
  </>;
}

function downloadFile(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ScenarioHandoff({ snapshot, loadScenario }) {
  const [notice, setNotice] = useState(null);
  const [reading, setReading] = useState(false);
  async function load(event) {
    const input = event.currentTarget;
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    if (file.size > maxScenarioFileSize) {
      setNotice({ error: true, text: "Choose a scenario file smaller than 16 KB." });
      return;
    }
    setReading(true);
    setNotice(null);
    try {
      loadScenario(await file.text());
      setNotice({ text: "Scenario loaded. The alert and brief are ready for a fresh review." });
    } catch (error) {
      setNotice({ error: true, text: error.message });
    } finally {
      setReading(false);
    }
  }
  return <section className="panel inner-panel section-gap" aria-labelledby="handoff-heading">
    <div className="panel-heading tight"><div><h2 id="handoff-heading">Save or reopen this exercise</h2>
      <p>A scenario file carries the closures, trip, team budget, capacity assumptions when enabled, and selected relief plan. Loading a file replaces the active exercise and starts a fresh review.</p></div></div>
    <div className="handoff-actions">
      <button className="button-secondary" type="button" onClick={() => {
        downloadFile("monsoon-exercise-scenario.json", "application/json", snapshot);
        setNotice({ text: "Scenario file downloaded." });
      }}><Download size={16} />Save scenario file</button>
      <div><label htmlFor="load-scenario">Load scenario file</label>
        <input type="file" id="load-scenario" accept=".json,application/json" disabled={reading} onChange={load} /></div>
    </div>
    {notice && <p className={"muted" + (notice.error ? " warning-text" : "")} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
  </section>;
}

export function BriefPage({ title, analysis, settings, travel, journey, plan, budget, changeCapacity, audience, changeAudience, reviewed,
  dispatched, markReviewed, simulateDispatch, loadScenario }) {
  const [preview, setPreview] = useState("brief");
  const [downloaded, setDownloaded] = useState(null);
  const reviewStatus = reviewed ? "Reviewed in this session" : "Draft for review";
  const status = dispatched ? "Dispatch simulated at " + formatDispatchTime(dispatched) : reviewStatus;
  const details = { settings, analysis, travel, journey, plan, audience };
  const brief = makeBrief({ ...details, status });
  const alert = makeAlert({ ...details, status: reviewStatus });
  const isAlert = preview === "alert";
  const activePreview = isAlert ? alert : brief;
  const exportLabel = isAlert ? "Download alert" : "Download brief";
  const snapshot = serializeScenario({ settings, journey, budget, plan, audience });
  return <>
    <PageHeading title={title} copy="Review an exercise alert and a dispatch brief for the selected scenario." analysis={analysis} />
    <div className="brief-goal">
      {plan.capacity ? <><span><strong>Response capacity</strong> · {plan.results[0].allocation.served} of {plan.results[0].allocation.total} requests served in the active scenario</span>
        <a href="#/relief">Edit capacity</a></> : <>
        <span><strong>Geographic reach only</strong> · This plan counts residents near care. Team slots and kits have not been checked.</span>
        <button type="button" className="button-secondary" onClick={() => {
          changeCapacity(defaults);
          window.location.hash = "#/relief";
        }}>{reviewed ? "Start new capacity draft" : "Plan with slots and kits"}</button></>}
    </div>
    <div className="brief-grid">
      <section className="panel inner-panel">
        <div className="panel-heading tight title-with-icon"><Radio size={18} /><h2>Review &amp; export</h2></div>
        <label htmlFor="audience">Intended review team</label>
        <select id="audience" value={audience} onChange={event => changeAudience(event.target.value)}>
          {audiences.map(name => <option key={name}>{name}</option>)}
        </select>
        <div className="review-state" aria-live="polite"><ShieldCheck size={19} /><div><strong>{status}</strong>
          <p>{reviewed ? "This review applies to both previews for the current exercise." : "Review both previews to enable their downloads."}</p>
        </div></div>
        <div className="brief-actions">
          <button className="button-primary" type="button" disabled={reviewed} onClick={markReviewed}><CircleCheck size={16} />Mark reviewed</button>
          <button className="button-secondary" type="button" disabled={!reviewed || !!dispatched || !plan.results[0].deployments.length} onClick={simulateDispatch}><Clock3 size={16} />Simulate dispatch</button>
          <button className="button-secondary" type="button" disabled={!reviewed} onClick={() => {
            downloadFile(isAlert ? "monsoon-exercise-alert.txt" : "monsoon-exercise-brief.txt", "text/plain;charset=utf-8", activePreview + "\n");
            setDownloaded(activePreview);
          }}><Download size={16} />{exportLabel}</button>
        </div>
        {reviewed && downloaded === activePreview && <p className="muted" role="status">{isAlert ? "Alert" : "Brief"} downloaded.</p>}
      </section>
      <section className="panel inner-panel brief-paper">
        <div className="panel-heading tight title-with-icon"><FileText size={18} /><h2>Preview</h2></div>
        <div className="brief-actions brief-preview-switch" role="group" aria-label="Choose document to preview">
          <button className="button-secondary" type="button" aria-pressed={!isAlert} onClick={() => setPreview("brief")}>Dispatch brief</button>
          <button className="button-secondary" type="button" aria-pressed={isAlert} onClick={() => setPreview("alert")}>Exercise alert</button>
        </div>
        <pre tabIndex={0} aria-label={isAlert ? "Exercise alert preview" : "Dispatch brief preview"}>{activePreview}</pre>
      </section>
    </div>
    <ScenarioHandoff snapshot={snapshot} loadScenario={loadScenario} />
  </>;
}
