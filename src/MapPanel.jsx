import React, { useEffect, useRef } from "react";
import L from "leaflet";
import { LocateFixed, Map as MapIcon } from "lucide-react";
import { pilot } from "../site/data/east-bengaluru.mjs";
import { minutes, whole } from "./exercise.mjs";
import { addReferenceLayer, facilityColor, locationOf, populationColors, streetContext, studyBounds } from "./map-data.mjs";

const tones = { road: "#526c6a", closed: "#f38480", access: "#87edc1", loss: "#ffd18f", outside: "#8aa6a7", drive: "#76e0c7", bus: "#f9c77d", metro: "#bb9cf5", relief: "#a4c6ff" };
const rail = pilot.services.find(service => service.mode === "metro");
const careSites = new Set(pilot.clinics.map(clinic => clinic.node));
const bounds = L.latLngBounds(studyBounds);
const focusBounds = L.latLngBounds([[12.919, 77.664], [13.012, 77.757]]);
const mapViews = [["access", "Care access"], ["traffic", "Traffic"], ["population", "Population"], ["facilities", "Mapped care"]];
const referenceText = {
  population: "WorldPop · 2020 population estimates by grid cell.",
  facilities: "Mapped hospitals and clinics · OpenStreetMap reference.",
  exercise: "OpenStreetMap base · simplified exercise routes and sites."
};

function element(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

function addOverlay(group, analysis, layer, shownRoute, sites) {
  if (layer === "population" || layer === "facilities") {
    addReferenceLayer(group, layer);
    return;
  }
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
    const closed = analysis.disruption.unavailableCare.has(place.id);
    const relief = sites.includes(place.id);
    const tone = closed ? tones.closed : relief ? tones.relief : clinic || place.covered ? tones.access : place.lost ? tones.loss : tones.outside;
    const pin = element("span", closed ? "×" : clinic ? "+" : relief ? "•" : "", "place-pin");
    pin.style.setProperty("--pin", tone);
    const marker = L.marker(locationOf(place.id), {
      icon: L.divIcon({ html: pin, className: "place-icon", iconSize: [19, 19], iconAnchor: [9, 9] }),
      alt: place.name, title: place.name + (closed ? " · exercise care site out of service" : "")
    }).addTo(group);
    const popup = document.createElement("div");
    popup.append(element("strong", place.name), element("p", whole.format(place.residents) + " modeled residents"),
      element("p", "Modeled access to care: " + minutes(place.minutes)));
    if (closed) popup.append(element("p", "Care site out of service in this exercise."));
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
      attributionControl: false, maxBounds: bounds.pad(.35), maxBoundsViscosity: .8
    });
    L.control.attribution({ prefix: false }).addTo(instance);
    streetContext(instance);
    instance.fitBounds(focusBounds, { padding: [12, 16] });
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
  const legend = {
    traffic: [["Closed road", tones.closed], ["Heavy modeled traffic", tones.loss]],
    access: [["Care access lost", tones.loss], ["Exercise care site", tones.access], ["Closed road", tones.closed],
      ...(analysis.disruption.unavailableCare.size ? [["Care site out of service", tones.closed]] : []),
      ...(sites.length ? [["Exercise relief site", tones.relief]] : [])],
    population: [["Under 500", populationColors[0]], ["500–1,499", populationColors[1]],
      ["1,500–3,499", populationColors[2]], ["3,500 or more", populationColors[3]]],
    facilities: [["Mapped healthcare facility", facilityColor]]
  }[layer];
  return <section className="panel map-panel" aria-label="East Bengaluru map">
    <div className="panel-heading">
      <div className="title-with-icon"><MapIcon size={18} /><div><h2>East Bengaluru</h2><p>{referenceText[layer] ?? referenceText.exercise}</p></div></div>
      <div className="map-actions">
        {setLayer && <select className="map-select" aria-label="Map layer" value={layer} onChange={event => setLayer(event.target.value)}>
          {mapViews.map(([id, label]) => <option value={id} key={id}>{label}</option>)}
        </select>}
        <button type="button" className="icon-button" aria-label="Reset map view" onClick={() => map.current.fitBounds(focusBounds, { padding: [12, 16] })}><LocateFixed size={16} /></button>
      </div>
    </div>
    <div className="map-canvas" ref={host} aria-label="Interactive East Bengaluru street map. Drag to pan or use the zoom controls." />
    <div className="map-key" aria-label="Map legend">{legend.map(([label, tone]) =>
      <span key={label}><i style={{ "--swatch": tone }} />{label}</span>)}
    </div>
  </section>;
}
