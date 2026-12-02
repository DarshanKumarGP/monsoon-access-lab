import React, { useEffect, useRef } from "react";
import L from "leaflet";
import { LocateFixed, Map as MapIcon } from "lucide-react";
import { pilot } from "../site/data/east-bengaluru.mjs";
import { minutes, whole } from "./exercise.mjs";
import { locationOf, streetContext } from "./map-data.mjs";

const tones = { road: "#526c6a", closed: "#f38480", access: "#87edc1", loss: "#ffd18f", outside: "#8aa6a7", drive: "#76e0c7", bus: "#f9c77d", metro: "#bb9cf5", relief: "#a4c6ff" };
const rail = pilot.services.find(service => service.mode === "metro");
const careSites = new Set(pilot.clinics.map(clinic => clinic.node));
const bounds = L.latLngBounds([[12.906, 77.646], [13.025, 77.782]]);

function element(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

function addOverlay(group, analysis, layer, shownRoute, sites) {
  const line = (ids, options) => L.polyline(ids.map(locationOf), options).addTo(group);
  for (const road of analysis.disruption.roads) {
    const heavy = layer === "traffic" && road.ratio >= .85;
    const path = line([road.from, road.to], {
      color: road.closed ? tones.closed : heavy ? tones.loss : tones.road,
      opacity: road.closed || heavy ? .95 : .58, weight: road.closed || heavy ? 3.5 : 2,
      dashArray: road.closed ? "7 7" : undefined
    });
    path.bindTooltip(element("span", road.name + (road.closed ? " · Closed in exercise" : " · " + minutes(road.minutes))));
  }
  line(rail.stops, { color: tones.metro, weight: 2, opacity: .75, dashArray: "4 6", interactive: false });
  if (shownRoute) {
    if (shownRoute.mode === "drive") line(shownRoute.nodes, { color: tones.drive, weight: 5 });
    else {
      line(shownRoute.access.nodes, { color: "#d5e8e6", weight: 3, dashArray: "4 6" });
      line(shownRoute.ride, { color: tones[shownRoute.mode], weight: 5 });
      line(shownRoute.egress.nodes, { color: "#d5e8e6", weight: 3, dashArray: "4 6" });
    }
  }

  for (const place of analysis.communities) {
    const clinic = careSites.has(place.id);
    const relief = sites.includes(place.id);
    const tone = relief ? tones.relief : clinic || place.covered ? tones.access : place.lost ? tones.loss : tones.outside;
    const pin = element("span", clinic ? "+" : relief ? "•" : "", "place-pin");
    pin.style.setProperty("--pin", tone);
    const marker = L.marker(locationOf(place.id), {
      icon: L.divIcon({ html: pin, className: "place-icon", iconSize: [19, 19], iconAnchor: [9, 9] }),
      alt: place.name, title: place.name
    }).addTo(group);
    const popup = document.createElement("div");
    popup.append(element("strong", place.name), element("p", whole.format(place.residents) + " modeled residents"),
      element("p", "Modeled access to care: " + minutes(place.minutes)));
    marker.bindPopup(popup);
    if (["krp", "white", "mara", "bell", "var", "itpl"].includes(place.id)) {
      marker.bindTooltip(element("span", place.name), { permanent: true, direction: "top", className: "place-label", offset: [0, -9] });
    }
  }
}

export function MapPanel({ analysis, layer, setLayer, shownRoute, sites = [] }) {
  const host = useRef(null);
  const map = useRef(null);
  const overlay = useRef(null);
  useEffect(() => {
    const instance = L.map(host.current, {
      preferCanvas: true, scrollWheelZoom: false, zoomSnap: .5, minZoom: 10, maxZoom: 18,
      attributionControl: false
    });
    L.control.attribution({ prefix: false }).addTo(instance);
    streetContext(instance);
    instance.fitBounds(bounds, { padding: [14, 20] });
    map.current = instance;
    overlay.current = L.layerGroup().addTo(instance);
    const resize = new ResizeObserver(() => instance.invalidateSize({ pan: false }));
    resize.observe(host.current);
    return () => { resize.disconnect(); instance.remove(); };
  }, []);
  useEffect(() => {
    overlay.current.clearLayers();
    addOverlay(overlay.current, analysis, layer, shownRoute, sites);
  }, [analysis, layer, shownRoute, sites]);
  const legend = layer === "traffic"
    ? [["Closed road", tones.closed], ["Heavy modeled traffic", tones.loss]]
    : [["Care access lost", tones.loss], ["Care site", tones.access], ["Closed road", tones.closed], ...(sites.length ? [["Relief site", tones.relief]] : [])];
  return <section className="panel map-panel" aria-label="East Bengaluru map">
    <div className="panel-heading">
      <div className="title-with-icon"><MapIcon size={18} /><div><h2>East Bengaluru</h2><p>Drag to pan. Use + or − to zoom.</p></div></div>
      <div className="map-actions">
        {setLayer && <div className="segmented" aria-label="Map view">
          <button type="button" aria-pressed={layer === "access"} onClick={() => setLayer("access")}>Access</button>
          <button type="button" aria-pressed={layer === "traffic"} onClick={() => setLayer("traffic")}>Traffic</button>
        </div>}
        <button type="button" className="icon-button" aria-label="Reset map view" onClick={() => map.current.fitBounds(bounds, { padding: [14, 20] })}><LocateFixed size={16} /></button>
      </div>
    </div>
    <div className="map-canvas" ref={host} aria-label="Interactive map with modeled road and care overlays" />
    <div className="map-key" aria-label="Map legend">{legend.map(([label, tone]) =>
      <span key={label}><i style={{ "--swatch": tone }} />{label}</span>)}
    </div>
  </section>;
}
