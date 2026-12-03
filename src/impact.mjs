import { pilot } from "../site/data/east-bengaluru.mjs";
import { evaluateAccess } from "./exercise.mjs";

const assets = [
  ...pilot.roads.map(road => ({ id: road.id, name: road.name, field: "closed", recovery: "Reopen", failure: "Close" })),
  ...pilot.clinics.map(site => ({ id: site.node, name: site.name, field: "unavailableCare", recovery: "Restore", failure: "Suspend" }))
];

function outcome({ coverage, disruption, heavy }) {
  return { covered: coverage.covered, total: coverage.total, unserved: disruption.unmetTrips, heavy: heavy.length,
    open: disruption.roads.length - disruption.closed.size };
}

export function compareImpacts(settings, active, direction) {
  const recovery = direction === "recovery";
  const before = outcome(active);
  const cases = assets.filter(asset => settings[asset.field].includes(asset.id) === recovery).map(asset => {
    const affected = settings[asset.field];
    const next = { ...settings, [asset.field]: recovery ? affected.filter(id => id !== asset.id) : [...affected, asset.id] };
    const comparison = evaluateAccess(next);
    const after = outcome(comparison);
    const communities = comparison.coverage.rows.flatMap((place, index) => {
      const previous = active.coverage.rows[index];
      if (previous.covered === place.covered) return [];
      return [{ id: place.id, name: place.name, residents: place.residents, before: previous.minutes,
        after: place.minutes, gained: place.covered }];
    });
    return {
      id: asset.field + "/" + asset.id,
      label: asset[direction] + " " + asset.name,
      next, after, communities,
      careChange: after.covered - before.covered,
      tripsChange: after.unserved - before.unserved
    };
  });
  return { before, cases };
}

export function rankImpacts(cases, direction, metric) {
  const sign = direction === "recovery" ? 1 : -1;
  const priority = result => metric === "road" ? -result.tripsChange : result.careChange;
  return [...cases].sort((a, b) => sign * (priority(b) - priority(a) || b.careChange - a.careChange) || a.label.localeCompare(b.label));
}
