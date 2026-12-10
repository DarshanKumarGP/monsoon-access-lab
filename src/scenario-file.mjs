import { readCapacity } from "./capacity.mjs";
import { pilot } from "../site/data/east-bengaluru.mjs";
import { audiences, exerciseLimits, places, reliefChoices, scenarioAnalysis } from "./exercise.mjs";

const kind = "monsoon-access-lab-scenario";
export const maxScenarioFileSize = 16 * 1024;
const roadIds = new Set(pilot.roads.map(road => road.id));
const careIds = new Set(pilot.clinics.map(site => site.node));
const outreachIds = new Set(pilot.candidates.map(site => site.node));

function validIds(value, ids) {
  return Array.isArray(value) && new Set(value).size === value.length && value.every(id => ids.has(id));
}

function validRange(value, { min, max, step }) {
  return Number.isInteger(value) && value >= min && value <= max && (value - min) % step === 0;
}

export function serializeScenario({ settings, journey, budget, plan, audience }) {
  const { preset, closed, unavailableCare, shift, threshold } = settings;
  const { from, to } = journey;
  return JSON.stringify({
    kind, version: plan.capacity ? 2 : 1, network: pilot.id,
    settings: { preset, closed, unavailableCare, shift, threshold },
    journey: { from, to },
    relief: { budget, capacity: plan.capacity, sites: [...plan.sites].sort() },
    audience
  }, null, 2) + "\n";
}

export function readScenarioFile(source) {
  if (source.length > maxScenarioFileSize) throw new Error("Choose a scenario file smaller than 16 KB.");
  let parsed;
  try {
    parsed = JSON.parse(source);
  } catch {
    throw new Error("This file does not contain valid JSON.");
  }
  if (parsed?.kind !== kind || parsed.network !== pilot.id || ![1, 2].includes(parsed.version)) {
    throw new Error("Choose a compatible Monsoon Access Lab scenario file.");
  }
  const { settings, journey, relief, audience } = parsed;
  if (!settings || !pilot.scenarios.some(scenario => scenario.id === settings.preset) ||
      !validIds(settings.closed, roadIds) || !validIds(settings.unavailableCare, careIds) ||
      !validRange(settings.shift, exerciseLimits.shift) || !validRange(settings.threshold, exerciseLimits.threshold)) {
    throw new Error("The scenario contains invalid closures, care sites, or settings.");
  }
  if (!places.has(journey?.from) || !places.has(journey?.to) || !audiences.includes(audience)) {
    throw new Error("The scenario contains an unknown trip location or review team.");
  }
  if (parsed.version === 1 && relief?.capacity !== undefined) {
    throw new Error("Capacity settings require a version 2 scenario file.");
  }
  const capacity = parsed.version === 2 ? readCapacity(relief?.capacity) : null;
  const budgets = capacity ? [0, 1, 2] : [1, 2];
  if (!budgets.includes(relief?.budget) || !validIds(relief.sites, outreachIds) || relief.sites.length > relief.budget) {
    throw new Error("The scenario contains an invalid relief plan.");
  }
  const { preset, closed, unavailableCare, shift, threshold } = settings;
  const exerciseSettings = { preset, closed, unavailableCare, shift, threshold };
  const planKey = [...relief.sites].sort().join(",");
  const plans = reliefChoices(scenarioAnalysis(exerciseSettings), threshold, relief.budget, capacity);
  const planIndex = plans.findIndex(plan => [...plan.sites].sort().join(",") === planKey);
  if (planIndex < 0) throw new Error("These outreach sites are unavailable in this exercise version.");
  return { settings: exerciseSettings, journey: { from: journey.from, to: journey.to }, budget: relief.budget, planIndex, audience, ...(capacity ? { capacity } : {}) };
}
