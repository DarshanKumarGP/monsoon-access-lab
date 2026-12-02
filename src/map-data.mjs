import L from "leaflet";
import streets from "./data/openstreetmap-east.json";
import population from "./data/worldpop-east.json";

const coordinatesByName = new Map(streets.localities.map(([lat, lon, name]) => [name, [lat, lon]]));
const anchors = {
  krp: "KR Puram", mah: "Mahadevapura", hoodi: "Hoodi", seetha: "Sitaramapalya", kund: "Kundalahalli",
  itpl: [12.9875, 77.7363], white: "Whitefield", var: "Varthur", nall: "Nallurahalli",
  mun: [12.9513, 77.714], mara: "Marathahalli", kad: [12.9397, 77.6928],
  bell: "Bellanduru", yem: "Yemaluru", hal: "HAL Township", har: [12.9176, 77.6664]
};
const points = new Map(Object.entries(anchors).map(([id, place]) =>
  [id, typeof place === "string" ? coordinatesByName.get(place) : place]));

export const locationOf = id => points.get(id);
export const studyBounds = [[streets.bounds[1], streets.bounds[0]], [streets.bounds[3], streets.bounds[2]]];
export const populationColors = ["#37566f", "#406f8e", "#518fb0", "#85d3df"];
export const facilityColor = "#a5bafb";

function tooltip(name, detail) {
  const content = document.createElement("div");
  const label = document.createElement("strong");
  label.textContent = name;
  const body = document.createElement("p");
  body.textContent = detail;
  content.append(label, body);
  return content;
}

export function streetContext(map) {
  const behind = map.createPane("street-context");
  behind.style.zIndex = "300";
  L.polygon(streets.water, { color: "#375c64", weight: 1, fillColor: "#1a3e4b", fillOpacity: .78,
    interactive: false, pane: "street-context" }).addTo(map);
  for (const [kind, paths] of Object.entries(streets.roads)) {
    if (!paths.length) continue;
    const major = ["trunk", "motorway", "primary"].includes(kind);
    L.polyline(paths, { color: major ? "#7b725d" : "#4d6870", weight: major ? 1.7 : kind === "minor" ? .68 : 1.05,
      opacity: major ? .8 : .67, interactive: false, pane: "street-context" }).addTo(map);
  }
  map.attributionControl.addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a>');
  map.attributionControl.addAttribution('<a href="https://hub.worldpop.org/geodata/summary?id=36811">WorldPop 2020</a>');
}

export function addReferenceLayer(group, kind) {
  if (kind === "population") {
    for (const [west, south, east, north, count] of population.cells) {
      const level = count < 500 ? 0 : count < 1500 ? 1 : count < 3500 ? 2 : 3;
      L.rectangle([[south, west], [north, east]], {
        color: populationColors[level], weight: .7, fillOpacity: .47
      }).bindPopup(tooltip(count.toLocaleString("en-IN") + " estimated residents", "WorldPop 2020 · approximately 1 km cell")).addTo(group);
    }
  }
  if (kind === "facilities") {
    for (const [lat, lon, name, type] of streets.care) {
      const label = document.createElement("span");
      label.textContent = name;
      L.circleMarker([lat, lon], { radius: type === "hospital" ? 4.3 : 3,
        color: facilityColor, weight: .9, fillOpacity: .55
      }).bindTooltip(label)
        .bindPopup(tooltip(name, "Mapped as " + (type === "doctors" ? "a doctor's office" : "a " + type) + " in OpenStreetMap. Current service and hours are unverified.")).addTo(group);
    }
  }
}
