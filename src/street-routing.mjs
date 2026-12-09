import { extractPath, shortestPaths } from "../site/model.mjs";

const radians = Math.PI / 180;

export function distanceKm([lat1, lon1], [lat2, lon2]) {
  const latDistance = (lat2 - lat1) * radians;
  const lonDistance = (lon2 - lon1) * radians;
  const a = Math.sin(latDistance / 2) ** 2
    + Math.cos(lat1 * radians) * Math.cos(lat2 * radians) * Math.sin(lonDistance / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

export function nearestStreetPoint(data, location, candidates = data.points.keys()) {
  let closest, distance = Infinity;
  for (const index of candidates) {
    const point = data.points[index];
    const candidate = distanceKm(point, location);
    if (candidate >= distance) continue;
    distance = candidate;
    closest = index;
  }
  return closest;
}

export function searchStreets(data, from, closedWay = null, mode = "drive") {
  const graph = new Map(data.points.map((_, index) => [index, []]));
  for (const [way, , speed, direction, parts, allowedMode = "drive"] of data.ways) {
    if (allowedMode !== mode || way === closedWay) continue;
    for (const part of parts) {
      for (let index = 1; index < part.length; index++) {
        const a = part[index - 1], b = part[index];
        const distance = distanceKm(data.points[a], data.points[b]);
        const edge = { way, distance, minutes: distance * 60 / speed };
        if (direction >= 0) graph.get(a).push({ ...edge, to: b });
        if (direction <= 0) graph.get(b).push({ ...edge, to: a });
      }
    }
  }
  return shortestPaths(graph, from);
}

export function streetPath(data, paths, to) {
  const path = extractPath(paths, to);
  if (!path) return null;
  return {
    ...path,
    distance: path.steps.reduce((total, step) => total + step.distance, 0),
    coordinates: path.nodes.map(node => data.points[node])
  };
}

export function routeOnStreets(data, from, to, closedWay = null, mode = "drive") {
  return streetPath(data, searchStreets(data, from, closedWay, mode), to);
}
