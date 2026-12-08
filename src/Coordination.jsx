import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCheck, ClipboardList, History, LockKeyhole, RefreshCw, Send, ShieldCheck, Users } from "lucide-react";
import { createTeamRepository } from "./coordination-client.mjs";
import { canReview, canCoordinate, roles } from "./coordination-model.mjs";
import { reportAssets, reportSources, reportPreview, isReportStale } from "./reports.mjs";
import { evaluateAccess, formatDispatchTime, namedClosures, whole } from "./exercise.mjs";

const guide = "https://github.com/DarshanKumarGP/monsoon-access-lab/blob/main/COORDINATION.md";
const assets = new Map(reportAssets.map(a => [a.id, a]));
const localTime = () => new Date(Date.now() + 19800000).toISOString().slice(0, 16);
const actionNames = { "report.submitted": "Submitted a report", "report.reviewed": "Reviewed a report", "report.dismissed": "Dismissed a report", "report.applied": "Applied a report to the team scenario", "scenario.published": "Published a scenario", "account.created": "Created an account", "account.disabled": "Disabled an account", "account.password-changed": "Changed a password", "account.password-reset": "Reset a password", "session.started": "Signed in", "session.ended": "Signed out", "database.restored": "Restored a backup" };

function TeamReport({ report, scenario, user, busy, run, now }) {
  const [reason, setReason] = useState("");
  const stale = isReportStale(report, now);
  const preview = useMemo(() => report.status === "reviewed" && !stale && !report.appliedAt ? reportPreview(scenario.settings, report, now) : null, [report, scenario, stale, now]);
  const reviewable = canReview(user.role) && report.status === "pending" && !stale && report.author !== user.username;
  return <article className="report-card team-report">
    <div className="report-title"><div><span className="eyebrow">{report.source} · revision {report.revision}</span><h3>{assets.get(report.assetId)?.name}</h3></div><span className="status-tag">{report.appliedAt ? "Applied" : report.status === "dismissed" ? "Dismissed" : stale ? "Expired" : report.status === "reviewed" ? "Reviewed" : "Needs review"}</span></div>
    <p className={report.condition === "blocked" ? "warning-text" : "positive-text"}>{report.condition === "blocked" ? "Reported unavailable" : "Reported available again"}</p><p className="report-note">{report.note}</p>
    <p className="source-note">Submitted by {report.author} · observed {formatDispatchTime(report.observedAt)}</p>
    {report.reviewer && <p className="source-note">Reviewed by {report.reviewer}: {report.reviewNote}</p>}
    {report.appliedAt && <p className="source-note">Applied by {report.appliedBy} · {formatDispatchTime(report.appliedAt)}. Later decisions may change the scenario.</p>}
    {report.dismissalNote && <p className="source-note">Dismissal: {report.dismissalNote}</p>}
    {!report.appliedAt && report.status !== "dismissed" && canReview(user.role) && <div className="report-review"><label htmlFor={"team-note-" + report.id}>Decision note</label><input id={"team-note-" + report.id} value={reason} maxLength={300} onChange={e => setReason(e.target.value)} />
      <div className="brief-actions">{reviewable && <button disabled={busy || !reason.trim()} className="button-secondary" onClick={() => run("reports/" + report.id + "/decide", { revision: report.revision, action: "review", note: reason }, "Review recorded. A coordinator can now apply the report.")}>Review report</button>}
        <button className="text-button" disabled={busy || !reason.trim()} onClick={() => run("reports/" + report.id + "/decide", { revision: report.revision, action: "dismiss", note: reason }, "Report dismissed. The team scenario has not changed.")}>Dismiss report</button></div>
      {report.author === user.username && report.status === "pending" && <p className="source-note">Another team member must review your report.</p>}
    </div>}
    {stale && !report.appliedAt && <p className="source-note">A new observation is needed after six hours.</p>}
    {preview && <div className="report-impact"><span className="eyebrow">Effect on team scenario · revision {scenario.revision}</span><strong>{preview.careChange > 0 ? "+" : ""}{whole.format(preview.careChange)} residents within reach of care</strong><p>{preview.changed ? "Modeled change if a coordinator applies this report." : "This condition already matches the team scenario."}</p>
      {canCoordinate(user.role) ? <button className="button-primary" disabled={busy || !preview.changed} onClick={() => run("reports/" + report.id + "/apply", { revision: report.revision, scenarioRevision: scenario.revision }, "Applied to the team scenario. Load it below to update your planning pages.")}>Apply to team scenario</button> : <p className="source-note">A coordinator or admin can apply this report.</p>}
    </div>}
  </article>;
}

export function CoordinationPage({ title, settings, updateSettings }) {
  const [repository] = useState(createTeamRepository);
  const [connection, setConnection] = useState("checking"), [user, setUser] = useState(null), [snapshot, setSnapshot] = useState(null);
  const [message, setMessage] = useState(""), [busy, setBusy] = useState(false), [tab, setTab] = useState("reports"), [filter, setFilter] = useState("active");
  const [audit, setAudit] = useState([]), [hasOlder, setHasOlder] = useState(false), [refreshed, setRefreshed] = useState(null), [now, setNow] = useState(Date.now);
  const [login, setLogin] = useState({ username: "", password: "" });
  const [adding, setAdding] = useState(false), [publication, setPublication] = useState("");
  const [form, setForm] = useState(() => ({ assetId: "mara-kund", condition: "blocked", source: reportSources[0], observedAt: localTime(), note: "" }));
  const [newUser, setNewUser] = useState({ username: "", role: "reporter" }), [credential, setCredential] = useState(null);
  const [passwords, setPasswords] = useState({ currentPassword: "", password: "" });
  async function refresh() {
    const [next, history] = await Promise.all([repository.request("workspace"), repository.request("audit")]);
    setSnapshot(next); setAudit(history.entries); setHasOlder(history.entries.length === 100); setRefreshed(Date.now());
  }
  function failure(error) {
    setMessage(error.message);
    if (error.status === 401) { setUser(null); setSnapshot(null); setAudit([]); setCredential(null); setPasswords({ currentPassword: "", password: "" }); repository.forget(); }
  }
  async function connect() {
    setBusy(true); setMessage("");
    try {
      if (window.location.protocol === "file:") throw new Error("The offline file works independently. Open the team server address to coordinate with others.");
      const result = await repository.request("session");
      if (result.service !== "monsoon-coordination") throw new Error("No compatible team server at this address.");
      setConnection("available"); setUser(result.user); if (result.user) await refresh();
    } catch (error) { setConnection("standalone"); setMessage(error.message); }
    finally { setBusy(false); }
  }
  useEffect(() => { connect(); const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
  async function run(path, input, success) {
    if (busy) return false;
    setBusy(true); setMessage("");
    try { await repository.request(path, input); await refresh(); setMessage(success); return true; }
    catch (error) { failure(error); return false; }
    finally { setBusy(false); }
  }
  async function signIn(event) {
    event.preventDefault(); setBusy(true); setMessage("");
    try { const result = await repository.request("login", login); setUser(result.user); setTab("reports"); setLogin({ username: "", password: "" }); setPasswords({ currentPassword: "", password: "" }); await refresh(); }
    catch (error) { failure(error); } finally { setBusy(false); }
  }
  const coverage = useMemo(() => snapshot ? evaluateAccess(snapshot.scenario.settings).coverage.covered : null, [snapshot]);
  const localCoverage = useMemo(() => evaluateAccess(settings).coverage.covered, [settings]);
  const matching = snapshot && JSON.stringify(snapshot.scenario.settings) === JSON.stringify(settings);
  const reports = snapshot?.reports.filter(r => filter === "all" || (filter === "pending" ? r.status === "pending" : r.status !== "dismissed" && !r.appliedAt)) ?? [];
  return <>
    <div className="page-heading"><div><div className="overline">EAST BENGALURU / TEAM WORKSPACE</div><h1 id="page-title" tabIndex={-1}>{title}</h1><p>One shared scenario. Separate responsibilities. A record of every decision.</p></div><span className="status-tag"><Users size={15} />{user ? user.username + " · " + user.role : connection === "available" ? "Team server available" : "Standalone workspace"}</span></div>
    {message && <p className="feedback team-feedback" role="status">{message}</p>}
    {!user && <div className="team-intro">
      <section className="panel team-welcome"><span className="feature-icon"><Users size={28} /></span><h2>Turn individual reports into a team decision</h2><p>The optional team server keeps reports and a common planning scenario together. Your local Monitor reports remain on this device until you deliberately submit an observation here.</p>
        <ol className="team-steps"><li><Send size={20} /><div><strong>Report an observation</strong><span>A reporter adds the place, condition and source.</span></div></li><li><ShieldCheck size={20} /><div><strong>Get a second review</strong><span>Another team member records what they checked.</span></div></li><li><CheckCheck size={20} /><div><strong>Apply with context</strong><span>A coordinator previews impact and updates the shared plan.</span></div></li></ol>
        <p className="source-note">All outputs remain planning exercises. The app does not send alerts or dispatch real responders.</p>
      </section>
      <section className="panel team-setup">{connection === "available" ? <><LockKeyhole size={26} /><h2>Sign in to your team</h2><p>Use the account provided by this server's administrator.</p><form onSubmit={signIn}><label htmlFor="team-username">Username</label><input id="team-username" required autoComplete="username" maxLength={32} value={login.username} onChange={e => setLogin({ ...login, username: e.target.value })} /><label htmlFor="team-password">Password</label><input id="team-password" type="password" required autoComplete="current-password" maxLength={128} value={login.password} onChange={e => setLogin({ ...login, password: e.target.value })} /><button className="button-primary" disabled={busy}>Sign in</button></form></> : <><LockKeyhole size={26} /><h2>A free server you control</h2><p>This public version has no shared account database. Run the optional Node.js team server to coordinate between signed-in team members.</p><pre className="team-commands">npm ci{"\n"}npm run build{"\n"}npm run coordination:init{"\n"}npm run coordination</pre><p className="source-note">Open the printed server address, then sign in with the generated admin account. No paid API or cloud account is required.</p><a className="official-link" href={guide} target="_blank" rel="noreferrer">Open team setup guide <ArrowRight size={16} /></a><button className="button-secondary" disabled={busy} onClick={connect}>{busy ? "Checking server…" : "Check for team server"}</button></>}
      </section>
    </div>}
    {user && <>
      <div className="team-toolbar"><div className="segmented" role="group" aria-label="Team workspace views">{[["reports", "Reports", ClipboardList], ["history", "History", History], ["account", "Account", LockKeyhole]].map(([id, label, Icon]) => <button key={id} aria-pressed={tab === id} onClick={() => { setTab(id); setCredential(null); }}><Icon size={16} />{label}</button>)}</div><div className="brief-actions"><button className="button-secondary" disabled={busy} onClick={async () => { setBusy(true); try { await refresh(); setMessage("Team workspace refreshed. Compare the latest revision before making a decision."); } catch (e) { failure(e); } finally { setBusy(false); } }}><RefreshCw size={15} />Refresh team</button><button className="text-button" disabled={busy} onClick={async () => { setBusy(true); try { await repository.request("logout", {}); repository.forget(); setUser(null); setSnapshot(null); setAudit([]); setCredential(null); setMessage("Signed out of the team server."); } catch (e) { failure(e); } finally { setBusy(false); } }}>Sign out</button></div></div>
      <p className="source-note team-sync">{refreshed ? "Snapshot fetched " + formatDispatchTime(refreshed) + ". Refresh to see teammates’ changes. Your local planning pages change only when you load the team scenario." : "Refresh to load the team workspace."}</p>
      {snapshot && tab === "reports" && <>
        <section className="panel team-scenario"><div><span className="eyebrow">COMMON PLANNING INPUTS · REVISION {snapshot.scenario.revision}</span><h2>Team scenario</h2><p><strong>{whole.format(coverage)}</strong> modeled residents within {snapshot.scenario.settings.threshold} minutes of care</p><p className="source-note">Closed roads: {namedClosures(snapshot.scenario.settings.closed).join(", ") || "None"}. Unavailable care sites: {snapshot.scenario.settings.unavailableCare.map(id => assets.get(id)?.name).join(", ") || "None"}.</p><p className="source-note">Potential transit uptake: {snapshot.scenario.settings.shift}%.</p></div><div><span className="status-tag">{matching ? "Matches your exercise" : "Different from your exercise"}</span><button className="button-primary" disabled={busy || matching} onClick={() => { updateSettings(snapshot.scenario.settings); setMessage("Team scenario loaded into Overview, Travel, Relief and Brief. Review the brief again before exporting."); }}>Load team scenario</button><p className="source-note">Your trip, relief choice and audience stay local.</p></div>
          {canCoordinate(user.role) && <details className="team-publish"><summary>Publish your local scenario to the team</summary><p>This replaces the team's closures, care availability, transit uptake and care target. Your local scenario covers {whole.format(localCoverage)} residents; change {localCoverage - coverage > 0 ? "+" : ""}{whole.format(localCoverage - coverage)}.</p><p className="source-note">Local closed roads: {namedClosures(settings.closed).join(", ") || "None"}. Care sites unavailable: {settings.unavailableCare.map(id => assets.get(id)?.name).join(", ") || "None"}. Transit uptake {settings.shift}%; care target {settings.threshold} minutes.</p><label htmlFor="publish-note">Reason for replacing the team scenario</label><input id="publish-note" value={publication} maxLength={300} onChange={e => setPublication(e.target.value)} /><button className="button-secondary" disabled={busy || matching || !publication.trim()} onClick={async () => { if (await run("scenario", { revision: snapshot.scenario.revision, settings, note: publication }, "Your local scenario is now the team's shared scenario.")) setPublication(""); }}>Publish local scenario</button></details>}
        </section>
        <section className="panel report-register"><div className="register-heading"><div><span className="eyebrow">SHARED WITH THIS TEAM</span><h2>Team reports</h2><p>{snapshot.reports.filter(r => r.status === "pending").length} awaiting review · {snapshot.reports.length} reports in this exercise</p></div><button className="button-primary" disabled={busy} aria-expanded={adding} onClick={() => { setAdding(!adding); setForm(f => ({ ...f, observedAt: localTime() })); }}>{adding ? "Close report form" : "Submit observation"}</button></div>
          <div className="segmented" role="group" aria-label="Filter team reports">{[["active", "Active"], ["pending", "Needs review"], ["all", "All"]].map(([id, label]) => <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</div>
          {adding && <form className="report-form" onSubmit={async e => { e.preventDefault(); if (await run("reports", { ...form, observedAt: new Date(form.observedAt + ":00+05:30").toISOString() }, "Observation submitted. Another team member must review it before application.")) { setAdding(false); setForm({ ...form, note: "" }); } }}><div className="input-pair"><div><label htmlFor="team-asset">Road or care site</label><select id="team-asset" value={form.assetId} onChange={e => setForm({ ...form, assetId: e.target.value })}>{reportAssets.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div><div><label htmlFor="team-condition">Reported condition</label><select id="team-condition" value={form.condition} onChange={e => setForm({ ...form, condition: e.target.value })}><option value="blocked">Unavailable</option><option value="restored">Available again</option></select></div></div><div className="input-pair"><div><label htmlFor="team-source">Source type</label><select id="team-source" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })}>{reportSources.map(s => <option key={s}>{s}</option>)}</select></div><div><label htmlFor="team-time">Observed at (IST)</label><input id="team-time" required type="datetime-local" value={form.observedAt} onChange={e => setForm({ ...form, observedAt: e.target.value })} /></div></div><label htmlFor="team-observation">Observation</label><textarea id="team-observation" required maxLength={500} rows={3} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="Record the condition and source. Leave out private personal information." /><button className="button-primary" disabled={busy}>Submit to team</button></form>}
          <div className="report-grid">{reports.map(report => <TeamReport key={report.id + ":" + report.revision} report={report} scenario={snapshot.scenario} user={user} busy={busy} run={run} now={Math.max(now, Date.now())} />)}</div>{!reports.length && <div className="empty-register"><ClipboardList size={32} /><h3>No reports in this view</h3><p>Submit an observation or choose All to see previous decisions.</p></div>}
        </section>
      </>}
      {snapshot && tab === "history" && <section className="panel team-history"><h2>Decision history</h2><p className="source-note">Newest first. Changes and their authors are recorded by the server. Database administrators still control the underlying file.</p><ol>{audit.map(entry => <li key={entry.id}><span className="audit-number">{entry.id}</span><div><strong>{actionNames[entry.action] ?? entry.action}</strong><p>{entry.actor} · {formatDispatchTime(entry.time)}</p><details><summary>Decision details</summary><pre>{JSON.stringify({ target: entry.target, ...entry.detail }, null, 2)}</pre></details></div></li>)}</ol>{hasOlder && <button className="button-secondary" disabled={busy} onClick={async () => { setBusy(true); try { const result = await repository.request("audit?before=" + audit.at(-1).id); setAudit([...audit, ...result.entries]); setHasOlder(result.entries.length === 100); } catch (e) { failure(e); } finally { setBusy(false); } }}>Load older decisions</button>}</section>}
      {snapshot && tab === "account" && <div className="team-intro"><section className="panel team-setup"><h2>Account settings</h2><p>Signed in as {user.username} ({user.role}). Changing your password ends your session.</p><form onSubmit={async e => { e.preventDefault(); setBusy(true); try { await repository.request("password", passwords); setPasswords({ currentPassword: "", password: "" }); setUser(null); setSnapshot(null); repository.forget(); setMessage("Password changed. Sign in with your new password."); } catch (error) { failure(error); } finally { setBusy(false); } }}><label htmlFor="old-password">Current password</label><input id="old-password" autoComplete="current-password" type="password" required maxLength={128} value={passwords.currentPassword} onChange={e => setPasswords({ ...passwords, currentPassword: e.target.value })} /><label htmlFor="new-password">New password (16–128 characters)</label><input id="new-password" autoComplete="new-password" type="password" required minLength={16} maxLength={128} value={passwords.password} onChange={e => setPasswords({ ...passwords, password: e.target.value })} /><button className="button-secondary" disabled={busy}>Change password</button></form><a href={guide} target="_blank" rel="noreferrer">Roles, backup and recovery guide</a></section>
        {user.role === "admin" && <section className="panel team-setup"><h2>Team accounts</h2><p>Create individual accounts and share their generated passwords privately.</p><form onSubmit={async e => { e.preventDefault(); setBusy(true); setCredential(null); try { const result = await repository.request("users", newUser); setCredential(result); setNewUser({ username: "", role: "reporter" }); await refresh(); } catch (error) { failure(error); } finally { setBusy(false); } }}><label htmlFor="new-username">New username</label><input id="new-username" required pattern="[a-z][a-z0-9_-]{2,31}" maxLength={32} value={newUser.username} onChange={e => setNewUser({ ...newUser, username: e.target.value })} /><label htmlFor="new-role">Role</label><select id="new-role" value={newUser.role} onChange={e => setNewUser({ ...newUser, role: e.target.value })}>{roles.map(role => <option key={role}>{role}</option>)}</select><button className="button-primary" disabled={busy}>Create account</button></form>{credential && <div className="team-credential"><strong>Save privately for {credential.username}</strong><code>{credential.password}</code><p>This password is shown once. It disappears when you leave this view.</p><button className="text-button" onClick={() => setCredential(null)}>Hide password</button></div>}
          <ul className="team-accounts">{snapshot.users?.map(account => <li key={account.username}><span>{account.username}<small>{account.role} · {account.disabled ? "Disabled" : "Active"}</small></span>{account.username !== user.username && !account.disabled && <button className="text-button" disabled={busy} onClick={() => run("users/disable", { username: account.username }, "Account disabled and its sessions ended.")}>Disable {account.username}</button>}</li>)}</ul></section>}
      </div>}
    </>}
  </>;
}
