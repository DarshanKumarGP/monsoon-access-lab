import { compareCareTimes, namedClosures, normalTravelChoices, places } from "./exercise.mjs";

export function compareTravelModes(analysis, travel, from, to) {
  const baseline = new Map(normalTravelChoices(from, to).routes.map(route => [route.id, route.path]));
  return travel.routes.map(({ id, label, path }) => {
    const normal = baseline.get(id);
    const steps = normal?.steps ?? (normal ? [...normal.access.steps, ...normal.egress.steps] : []);
    const links = [...steps.map(step => step.road), ...(normal?.drivenRoads ?? [])];
    const change = normal && path ? compareCareTimes(normal.minutes, path.minutes).label :
      normal ? "Route unavailable" : path ? "Route becomes available" : "No route in either case";
    return {
      id, label,
      normal: normal?.minutes ?? Infinity,
      scenario: path?.minutes ?? Infinity,
      change,
      affected: namedClosures(links.filter(road => analysis.disruption.closed.has(road)))
    };
  });
}

export function tripLegs(path, { from, to }) {
  const section = (label, start, end, minutes) =>
    ({ label, start: places.get(start), end: places.get(end), minutes });
  if (path.mode === "drive" || path.mode === "walk") {
    const label = path.mode === "drive" ? "Road" : "Walk";
    return path.steps.map(step => section(label, step.from, step.to, step.minutes));
  }
  return [
    section("Walk to boarding point", from, path.board, path.access.minutes),
    section("Wait", path.board, path.board, path.wait),
    section("Ride " + path.service, path.board, path.leave, path.onBoard),
    section("Walk to destination", path.leave, to, path.egress.minutes)
  ].filter(leg => leg.minutes > 0);
}

export function preferredTravelReason(travel) {
  const best = travel.preference;
  if (!best) return "";
  if (best.id === "walk") return "The walking route is as fast as the exercise’s preferred motorized option or faster.";
  if (best.id === "drive") return "No modeled transit option is within two minutes of the road estimate.";
  const road = travel.routes.find(route => route.id === "drive").path;
  if (!road) return "A modeled transit connection is available while the road trip is disconnected.";
  if (best.path.minutes <= road.minutes) return "The suggested transit option matches or beats the road estimate.";
  return "The exercise favors transit when it takes up to two minutes longer than the road trip.";
}
