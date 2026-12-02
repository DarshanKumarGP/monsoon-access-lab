import { nearestStreetPoint, routeOnStreets } from "./street-routing.mjs";

export const closureOptions = [
  { id: 426988256, label: "Varthur Road eastbound segment" },
  { id: 1259593804, label: "Varthur Road western approach" },
  { id: 1091238150, label: "Doddanekkundi Main Road access" }
];

export function streetPilotTrip(data, closure) {
  const from = nearestStreetPoint(data, [12.958, 77.690]);
  const to = nearestStreetPoint(data, [12.956, 77.703]);
  const normal = routeOnStreets(data, from, to);
  const closedWay = data.ways.find(([id]) => id === closure);
  return {
    normal,
    disruption: closedWay ? routeOnStreets(data, from, to, closure) : normal,
    closed: closedWay?.[4].map(part => part.map(id => data.points[id])) ?? [],
    endpoints: [data.points[from], data.points[to]],
    bounds: [[data.bounds[1], data.bounds[0]], [data.bounds[3], data.bounds[2]]]
  };
}
