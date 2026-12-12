import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { MapPanel } from "./MapPanel.jsx";
import { initialScenario, scenarioAnalysis, normalTravelChoices, travelChoices, reliefChoices, places, careMinutes, whole } from "./exercise.mjs";
import { compareImpacts, rankImpacts } from "./impact.mjs";
import { defaults } from "./capacity.mjs";

const chapters = ["Care access", "Travel", "Supplies", "Recovery"];
const questions = ["Who loses access to care?", "Can the metro help?", "Would more kits help?", "Which road should reopen first?"];

// Keep every action local to this rehearsal, including changes to the map.
function exercise() {
  const settings = initialScenario();
  const analysis = scenarioAnalysis(settings);
  const { cases } = compareImpacts(settings, analysis, "recovery");
  const best = rankImpacts(cases, "recovery", "care")[0];
  const trip = travelChoices(analysis, "mara", "itpl");
  const normal = normalTravelChoices("mara", "itpl");
  return { settings, analysis, best, recovered: scenarioAnalysis(best.next), trip, normal };
}

export default function Walkthrough() {
  const [step, setStep] = useState(0);
  const [metro, setMetro] = useState(false);
  const [kits, setKits] = useState(defaults.kits);
  const [open, setOpen] = useState(false);
  const { settings, analysis, best, recovered, trip, normal } = useMemo(exercise, []);
  const plan = useMemo(() => reliefChoices(analysis, settings.threshold, 2, { ...defaults, kits })[0], [analysis, settings, kits]);
  const result = plan.results[0];
  const { allocation } = result;
  const heading = useRef(null);
  useEffect(() => {
    heading.current.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);
  const view = step === 3 && open ? recovered : analysis;
  const road = trip.routes.find(route => route.id === "drive").path;
  const train = trip.routes.find(route => route.id === "metro").path;
  const format = whole.format;
  return <div className="walkthrough">
    <div className="tour-top">
      <span className="overline">EAST BENGALURU / GUIDED EXERCISE</span>
      <a href="#/overview">Back to my exercise</a>
    </div>
    <h1 id="page-title" ref={heading} tabIndex={-1}>{questions[step]}</h1>
    <p className="tour-hint">Explore a simulated monsoon disruption. Your own settings and brief stay unchanged.</p>
    <nav className="chapters" aria-label="Walkthrough steps">{chapters.map((name, index) =>
      <button type="button" key={name} onClick={() => setStep(index)} aria-current={step === index ? "step" : undefined}>
        <span>0{index + 1}</span> {name}
      </button>)}</nav>
    <div className="tour-body">
      <section className="panel tour-card" aria-label="Exercise decision">
        <div className="overline">STEP {step + 1} OF 4</div>
        {step === 0 && <>
          <strong>{format(analysis.lost)}</strong>
          <h2>residents lose nearby care</h2>
          <p>Three roads close. Residents of {analysis.communities.filter(c => c.lost).map(c => c.name).join(" and ")} can no longer reach a care site in {settings.threshold} minutes.</p>
          <dl><div><dt>Normally in reach</dt><dd>{format(analysis.baseCoverage.covered)}</dd></div>
            <div><dt>After closures</dt><dd>{format(analysis.coverage.covered)}</dd></div></dl>
          <p>Look for amber points on the map. Select a point to inspect the modeled travel time.</p>
        </>}
        {step === 1 && <>
          <strong aria-live="polite">{careMinutes(metro ? train.minutes : road.minutes)}</strong>
          <h2>{metro ? "By metro" : "By road"} to ITPL</h2>
          <p>The usual route from Marathahalli crosses a closed underpass. The metro trip includes walking and waiting.</p>
          <dl><div><dt>Road before closure</dt><dd>{careMinutes(normal.routes.find(r => r.id === "drive").path.minutes)}</dd></div>
            <div><dt>Road detour</dt><dd>{careMinutes(road.minutes)}</dd></div>
            <div><dt>Metro trip</dt><dd>{careMinutes(train.minutes)}</dd></div></dl>
          <button type="button" className="button-secondary" onClick={() => setMetro(!metro)}>{metro ? "Show road detour" : "Show metro route"}</button>
        </>}
        {step === 2 && <>
          <strong aria-live="polite">{allocation.served} / {allocation.total}</strong>
          <h2>requests served in one shift</h2>
          <p>Two outreach teams at {plan.sites.map(id => places.get(id)).join(" and ")} share the kit supply. Each outreach request needs a slot and one kit.</p>
          <label htmlFor="tour-kits">Shared outreach kits</label>
          <select id="tour-kits" value={kits} onChange={event => setKits(Number(event.target.value))}>
            {[150, 175, 200].map(n => <option key={n}>{n}</option>)}
          </select>
          <dl><div><dt>Clinics alone</dt><dd>{result.baselineServed}</dd></div>
            <div><dt>Unmet requests</dt><dd>{allocation.unmet}</dd></div></dl>
          <p>{allocation.extraKitGain ? "25 more kits could serve " + allocation.extraKitGain + " more requests." : "Extra kits alone cannot serve more requests at these sites."}</p>
        </>}
        {step === 3 && <>
          <strong aria-live="polite">{format(view.coverage.covered)}</strong>
          <h2>residents within reach</h2>
          <p>Compare single road reopenings by how many people regain access to care. The best result in this exercise comes from one underpass.</p>
          <button type="button" className="button-secondary" onClick={() => setOpen(!open)}>{open ? "Restore original closures" : best.label}</button>
          <p role="status">{open ? format(best.careChange) + " residents regain access. Confirm real conditions with authorities before acting." : "Try reopening the underpass in this simulation."}</p>
        </>}
        <div className="tour-actions">
          {step > 0 && <button className="text-button" type="button" onClick={() => setStep(step - 1)}><ArrowLeft size={16}/>Back</button>}
          {step < 3 ? <button className="button-primary" type="button" onClick={() => setStep(step + 1)}>Next · {chapters[step + 1]} <ArrowRight size={16}/></button> :
            <button className="button-primary" type="button" onClick={() => {
              setMetro(false); setOpen(false); setKits(defaults.kits); setStep(0);
            }}><RotateCcw size={16}/>Restart tour</button>}
        </div>
      </section>
      <MapPanel key={step} analysis={view} layer={step === 1 ? "traffic" : step === 2 ? "relief" : "access"}
        shownRoute={step === 1 ? (metro ? train : road) : undefined} relief={step === 2 ? result : undefined} />
    </div>
    <div className="tour-top tour-end"><span>All figures are exercise estimates. No action is sent to responders.</span>
      {import.meta.env.MODE !== "offline" && <a href="./walkthrough.mp4" target="_blank" rel="noreferrer">Watch the captioned demo</a>}
    </div>
  </div>;
}
