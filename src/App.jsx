import React, { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Activity, Box, CloudRain, FileText, LayoutGrid, LifeBuoy, Radio, Route, Users } from "lucide-react";
import { BriefPage, ImpactPage, OverviewPage, ReliefPage, StreetPage, TimetablePage, TravelPage } from "./pages.jsx";
import { audiences, initialScenario, reliefChoices, scenarioAnalysis, travelChoices } from "./exercise.mjs";
import { readScenarioFile } from "./scenario-file.mjs";
import { MonitorPage } from "./Monitor.jsx";
import { proposedReportSettings, readReports, reportKey, saveReportStore } from "./reports.mjs";

const CityExplorer = lazy(() => import("./CityExplorer.jsx"));
const CoordinationPage = lazy(() => import("./Coordination.jsx").then(module => ({ default: module.CoordinationPage })));

function loadReports() {
  try { const saved = localStorage.getItem(reportKey); return { reports: saved ? readReports(saved, Date.now(), true) : [], error: "" }; }
  catch { return { reports: [], error: "Saved reports could not be read. You can continue in this session and export a copy of new reports." }; }
}

const pages = [
  { id: "overview", label: "Overview", title: "Plan for flood disruptions", icon: LayoutGrid, view: OverviewPage },
  { id: "monitor", label: "Monitor", title: "From reports to response", icon: Radio, view: MonitorPage },
  { id: "coordinate", label: "Team", title: "Coordinate a shared response", icon: Users, view: CoordinationPage },
  { id: "explore", label: "Explore", title: "See the bigger picture", icon: Box, view: CityExplorer },
  { id: "travel", label: "Travel", title: "Compare ways to travel", icon: Route, view: TravelPage },
  { id: "relief", label: "Relief", title: "Plan where to send teams", icon: LifeBuoy, view: ReliefPage },
  { id: "brief", label: "Brief", title: "Prepare an exercise brief", icon: FileText, view: BriefPage }
];
const demoPage = { id: "demo", section: "overview", label: "Guided exercise", view: lazy(() => import("./Walkthrough.jsx")) };
const streetPage = { id: "travel/streets", section: "travel", label: "Street routes", title: "Explore mapped street routes", view: StreetPage };
const timetables = { id: "travel/timetables", section: "travel", label: "Timetables", title: "Compare scheduled transit", view: TimetablePage };
const impact = { id: "overview/impact", section: "overview", label: "What-if", title: "Test what-if changes", view: ImpactPage };

function readPage() {
  return [...pages, demoPage, streetPage, timetables, impact].find(page => "#/" + page.id === window.location.hash) ?? pages[0];
}

// Wait for the route's Suspense boundary to resolve before moving focus.
function RouteFocus() {
  useLayoutEffect(() => { document.getElementById("page-title")?.focus({ preventScroll: true }); }, []);
  return null;
}

export function App() {
  const [page, setPage] = useState(readPage);
  const [settings, setSettings] = useState(initialScenario);
  const [journey, setJourney] = useState({ from: "mara", to: "itpl" });
  const [capacity, setCapacity] = useState(null);
  const [budget, setBudget] = useState(2);
  const [planIndex, setPlanIndex] = useState(0);
  const [audience, setAudience] = useState(audiences[0]);
  const [review, setReview] = useState(null);
  const [dispatchTime, setDispatchTime] = useState(null);
  const [reportStore, setReportStore] = useState(loadReports);

  function changeReports(reports) {
    let error = "";
    try { localStorage.setItem(reportKey, saveReportStore(reports)); }
    catch { error = "Reports are kept in this session, but could not be saved on this device. Export a copy before leaving."; }
    setReportStore({ reports, error });
  }

  function applyReport(report) {
    const now = Date.now();
    const next = proposedReportSettings(settings, report, now);
    resetReview(() => setSettings(next));
    changeReports(reportStore.reports.map(r => r.id === report.id ? { ...r, appliedAt: new Date(now).toISOString() } : r));
  }

  useEffect(() => {
    const navigate = () => {
      setPage(readPage());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => {
    document.title = page.label + " · Monsoon Access Lab";
  }, [page]);

  const analysis = useMemo(() => scenarioAnalysis(settings), [settings]);
  const travel = useMemo(() => travelChoices(analysis, journey.from, journey.to), [analysis, journey]);
  const plans = useMemo(() => reliefChoices(analysis, settings.threshold, budget, capacity), [analysis, settings.threshold, budget, capacity]);
  const plan = plans[planIndex] ?? plans[0];
  const reviewKey = JSON.stringify([settings, journey, budget, planIndex, audience, capacity]);
  const reviewed = review === reviewKey;
  const dispatched = reviewed ? dispatchTime : null;

  function resetReview(change) {
    setReview(null);
    setDispatchTime(null);
    change();
  }

  function loadScenario(source) {
    const next = readScenarioFile(source);
    resetReview(() => {
      setSettings(next.settings);
      setJourney(next.journey);
      setCapacity(next.capacity ?? null);
      setBudget(next.budget);
      setPlanIndex(next.planIndex);
      setAudience(next.audience);
    });
  }

  const Page = page.view;
  return <>
    <a className="skip-link" href="#page-title" onClick={event => {
      event.preventDefault();
      document.getElementById("page-title")?.focus();
    }}>Skip to content</a>
    <header className="topbar">
      <div className="header-inner">
        <a className="brand" href="#/overview"><span className="brand-icon"><CloudRain size={21} /></span><span>Monsoon<span className="brand-space"> Access Lab</span></span></a>
        <nav className="main-nav" aria-label="Main navigation">
          {pages.map(({ id, label, icon: Icon }) =>
            <a key={id} href={"#/" + id} aria-current={id === page.id ? "page" : id === page.section ? "location" : undefined}>
              <Icon size={16} aria-hidden="true" />{label}
            </a>
          )}
        </nav>
        <span className="exercise-pill"><Activity size={14} aria-hidden="true" /> Planning exercise</span>
      </div>
    </header>
    <main className="workspace" id="content">
      <Suspense fallback={<p className="feedback" role="status">Loading workspace…</p>}><RouteFocus key={page.id} /><Page key={page.id}
        title={page.title} settings={settings} analysis={analysis}
        updateSettings={change => resetReview(() => setSettings(change))}
        journey={journey} travel={travel} updateJourney={change => resetReview(() => setJourney(change))}
        budget={budget} changeBudget={value => resetReview(() => { setBudget(value); setPlanIndex(0); })}
        capacity={capacity} changeCapacity={value => resetReview(() => {
          setCapacity(value);
          if (!value && budget === 0) setBudget(1);
          setPlanIndex(0);
        })}
        plans={plans} plan={plan} planIndex={plans.indexOf(plan)}
        selectPlan={value => resetReview(() => setPlanIndex(value))}
        audience={audience} changeAudience={value => resetReview(() => setAudience(value))}
        reviewed={reviewed} dispatched={dispatched}
        loadScenario={loadScenario}
        reports={reportStore.reports} reportStorageError={reportStore.error} changeReports={changeReports} applyReport={applyReport}
        markReviewed={() => { setReview(reviewKey); setDispatchTime(null); }}
        simulateDispatch={() => {
          if (reviewed && !dispatched && plan.results[0].deployments.length) setDispatchTime(new Date().toISOString());
        }}
      /></Suspense>
    </main>
    <footer className="footer">
      <span>Monsoon Access Lab</span>
      <span>Road closures and decisions are for planning exercises.</span>
      <a href="https://github.com/DarshanKumarGP/monsoon-access-lab/blob/main/SOURCES.md">Sources &amp; methods</a>
    </footer>
  </>;
}
