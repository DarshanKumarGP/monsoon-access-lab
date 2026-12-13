import React, { useEffect, useMemo, useState } from "react";
import { Download, ExternalLink, FileCheck2, Plus, Radio, ShieldCheck } from "lucide-react";
import { formatDispatchTime, whole } from "./exercise.mjs";
import { createReport, demoReports, isReportStale, readReports, reportAssets, reportFileLimit, reportLimit, reportPreview, reportSources, reviewReport, serializeReports } from "./reports.mjs";
import { WeatherCard } from "./WeatherCard.jsx";

const observationTime = time => new Date(time + 19800000).toISOString().slice(0, 16);
const assets = new Map(reportAssets.map(a => [a.id, a]));

function ReportCard({ report, settings, now, updateReport, applyReport }) {
  const [reviewNote, setReviewNote] = useState("");
  const [message, setMessage] = useState("");
  const asset = assets.get(report.assetId);
  const stale = isReportStale(report, now);
  const preview = useMemo(() => report.status === "reviewed" && !stale ? reportPreview(settings, report, now) : null, [settings, report, stale, now]);
  function review() {
    try { updateReport(reviewReport(report, reviewNote)); setMessage(""); }
    catch (error) { setMessage(error.message); }
  }
  return <article className="report-card">
    <div className="report-title"><div><span className="eyebrow">{asset.kind} · {report.source}</span><h3>{asset.name}</h3></div><span className={"status-tag " + (stale ? "status-amber" : "")}>{report.status === "dismissed" ? "Dismissed" : stale ? "Needs new observation" : report.status === "reviewed" ? "Locally reviewed" : "Needs review"}</span></div>
    <p className={report.condition === "blocked" ? "warning-text" : "positive-text"}>{report.condition === "blocked" ? "Reported unavailable" : "Reported available again"}</p>
    <p className="report-note">{report.note}</p><p className="source-note">Observed {formatDispatchTime(report.observedAt)} · expires for application after 6 hours</p>
    {report.appliedAt && <p className="source-note">Last applied {formatDispatchTime(report.appliedAt)}. The current scenario may have changed since then.</p>}
    {report.status === "pending" && !stale && <div className="report-review"><label htmlFor={"review-" + report.id}>What did you check?</label><input id={"review-" + report.id} maxLength={300} value={reviewNote} onChange={e => setReviewNote(e.target.value)} placeholder="Record the basis for this exercise decision" /><button className="button-secondary" type="button" onClick={review} disabled={!reviewNote.trim()}><FileCheck2 size={16} />Mark locally reviewed</button></div>}
    {report.status === "reviewed" && <p className="source-note">Review note: {report.reviewNote}</p>}
    {preview && <div className="report-impact"><span className="eyebrow">Effect on the current exercise</span><strong>{preview.careChange > 0 ? "+" : ""}{whole.format(preview.careChange)} residents within reach of care</strong><p>{preview.changed ? "Change in disconnected modeled road trips: " + preview.tripsChange + "." : "This condition already matches the current exercise."}</p>
      {preview.communities.length > 0 && <p>{preview.communities.map(p => p.name).join(", ")}</p>}
      <button type="button" className="button-primary" disabled={!preview.changed} onClick={() => {
        try { applyReport(report); setMessage("Applied to the exercise. Travel, relief and briefs now use this change."); }
        catch (error) { setMessage(error.message); }
      }}>Apply to exercise</button>
    </div>}
    {report.status !== "dismissed" && <button className="text-button" type="button" onClick={() => updateReport({ ...report, status: "dismissed" })}>Dismiss report</button>}
    {message && <p className="feedback" role="status">{message}</p>}
  </article>;
}

export function MonitorPage({ title, settings, reports, changeReports, reportStorageError, applyReport }) {
  const [now, setNow] = useState(Date.now);
  const [filter, setFilter] = useState("active");
  const [message, setMessage] = useState("");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(() => ({ assetId: "mara-kund", condition: "blocked", source: reportSources[0], observedAt: observationTime(Date.now()), note: "" }));
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
  const pending = reports.filter(r => r.status === "pending").length;
  const visible = reports.filter(r => filter === "all" || (filter === "pending" ? r.status === "pending" : r.status !== "dismissed"));
  function add(event) {
    event.preventDefault();
    try {
      if (reports.length >= reportLimit) throw new Error("The local register holds at most 100 reports.");
      const value = createReport({ ...form, observedAt: new Date(form.observedAt + ":00+05:30").toISOString() });
      changeReports([value, ...reports]); setAdding(false); setForm({ ...form, note: "" }); setMessage("Report added for local review. The exercise has not changed.");
    } catch (error) { setMessage(error.message); }
  }
  async function importFile(event) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    try {
      if (file.size > reportFileLimit) throw new Error("Choose a report file smaller than 512 KB.");
      const incoming = readReports(await file.text());
      const ids = new Set(reports.map(r => r.id));
      const fresh = incoming.filter(r => !ids.has(r.id));
      if (fresh.length + reports.length > reportLimit) throw new Error("Import would exceed the 100-report limit.");
      changeReports([...fresh, ...reports]); setMessage(fresh.length + " reports imported as pending. Existing IDs were skipped. Review imported reports before applying them.");
    } catch (error) { setMessage(error.message); }
  }
  function exportFile() {
    const url = URL.createObjectURL(new Blob([serializeReports(reports)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = "monsoon-report-register.json"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <>
    <div className="page-heading"><div><div className="overline">EAST BENGALURU / INFORMATION DESK</div><h1 id="page-title" tabIndex={-1}>{title}</h1><p>Check the context. Review a report. Understand its effect before changing the plan.</p></div><span className="status-tag"><Radio size={14} /> {pending} awaiting review</span></div>
    <div className="monitor-top"><WeatherCard now={now} /><aside className="panel official-panel"><span className="feature-icon"><ShieldCheck size={26} /></span><span className="eyebrow">Official information</span><h2>Start with a trusted source</h2><p>Check current warnings and local instructions before interpreting an exercise.</p><a className="official-link" href="https://sachet.ndma.gov.in/" target="_blank" rel="noreferrer"><span><strong>NDMA SACHET</strong><small>National disaster alerts</small></span><ExternalLink size={17} /></a><a className="official-link" href="https://mausam.imd.gov.in/" target="_blank" rel="noreferrer"><span><strong>India Meteorological Department</strong><small>Official weather information</small></span><ExternalLink size={17} /></a><div className="context-note"><h3>From information to a decision</h3><p>Add an observation below, record your review, then inspect the calculated impact. Applying it updates the same exercise used by Travel, Relief and Brief.</p></div></aside></div>
    <section className="panel report-register" aria-labelledby="reports-heading"><div className="register-heading"><div><span className="eyebrow">YOUR LOCAL WORKSPACE</span><h2 id="reports-heading">Disruption reports</h2><p>Saved on this device. Local review is an exercise decision, not independent verification.</p></div><button className="button-primary" type="button" aria-expanded={adding} onClick={() => { setAdding(!adding); setForm(f => ({ ...f, observedAt: observationTime(Date.now()) })); }}><Plus size={16} />{adding ? "Close form" : "Add report"}</button></div>
      <div className="register-toolbar"><div className="segmented" role="group" aria-label="Filter reports">{[["active", "Active"], ["pending", "Needs review"], ["all", "All"]].map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</div><div className="brief-actions"><button className="text-button" type="button" disabled={!reports.length} onClick={exportFile}><Download size={14} /> Export reports</button><label className="report-import">Import reports<input aria-label="Import reports" type="file" accept=".json,application/json" onChange={importFile} /></label></div></div>
      {adding && <form className="report-form" onSubmit={add}><div className="input-pair"><div><label htmlFor="report-asset">Road or care site</label><select id="report-asset" value={form.assetId} onChange={e => setForm({ ...form, assetId: e.target.value })}>{reportAssets.map(a => <option value={a.id} key={a.id}>{a.name}</option>)}</select></div><div><label htmlFor="report-condition">Reported condition</label><select id="report-condition" value={form.condition} onChange={e => setForm({ ...form, condition: e.target.value })}><option value="blocked">Unavailable</option><option value="restored">Available again</option></select></div></div><div className="input-pair"><div><label htmlFor="report-source">Source type</label><select id="report-source" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })}>{reportSources.map(s => <option key={s}>{s}</option>)}</select></div><div><label htmlFor="report-time">Observed at (IST)</label><input id="report-time" type="datetime-local" required value={form.observedAt} onChange={e => setForm({ ...form, observedAt: e.target.value })} /></div></div><label htmlFor="report-note">Observation</label><textarea id="report-note" maxLength={500} required rows={3} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="Describe the disruption and source. Leave out names, phone numbers and private information." /><button type="submit" className="button-primary">Save for review</button></form>}
      {reportStorageError && <p className="feedback warning-text" role="status">{reportStorageError}</p>}
      {message && <p className="feedback" role="status">{message}</p>}
      {visible.length ? <div className="report-grid">{visible.map(r => <ReportCard key={r.id} report={r} now={Math.max(now, Date.now())} settings={settings} applyReport={applyReport} updateReport={updated => changeReports(reports.map(item => item.id === updated.id ? updated : item))} />)}</div> : <div className="empty-register"><FileCheck2 size={34} strokeWidth={1.3} /><h3>{reports.length ? "No reports in this view" : "Turn an observation into a plan"}</h3><p>{reports.length ? "Choose another filter to see your register." : "Add a report or try two clearly labeled examples to explore the review workflow."}</p>{!reports.length && <button className="button-secondary" type="button" onClick={() => { changeReports(demoReports()); setMessage("Two demo reports added. These are exercise examples, not current incidents."); }}>Try demo reports</button>}</div>}
      <p className="source-note">Reports persist locally; the exercise starts from its preset after reload. Save exercise inputs from Brief when you need to resume a plan. Imported reports require a fresh review. Dismissing a report does not undo an applied change.</p>
    </section>
  </>;
}
