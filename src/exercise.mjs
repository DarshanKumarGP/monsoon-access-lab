import { capacityChoices, capacityBrief } from "./capacity.mjs";
import { pilot } from "../site/data/east-bengaluru.mjs";
import { accessCoverage, analyzeScenario, extractPath, rankReliefPlans, roadGraph, shortestPaths, transitOption, validateNetwork } from "../site/model.mjs";

validateNetwork(pilot);
export const places = new Map(pilot.nodes.map(place => [place.id, place.name]));
export const audiences = ["Municipal incident coordination", "Transit operations", "Community relief organization"];
export const exerciseLimits = { shift: { min: 0, max: 60, step: 5 }, threshold: { min: 10, max: 60, step: 5 } };
export const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
export const minutes = value => Number.isFinite(value) ? Math.ceil(value - 1e-10) + " min" : "No route";
const decimalMinutes = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });
export const careMinutes = value => Number.isFinite(value) ? decimalMinutes.format(value) + " min" : "No route";
const dispatchTimeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short", hourCycle: "h23"
});
export const formatDispatchTime = timestamp => dispatchTimeFormat.format(new Date(timestamp)) + " IST";

export function compareCareTimes(baseline, current) {
  if (!Number.isFinite(baseline)) return Number.isFinite(current)
    ? { label: "Access restored", severity: -Infinity } : { label: "No route in either case", severity: 0 };
  if (!Number.isFinite(current)) return { label: "Access lost", severity: Infinity };
  const difference = current - baseline;
  if (Math.abs(difference) < 1e-8) return { label: "Unchanged", severity: 0 };
  const amount = Math.abs(difference);
  const sign = difference > 0 ? "+" : "−";
  return { label: sign + (amount < .1 ? "<0.1" : decimalMinutes.format(amount)) + " min", severity: difference };
}
export const namedClosures = ids => pilot.roads.filter(road => ids.includes(road.id)).map(road => road.name);
const normal = analyzeScenario(pilot, []);
const heavyLinks = traffic => traffic.roads.filter(road => !road.closed && road.ratio >= .85);

export function initialScenario() {
  return { preset: "monsoon", closed: [...pilot.scenarios[1].closed], unavailableCare: [], shift: 0, threshold: 15 };
}

export function scenarioName(settings) {
  const preset = pilot.scenarios.find(item => item.id === settings.preset);
  return settings.unavailableCare.length === 0 &&
    settings.closed.length === preset.closed.length && preset.closed.every(id => settings.closed.includes(id))
    ? preset.name : preset.name + " · edited";
}

export function evaluateAccess(settings) {
  const { closed, shift, threshold } = settings;
  const unavailableCare = new Set(settings.unavailableCare);
  const disruption = { ...analyzeScenario(pilot, closed, shift), unavailableCare };
  return { disruption, coverage: accessCoverage(pilot, disruption, threshold), heavy: heavyLinks(disruption) };
}

export function scenarioAnalysis(settings) {
  const { closed, shift, threshold } = settings;
  const { disruption, coverage, heavy } = evaluateAccess(settings);
  const baseCoverage = accessCoverage(pilot, normal, threshold);
  const baseline = new Map(baseCoverage.rows.map(row => [row.id, row]));
  const communities = coverage.rows.map(row => {
    const previous = baseline.get(row.id);
    return { ...row, baseline: previous.minutes, lost: previous.covered && !row.covered };
  });
  const alternate = pilot.scenarios.find(item => item.id === (settings.preset === "severe" ? "monsoon" : "severe"));
  const alternateModel = { ...analyzeScenario(pilot, alternate.closed, shift), unavailableCare: disruption.unavailableCare };
  return {
    disruption, name: scenarioName(settings), baseCoverage, coverage, communities,
    lost: communities.filter(place => place.lost).reduce((sum, place) => sum + place.residents, 0),
    heavy,
    heavyBeforeShift: shift ? heavyLinks(analyzeScenario(pilot, closed)).length : heavy.length,
    incidents: [{ name: scenarioName(settings), model: disruption }, { name: alternate.name, model: alternateModel }]
  };
}

export function travelChoices(analysis, from, to) {
  const { graph, closed, times } = analysis.disruption;
  const road = from === to ? null : extractPath(shortestPaths(graph, from), to);
  const walk = from === to ? null : extractPath(shortestPaths(roadGraph(pilot, closed, "walk"), from), to);
  const bus = from === to ? null : transitOption(pilot, closed, times, from, to, "bus");
  const metro = from === to ? null : transitOption(pilot, closed, times, from, to, "metro");
  const routes = [
    { id: "drive", label: "Road", path: road && { ...road, mode: "drive" } },
    { id: "bus", label: "Bus", path: bus },
    { id: "metro", label: "Metro", path: metro },
    { id: "walk", label: "Walk", path: walk && { ...walk, mode: "walk" } }
  ];
  const orderedTransit = routes.slice(1, 3).filter(route => route.path).sort((a, b) => a.path.minutes - b.path.minutes);
  const transit = orderedTransit[0];
  const motorized = transit && (!road || transit.path.minutes <= road.minutes + 2) ? transit : road ? routes[0] : null;
  const preference = walk && (!motorized || walk.minutes <= motorized.path.minutes) ? routes[3] : motorized;
  return { routes, preference };
}

export function normalTravelChoices(from, to) {
  return travelChoices({ disruption: normal }, from, to);
}

export function reliefChoices(analysis, threshold, budget, capacity = null) {
  const slots = capacity && budget === 0 ? 1 : budget;
  const ranked = rankReliefPlans(pilot, analysis.incidents, threshold, slots);
  return capacity ? capacityChoices(ranked, analysis.incidents, threshold, budget, capacity) : ranked.slice(0, 2);
}

function careOutages(settings) {
  return pilot.clinics.filter(site => settings.unavailableCare.includes(site.node)).map(site => site.name);
}

export function makeAlert({ settings, analysis, travel, journey, audience, status }) {
  const trip = travel.preference;
  const alternative = trip ? trip.label + " · " + minutes(trip.path.minutes) : "No modeled option available";
  return [
    "MONSOON ACCESS LAB / PLANNING EXERCISE ALERT", "",
    "Status: " + status, "For review by: " + audience, "Scenario: " + analysis.name, "",
    "Road closures in the exercise: " + (namedClosures(settings.closed).join(", ") || "None"),
    "Care sites out of service in the exercise: " + (careOutages(settings).join(", ") || "None"),
    "Care impact: " + whole.format(analysis.lost) + " modeled residents newly outside the " + settings.threshold + "-minute target.",
    "Modeled travel alternative from " + places.get(journey.from) + " to " + places.get(journey.to) + ": " + alternative, "",
    "Coordinator check: Confirm current closures and service availability with the responsible teams before issuing any real alert."
  ].join("\n");
}

export function makeBrief({ settings, analysis, travel, journey, plan, audience, status }) {
  const outcome = plan.results[0];
  const dispatch = outcome.deployments.map(({ site, path }) =>
    places.get(site) + " · " + minutes(path.minutes) + " from " + places.get(pilot.depot) +
    " via " + path.nodes.map(id => places.get(id)).join(" / "));
  const alternative = travel.preference;
  const restored = outcome.communities.filter(place => place.restored).map(place => place.name);
  return [
    "MONSOON ACCESS LAB / PLANNING EXERCISE", "",
    "Status: " + status, "Prepared for: " + audience, "Scenario: " + analysis.name, "",
    "Road closures: " + (namedClosures(settings.closed).join(", ") || "None"),
    "Care sites out of service in this exercise: " + (careOutages(settings).join(", ") || "None"),
    "Care access: " + whole.format(analysis.lost) + " modeled residents newly outside " + settings.threshold + " minutes.",
    "Trip from " + places.get(journey.from) + " to " + places.get(journey.to) + ": " +
      (alternative ? alternative.label + " · " + minutes(alternative.path.minutes) : "No modeled route"), "",
    ...(plan.capacity ? capacityBrief(plan) : ["Geographic reach only. Team slots and outreach supplies have not been checked.", ""]),
    "Relief deployment", ...(dispatch.length ? dispatch : [plan.capacity ? "No outreach assignment for this shift." : "No reachable site selected for this scenario."]),
    ...(plan.capacity ? ["Potential geographic reach of selected sites, before slot limits"] : []),
    "Additional modeled residents within target: " + whole.format(outcome.restored),
    "Communities newly within target: " + (restored.join(", ") || "None"),
    "Modeled residents still outside target: " + whole.format(outcome.total - outcome.covered), "",
    "Verify closures, service availability, site capacity, and authority before any operational action."
  ].join("\n");
}
