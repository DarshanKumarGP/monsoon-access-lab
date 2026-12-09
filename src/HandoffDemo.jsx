import React, { useState } from "react";
import { initialScenario, evaluateAccess, whole } from "./exercise.mjs";
import { demoReports, reviewReport, reportPreview } from "./reports.mjs";

export function HandoffDemo() {
  const [step, setStep] = useState(0);
  const [report, setReport] = useState(null);
  const [settings, setSettings] = useState(initialScenario);
  // Freeze exercise time at submission so a paused walkthrough can be resumed.
  const exerciseTime = report ? Date.parse(report.observedAt) : null;
  const preview = step === 2 ? reportPreview(settings, report, exerciseTime) : null;
  const covered = evaluateAccess(settings).coverage.covered;

  function advance() {
    if (step === 0) setReport(demoReports()[0]);
    if (step === 1) setReport(reviewReport(report, "Checked the exercise inspection note.", exerciseTime));
    if (step === 2) setSettings(preview.next);
    if (step === 3) {
      setSettings(initialScenario());
      setReport(null);
    }
    setStep((step + 1) % 4);
  }

  const actions = ["Submit example report", "Review example report", "Apply example reopening", "Restart walkthrough"];
  return <section className="panel team-welcome" aria-labelledby="handoff-heading">
    <span className="eyebrow">LOCAL WALKTHROUGH</span>
    <h2 id="handoff-heading">Rehearse a team handoff</h2>
    <p>Try the three roles in a private example. A field team reports that Marathahalli Underpass has reopened.</p>
    <div className="report-impact" aria-live="polite">
      <h3>{["Reporter", "Reviewer", "Coordinator", "Handoff complete"][step]}</h3>
      <p>{["Submit the sample inspection note for a second person to check.",
        "Check the reporter’s inspection note and record the review.",
        "Compare the modeled effect before changing the exercise.",
        "The reopening is applied to this walkthrough."][step]}</p>
      {report && <p>{report.note}</p>}
      {preview && <strong>+{whole.format(preview.careChange)} residents would regain access</strong>}
      <p>{whole.format(covered)} modeled residents within 15 minutes of care.</p>
    </div>
    <button className="button-primary" onClick={advance}>{actions[step]}</button>
  </section>;
}
