import { distanceKm, nearestStreetPoint, searchStreets, streetPath } from "./street-routing.mjs";
import { closureOptions } from "./street-pilot.mjs";

export const areas = {
  marathahalli: { name: "Marathahalli", places: [
    { id: "dod", name: "Doddanekkundi Main Road", location: [12.9583883,77.6912121] },
    { id: "cross", name: "1st Cross Road", location: [12.9556272,77.7028643] },
    { id: "varthur", name: "Varthur Road", location: [12.9570067,77.6997776] }
  ], closures: closureOptions },
  hoodi: { name: "Hoodi", places: [
    { id: "circle", name: "Hoodi Circle bus stop", location: [12.9923439,77.7162959], kind: "bus" },
    { id: "hoodimetro", name: "Hoodi Metro entrance", location: [12.9889399,77.7112405], kind: "metro" },
    { id: "bhoruka", name: "Bhoruka Steel bus stop", location: [12.9928984,77.7055427], kind: "bus" },
    { id: "rajapalya", name: "Rajapalya bus stop", location: [12.9913858,77.7211626], kind: "bus" },
    { id: "garuda", name: "Garudacharpalya Metro entrance A", location: [12.9935502,77.7038859], kind: "metro" },
    { id: "clinic", name: "Sai Kripa Nursing Home", location: [12.993824,77.7029], kind: "clinic" }
  ], closures: [
    { id: 1154414876, label: "Whitefield Road segment" },
    { id: 82904910, label: "Whitefield Road near the clinic" },
    { id: 81524113, label: "Hoodi Main Road segment" }
  ]}
};

export function areaTrip(data, area, origin, destination, mode, closure) {
  const { places, name } = areas[area];
  const profile = ["bus","metro"].includes(mode) ? "walk" : mode;
  const ways = data.ways.filter(w => w[5] === profile);
  const eligible = new Set(ways.flatMap(w => w[4].flat()));
  function snap(place) {
    const node = nearestStreetPoint(data, place.location, eligible);
    const offset = node === undefined ? Infinity : distanceKm(data.points[node], place.location);
    return { place, node, offset };
  }
  const start = snap(places.find(p => p.id === origin));
  const candidates = (profile !== mode ? places.filter(p => p.kind === mode) : places.filter(p => p.id === destination)).map(snap);
  function find(closed) {
    const paths = searchStreets(data, start.node, closed, profile);
    let best = null;
    for (const end of candidates) {
      if (start.offset > .12 || end.offset > .12) continue;
      const route = streetPath(data, paths, end.node);
      if (!route) continue;
      const linkDistance = start.place.id === end.place.id ? 0 : start.offset + end.offset;
      const minutes = route.minutes + linkDistance * 60 / 4.8;
      if (!best || minutes < best.minutes) best = { ...route, minutes, distance: route.distance + linkDistance, end };
    }
    return best;
  }
  const normal = find(null), disruption = closure ? find(closure) : normal;
  const closed = data.ways.find(w => w[0] === closure && w[5] === profile);
  const end = disruption?.end ?? normal?.end ?? candidates[0];
  return { normal, disruption, endpoints: [start.place.location, end.place.location], endpointNames: [start.place.name,end.place.name],
    start, areaName: name, profile, streets: ways.flatMap(w => w[4].map(part => part.map(id => data.points[id]))), closed: closed?.[4].map(part => part.map(id => data.points[id])) ?? [],
    bounds: [[data.bounds[1],data.bounds[0]],[data.bounds[3],data.bounds[2]]] };
}
