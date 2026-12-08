import { pilot } from "../site/data/east-bengaluru.mjs";
import { exerciseLimits } from "./exercise.mjs";

export const roles = ["reporter", "reviewer", "coordinator", "admin"];
export const canReview = role => ["reviewer", "coordinator", "admin"].includes(role);
export const canCoordinate = role => ["coordinator", "admin"].includes(role);
export function validateSharedSettings(value) {
  const ids = (list, known) => Array.isArray(list) && list.length <= known.length && new Set(list).size === list.length && list.every(id => known.includes(id));
  const range = (n, limit) => Number.isInteger(n) && n >= limit.min && n <= limit.max && (n - limit.min) % limit.step === 0;
  if (!value || !pilot.scenarios.some(s => s.id === value.preset) ||
    !ids(value.closed, pilot.roads.map(r => r.id)) || !ids(value.unavailableCare, pilot.clinics.map(c => c.node)) ||
    !range(value.shift, exerciseLimits.shift) || !range(value.threshold, exerciseLimits.threshold)) throw new Error("Invalid shared scenario settings.");
  return { preset: value.preset, closed: [...value.closed], unavailableCare: [...value.unavailableCare], shift: value.shift, threshold: value.threshold };
}
