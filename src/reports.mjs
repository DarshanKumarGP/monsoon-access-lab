import { pilot } from "../site/data/east-bengaluru.mjs";
import { evaluateAccess } from "./exercise.mjs";

export const reportKey = "mal.reports.v1";
export const reportLimit = 100;
export const reportFileLimit = 512 * 1024;
export const reportLifetime = 6 * 60 * 60 * 1000;
export const reportSources = ["Exercise observation", "Field observation", "Public notice"];
export const reportAssets = [
  ...pilot.roads.map(r => ({ id: r.id, name: r.name, field: "closed", kind: "Road" })),
  ...pilot.clinics.map(c => ({ id: c.node, name: c.name, field: "unavailableCare", kind: "Care site" }))
];
const assets = new Map(reportAssets.map(a => [a.id, a]));
const text = (value, max, label) => {
  if (typeof value !== "string" || !value.trim() || value.length > max || /[\u0000-\u0008\u000b-\u001f\u007f]/.test(value)) {
    throw new Error("Enter a valid " + label + " (up to " + max + " characters).");
  }
  return value.trim();
};
function timestamp(value, now, label) {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString() !== value || Date.parse(value) > now) {
    throw new Error("Enter a valid " + label + " that is not in the future.");
  }
  return value;
}

export function createReport(input, now = Date.now(), id = crypto.randomUUID()) {
  if (!assets.has(input?.assetId) || !["blocked", "restored"].includes(input?.condition) || !reportSources.includes(input?.source)) {
    throw new Error("Choose a known asset, condition, and source type.");
  }
  return { id: text(id, 80, "report ID"), assetId: input.assetId, condition: input.condition, source: input.source,
    note: text(input.note, 500, "observation"), observedAt: timestamp(input.observedAt, now, "observation time"),
    createdAt: new Date(now).toISOString(), status: "pending", reviewNote: "", reviewedAt: null, appliedAt: null };
}

export function isReportStale(report, now = Date.now()) {
  const age = now - Date.parse(report.observedAt);
  return age < 0 || age >= reportLifetime;
}

export function reviewReport(report, note, now = Date.now()) {
  if (report.status !== "pending" || isReportStale(report, now)) throw new Error("Only recent pending reports can be reviewed. Add a new observation for an older report.");
  return { ...report, status: "reviewed", reviewNote: text(note, 300, "review note"), reviewedAt: new Date(now).toISOString() };
}

export function proposedReportSettings(settings, report, now = Date.now()) {
  if (report.status !== "reviewed" || isReportStale(report, now)) throw new Error("Review a recent report before applying it.");
  const asset = assets.get(report.assetId);
  if (!asset) throw new Error("Unknown report asset.");
  const current = settings[asset.field];
  return { ...settings, [asset.field]: report.condition === "blocked"
    ? [...new Set([...current, asset.id])] : current.filter(id => id !== asset.id) };
}

export function reportPreview(settings, report, now = Date.now()) {
  const next = proposedReportSettings(settings, report, now);
  const before = evaluateAccess(settings), after = evaluateAccess(next);
  const field = assets.get(report.assetId).field;
  return { next, changed: JSON.stringify(settings[field]) !== JSON.stringify(next[field]),
    careChange: after.coverage.covered - before.coverage.covered,
    tripsChange: after.disruption.unmetTrips - before.disruption.unmetTrips,
    communities: after.coverage.rows.filter((p, i) => p.covered !== before.coverage.rows[i].covered) };
}

export function serializeReports(reports) {
  return JSON.stringify({ kind: "monsoon-access-lab-reports", version: 1, network: pilot.id,
    reports: reports.map(({ id, assetId, condition, source, note, observedAt }) => ({ id, assetId, condition, source, note, observedAt })) }, null, 2);
}

export function readReports(source, now = Date.now(), local = false) {
  if (typeof source !== "string" || new TextEncoder().encode(source).length > reportFileLimit) throw new Error("Choose a report file smaller than 512 KB.");
  let value;
  try { value = JSON.parse(source); } catch { throw new Error("Choose a valid JSON report file."); }
  if (value?.kind !== "monsoon-access-lab-reports" || value.version !== 1 || value.network !== pilot.id ||
      !Array.isArray(value.reports) || value.reports.length > reportLimit) throw new Error("Choose a compatible report file with at most 100 reports.");
  const seen = new Set();
  return value.reports.map(raw => {
    if (typeof raw?.id !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(raw.id)) throw new Error("Invalid report ID.");
    const report = createReport(raw, now, raw?.id);
    if (seen.has(report.id)) throw new Error("Duplicate report IDs in this file.");
    seen.add(report.id);
    if (!local) return report;
    const createdAt = timestamp(raw.createdAt, now, "creation time");
    if (Date.parse(createdAt) < Date.parse(report.observedAt) || !["pending", "reviewed", "dismissed"].includes(raw.status)) throw new Error("Invalid saved report state.");
    if (raw.status === "reviewed") {
      report.reviewNote = text(raw.reviewNote, 300, "review note");
      report.reviewedAt = timestamp(raw.reviewedAt, now, "review time");
      if (report.reviewedAt < createdAt) throw new Error("Invalid review chronology.");
    }
    if (raw.appliedAt) {
      report.appliedAt = timestamp(raw.appliedAt, now, "application time");
      if (report.appliedAt < createdAt || (report.reviewedAt && report.appliedAt < report.reviewedAt)) throw new Error("Invalid application chronology.");
    }
    return { ...report, createdAt, status: raw.status };
  });
}

export function saveReportStore(reports) {
  return JSON.stringify({ kind: "monsoon-access-lab-reports", version: 1, network: pilot.id, reports });
}

export function demoReports(now = Date.now()) {
  return [createReport({ assetId: "mara-kund", condition: "restored", source: "Exercise observation",
    note: "Demo: the underpass has been inspected and is proposed for reopening in this exercise.", observedAt: new Date(now).toISOString() }, now),
  createReport({ assetId: "mah", condition: "blocked", source: "Exercise observation",
    note: "Demo: the care site is temporarily unavailable. Compare the effect before changing the exercise.", observedAt: new Date(now).toISOString() }, now)];
}
