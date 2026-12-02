import { pilot } from "./data/east-bengaluru.mjs";
import { accessCoverage, analyzeScenario, extractPath, rankReliefPlans, shortestPaths, transitOption, validateNetwork } from "./model.mjs";
import { colors, drawNetwork } from "./map.mjs";

validateNetwork(pilot);

const el = id => document.getElementById(id);
const count = value => Math.round(value).toLocaleString("en-IN");
const minutes = value => Number.isFinite(value) ? Math.ceil(value - 1e-10) + " min" : "No route";
const names = new Map(pilot.nodes.map(node => [node.id, node.name]));
const frequentClosures = new Set(pilot.scenarios[2].closed);
const typical = analyzeScenario(pilot, []);
const closures = new Set();
const checks = new Map();
let layer = "access";
let routeMode = "drive";
let reviewed = false;
let dispatchedAt = null;
let brief = "";
let view;

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function option(value, title) {
  const element = node("option", title);
  element.value = value;
  return element;
}

for (const scenario of pilot.scenarios) el("scenario").append(option(scenario.id, scenario.name));
for (const place of pilot.nodes) {
  el("origin").append(option(place.id, place.name));
  el("destination").append(option(place.id, place.name));
}
for (const road of pilot.roads) {
  const label = node("label", undefined, "check-row");
  const box = node("input");
  box.type = "checkbox";
  box.value = road.id;
  box.addEventListener("change", () => {
    if (box.checked) closures.add(road.id);
    else closures.delete(road.id);
    refresh();
  });
  label.append(box, document.createTextNode(road.name));
  el(frequentClosures.has(road.id) ? "closure-list" : "all-closures").append(label);
  checks.set(road.id, box);
}

function resetClosures() {
  const scenario = pilot.scenarios.find(item => item.id === el("scenario").value);
  closures.clear();
  for (const id of scenario.closed) closures.add(id);
  for (const [id, box] of checks) box.checked = closures.has(id);
}

function reset() {
  el("scenario").value = "monsoon";
  el("threshold").value = "15";
  el("shift").value = "0";
  el("origin").value = "mara";
  el("destination").value = "itpl";
  el("budget").value = "2";
  el("selected-plan").value = "0";
  el("audience").selectedIndex = 0;
  routeMode = "drive";
  setLayer("access");
  resetClosures();
  refresh();
}

function setLayer(nextLayer) {
  layer = nextLayer;
  for (const button of document.querySelectorAll("[data-layer]")) {
    button.setAttribute("aria-pressed", String(button.dataset.layer === layer));
  }
  paint();
}

function paint() {
  if (!view) return;
  drawNetwork(el("network"), pilot, view.scenario, view.coverage, view.baseline, layer,
    view.routes.find(route => route.mode === routeMode)?.route, view.plan.sites);
  const descriptors = {
    access: [["Within target", colors.covered], ["Newly outside target", colors.loss],
      ["Outside target", colors.outside], ["Relief site", colors.depot], ["Closure", colors.closed]],
    traffic: [["Open road", colors.open], ["Heavily loaded", colors.high], ["Closure", colors.closed]],
    routes: [["Road option", colors.drive], ["Bus", colors.bus], ["Metro", colors.metro], ["Closure", colors.closed]]
  };
  el("map-key").replaceChildren(...descriptors[layer].map(([label, color]) => {
    const item = node("span", undefined, "key-item");
    const dot = node("i");
    dot.style.setProperty("--swatch", color);
    item.append(dot, document.createTextNode(label));
    return item;
  }));
}

function showRoutes(routes) {
  const road = routes[0].route;
  const transit = routes.slice(1).filter(item => item.route).sort((a, b) => a.route.minutes - b.route.minutes)[0];
  let guidance = road ? "Road is the quickest modeled option for this trip."
    : "There is no modeled trip between the selected locations.";
  if (transit && !road) guidance = transit.title + " remains available when this road trip is unavailable.";
  if (transit && road) {
    const difference = transit.route.minutes - road.minutes;
    if (difference < -2) guidance = transit.title + " is the quickest modeled option for this trip.";
    else if (difference <= 2) guidance = transit.title + " takes a similar time and avoids another car trip.";
  }
  el("route-recommendation").textContent = guidance;

  const rows = routes.map(({ mode, title, route, summary }) => {
    const item = node("button", undefined, "route");
    item.type = "button";
    item.disabled = !route;
    item.dataset.mode = mode;
    item.setAttribute("aria-pressed", String(layer === "routes" && routeMode === mode));
    const header = node("span", undefined, "route-heading");
    header.append(node("strong", title), node("span", route ? minutes(route.minutes) : "Unavailable"));
    item.append(header, node("span", summary, "small"));
    item.addEventListener("click", () => {
      routeMode = mode;
      setLayer("routes");
      for (const row of el("route-results").querySelectorAll("button")) {
        row.setAttribute("aria-pressed", String(row.dataset.mode === mode));
      }
    });
    return item;
  });
  el("route-results").replaceChildren(...rows);
}

function showCoverage(value, baseline, threshold) {
  const original = new Map(baseline.rows.map(row => [row.id, row]));
  const lost = value.rows.filter(row => original.get(row.id).covered && !row.covered);
  const lostIds = new Set(lost.map(row => row.id));
  el("coverage-badge").textContent = "Within " + threshold + " min";
  el("coverage-intro").textContent = count(value.covered) + " of " + count(value.total) +
    " modeled residents are within the target, compared with " + count(baseline.covered) + " in normal conditions.";
  const sorted = [...value.rows].sort((a, b) =>
    Number(lostIds.has(b.id)) - Number(lostIds.has(a.id)) || a.name.localeCompare(b.name));
  el("coverage-rows").replaceChildren(...sorted.map(row => {
    const tr = node("tr");
    const heading = node("th", row.name);
    heading.scope = "row";
    const current = node("td", minutes(row.minutes) + (lostIds.has(row.id) ? " · worse" : ""));
    if (lostIds.has(row.id)) current.dataset.status = "lost";
    tr.append(heading, node("td", minutes(original.get(row.id).minutes)), current, node("td", count(row.residents)));
    return tr;
  }));
  return lost.reduce((sum, row) => sum + row.residents, 0);
}

function showRelief(plan, comparison) {
  const rows = [];
  for (const [index, resultPlan] of [plan, comparison].filter(Boolean).entries()) {
    const card = node("article", undefined, "relief-card");
    const title = index === 0 ? "Recommended plan" : "Next-best alternative";
    const places = resultPlan.sites.map(id => names.get(id)).join(" + ") || "Existing care sites";
    card.append(node("h3", title + " · " + places));
    card.append(node("p", "Worst case " + count(resultPlan.worstCovered) +
      " within target · Average " + count(resultPlan.averageCovered), "muted small"));
    if (resultPlan.longestDispatch !== null) {
      card.append(node("p", "Longest modeled dispatch · " + minutes(resultPlan.longestDispatch), "muted small"));
    }
    for (const result of resultPlan.results) {
      const unreachable = resultPlan.sites.filter(id => !result.reachable.includes(id)).map(id => names.get(id));
      const note = unreachable.length ? " · Unreachable from depot: " + unreachable.join(", ") : "";
      card.append(node("p", result.name + " · +" + count(result.restored) + " residents within target" + note, "small"));
    }
    rows.push(card);
  }
  el("relief-results").replaceChildren(...rows);
}

function updateBrief() {
  const closureNames = pilot.roads.filter(road => closures.has(road.id)).map(road => road.name);
  const alternate = view.routes.filter(item => item.mode !== "drive" && item.route)
    .sort((a, b) => a.route.minutes - b.route.minutes)[0];
  const deployments = view.plan.results[0].deployments;
  const dispatch = deployments.map(({ site, path }) =>
    names.get(site) + " · " + minutes(path.minutes) + " via " + path.nodes.map(id => names.get(id)).join(" / "));
  brief = [
    "TABLETOP EXERCISE ONLY",
    "Status: " + (dispatchedAt ? "Dispatch simulated at " + dispatchedAt : reviewed ? "Reviewed in this session" : "Draft for review"),
    "For: " + el("audience").value,
    "Scenario: " + view.name,
    "Closed roads: " + (closureNames.join(", ") || "None"),
    "Newly outside the " + view.threshold + "-minute care target: " + count(view.lost) + " modeled residents",
    "Modeled transit option for " + names.get(el("origin").value) + " to " + names.get(el("destination").value) +
      ": " + (alternate ? alternate.route.service + ", " + minutes(alternate.route.minutes) : "Unavailable"),
    "Exercise dispatch from " + names.get(pilot.depot) + ": " + (dispatch.join(" | ") || "No reachable site selected for this scenario"),
    "Verify closures, transit service, site capacity and permission before acting."
  ].join("\n");
  el("brief-preview").textContent = brief;
  el("brief-state").textContent = dispatchedAt ? "Dispatch simulated" : reviewed ? "Reviewed locally" : "Draft";
  el("review").disabled = reviewed;
  el("export").disabled = !reviewed;
  el("dispatch").disabled = !reviewed || !!dispatchedAt || !dispatch.length;
  el("export-status").textContent = dispatchedAt ? "Dispatch recorded for this tabletop exercise." : reviewed
    ? "Ready to download for the exercise lead."
    : "Review the exercise brief before downloading it.";
}

function refresh() {
  const preset = pilot.scenarios.find(item => item.id === el("scenario").value);
  const edited = closures.size !== preset.closed.length || preset.closed.some(id => !closures.has(id));
  const name = edited ? preset.name + " (edited)" : preset.name;
  const shift = +el("shift").value;
  const threshold = +el("threshold").value;
  el("shift-value").textContent = shift + "%";
  el("threshold-value").textContent = threshold + " min";
  el("scenario-description").textContent = edited ? "Custom road closures applied." : preset.description;

  const scenario = analyzeScenario(pilot, closures, shift);
  const baseline = accessCoverage(pilot, typical, threshold);
  const coverage = accessCoverage(pilot, scenario, threshold);
  const lost = showCoverage(coverage, baseline, threshold);
  const alternatePreset = preset.id === "severe" ? pilot.scenarios[1] : pilot.scenarios[2];
  const alternative = analyzeScenario(pilot, alternatePreset.closed, shift);
  const [recommended, comparison] = rankReliefPlans(pilot,
    [{ name, model: scenario }, { name: alternatePreset.name, model: alternative }], threshold, +el("budget").value);
  const from = el("origin").value;
  const to = el("destination").value;
  const road = from === to ? null : extractPath(shortestPaths(scenario.graph, from), to);
  const routes = [{
    mode: "drive", title: "Road",
    route: road && { ...road, mode: "drive" },
    summary: road ? road.nodes.map(id => names.get(id)).join(" / ") :
      from === to ? "Select different locations." : "Closures disconnect this trip."
  }];
  for (const [mode, title] of [["bus", "Bus"], ["metro", "Metro"]]) {
    const route = from === to ? null : transitOption(pilot, closures, scenario.times, from, to, mode);
    const summary = route ? [route.service, "board at " + names.get(route.board), "exit at " + names.get(route.leave),
      minutes(route.access.minutes + route.egress.minutes) + " walking", minutes(route.wait) + " wait"].join(" · ")
      : "No modeled " + mode + " trip within walking limits.";
    routes.push({ mode, title, route, summary });
  }

  const [plan, other] = el("selected-plan").value === "1" ? [comparison, recommended] : [recommended, comparison];
  view = { scenario, coverage, baseline, routes, plan: plan ?? other, lost, name, threshold };
  el("lost-access").textContent = count(lost);
  const loaded = scenario.roads.filter(road => !road.closed && road.ratio >= .85);
  el("loaded-roads").textContent = count(loaded.length);
  el("loaded-roads").title = loaded.map(road => road.name).join(", ") || "No link at 85% of modeled capacity";
  const beforeShift = shift ? analyzeScenario(pilot, closures).roads.filter(road => !road.closed && road.ratio >= .85).length : loaded.length;
  el("load-comparison").textContent = shift ? count(beforeShift) + " before mode shift" : "";
  el("shifted").textContent = count(scenario.diverted);
  showRoutes(routes);
  showRelief(recommended, comparison);
  reviewed = false;
  dispatchedAt = null;
  updateBrief();
  paint();
}

el("scenario").addEventListener("change", () => { resetClosures(); refresh(); });
el("reset").addEventListener("click", reset);
for (const id of ["threshold", "shift"]) el(id).addEventListener("input", refresh);
for (const id of ["origin", "destination", "budget", "selected-plan"]) el(id).addEventListener("change", refresh);
el("audience").addEventListener("change", () => { reviewed = false; dispatchedAt = null; updateBrief(); });
for (const button of document.querySelectorAll("[data-layer]")) {
  button.addEventListener("click", () => { setLayer(button.dataset.layer); showRoutes(view.routes); });
}
el("review").addEventListener("click", () => { reviewed = true; updateBrief(); el("export").focus(); });
el("dispatch").addEventListener("click", () => {
  if (!reviewed || dispatchedAt || !view.plan.results[0].deployments.length) return;
  dispatchedAt = new Date().toISOString();
  updateBrief();
  el("export").focus();
});
el("export").addEventListener("click", () => {
  if (!reviewed) return;
  const url = URL.createObjectURL(new Blob([brief + "\n"], { type: "text/plain;charset=utf-8" }));
  const link = node("a");
  link.href = url;
  link.download = "monsoon-exercise-brief.txt";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  el("export-status").textContent = "Exercise brief downloaded.";
});

new ResizeObserver(paint).observe(el("network"));
reset();
