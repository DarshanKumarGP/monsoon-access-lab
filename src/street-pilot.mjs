import { nearestStreetPoint, routeOnStreets } from "./street-routing.mjs";

export const closureOptions = [
  { id: 426988256, label: "Varthur Road eastbound segment" },
  { id: 1259593804, label: "Varthur Road western approach" },
  { id: 1091238150, label: "Doddanekkundi Main Road access" }
];

export const streetPlaces = [
  { id: "dod", name: "Doddanekkundi Main Road", location: [12.958, 77.690] },
  { id: "cross", name: "1st Cross Road", location: [12.956, 77.703] },
  { id: "varthur", name: "Varthur Road", location: [12.95685, 77.69972] }
];
const places = new Map(streetPlaces.map(place => [place.id, place]));

export function streetPilotTrip(data, closure, origin = "dod", destination = "cross") {
  const start = places.get(origin), end = places.get(destination);
  const from = nearestStreetPoint(data, start.location);
  const to = nearestStreetPoint(data, end.location);
  const findRoute = closed => from === to ? null : routeOnStreets(data, from, to, closed);
  const normal = findRoute(null);
  const closedWay = data.ways.find(([id]) => id === closure);
  return {
    normal,
    disruption: closedWay ? findRoute(closure) : normal,
    closed: closedWay?.[4].map(part => part.map(id => data.points[id])) ?? [],
    endpoints: [data.points[from], data.points[to]],
    endpointNames: [start.name, end.name],
    bounds: [[data.bounds[1], data.bounds[0]], [data.bounds[3], data.bounds[2]]]
  };
}
