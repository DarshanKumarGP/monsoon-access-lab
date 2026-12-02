import { pilot } from "../site/data/east-bengaluru.mjs";

const references = new Map(pilot.nodes.map(place => [
  place.id, [13.025 - place.y / 580 * .119, 77.646 + place.x / 980 * .136]
]));

export const locationOf = id => references.get(id);

export function streetContext(map) {
  map.attributionControl.addAttribution("Illustrative coordinates");
}
