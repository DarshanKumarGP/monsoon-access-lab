import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import L from "leaflet";
import { ExternalLink, LocateFixed, Map as MapIcon, Maximize2, X } from "lucide-react";
import { pilot } from "../site/data/east-bengaluru.mjs";
import { minutes, whole } from "./exercise.mjs";
import { addReferenceLayer, facilityColor, locationOf, populationColors, streetContext, studyBounds } from "./map-data.mjs";
import { coverZoom, googleMapUrl } from "./map-viewport.mjs";

const tones = { road: "#526c6a", closed: "#f38480", access: "#87edc1", loss: "#ffd18f", outside: "#8aa6a7", drive: "#76e0c7", bus: "#f9c77d", metro: "#bb9cf5", relief: "#a4c6ff" };
const rail = pilot.services.find(service => service.mode === "metro");
const careSites = new Set(pilot.clinics.map(clinic => clinic.node));
const bounds = L.latLngBounds(studyBounds);
const mapViews = [["access", "Care access"], ["traffic", "Traffic"], ["population", "Population"], ["facilities", "Mapped care"]];
const referenceText = {
  population: "WorldPop · 2020 population estimates by grid cell.",
  facilities: "Mapped hospitals and clinics · OpenStreetMap reference.",
  exercise: "OpenStreetMap base · simplified exercise routes and sites."
};
const googleEmbed = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15552.922368910591!2d77.6930085!3d12.957091249999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae13b4551d0957%3A0x597894d77e1e4919!2sMarathahalli%2C%20Bengaluru%2C%20Karnataka%20560037!5e0!3m2!1sen!2sin!4v1796221408604!5m2!1sen!2sin";

function element(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

function addOverlay(group, analysis, layer, shownRoute, sites, streetTrip) {
  if (streetTrip) {
    const { normal, disruption, closed, endpoints } = streetTrip;
    if (normal) L.polyline(normal.coordinates, { color: tones.relief, weight: 7, opacity: .8 }).addTo(group);
    if (disruption && closed.length) L.polyline(disruption.coordinates, { color: tones.drive, weight: 4, dashArray: "5 6" }).addTo(group);
    if (closed.length) L.polyline(closed, { color: tones.closed, weight: 7 }).addTo(group);
    endpoints.forEach((point, index) => L.circleMarker(point, {
      radius: 6, weight: 2, color: "#102327", fillColor: "#fff", fillOpacity: 1
    }).bindTooltip(index ? "1st Cross Road" : "Doddanekkundi Main Road").addTo(group));
    return;
  }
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

function readView(instance) {
  return instance ? { center: instance.getCenter(), offset: instance.getZoom() - instance.getMinZoom() } : null;
}

function applyView(instance, view, focusBounds) {
  const { x, y } = instance.getSize();
  if (!x || !y) return;
  const extent = instance.project(bounds.getSouthEast(), 0).subtract(instance.project(bounds.getNorthWest(), 0));
  const minimum = Math.max(10, coverZoom(x, y, extent.x, extent.y) + .015);
  instance.setMinZoom(minimum);
  if (!view && focusBounds) {
    instance.fitBounds(focusBounds, { animate: false, padding: [16, 16] });
    return;
  }
  instance.setView(view?.center ?? bounds.getCenter(), minimum + Math.max(0, view?.offset ?? 0), { animate: false });
}

function MapSurface({ analysis, layer, setLayer, shownRoute, sites, map, initialView, expand, close, expandButton, headingId,
  googleMode, toggleGoogle, showEmbed, streetTrip }) {
  const host = useRef(null);
  const overlay = useRef(null);
  const [googleUrl, setGoogleUrl] = useState(() => googleMapUrl(bounds.getCenter().lat, bounds.getCenter().lng, 13));
  useEffect(() => {
    const instance = L.map(host.current, {
      preferCanvas: true, scrollWheelZoom: false, zoomSnap: 0, minZoom: 10, maxZoom: 18,
      attributionControl: false, maxBounds: bounds, maxBoundsViscosity: 1, zoomAnimation: false, inertia: false
    });
    L.control.attribution({ prefix: false }).addTo(instance);
    streetContext(instance);
    const updateLink = () => {
      const { lat, lng } = instance.getCenter();
      setGoogleUrl(googleMapUrl(lat, lng, instance.getZoom()));
    };
    instance.on("moveend zoomend", updateLink);
    applyView(instance, initialView, streetTrip?.bounds);
    map.current = instance;
    overlay.current = L.layerGroup().addTo(instance);
    const resize = new ResizeObserver(() => {
      const view = readView(instance);
      instance.invalidateSize({ pan: false });
      applyView(instance, view, streetTrip?.bounds);
    });
    resize.observe(host.current);
    return () => {
      resize.disconnect();
      instance.off("moveend zoomend", updateLink);
      instance.stop();
      instance.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    overlay.current.clearLayers();
    addOverlay(overlay.current, analysis, layer, shownRoute, sites, streetTrip);
  }, [analysis, layer, shownRoute, sites, streetTrip]);
  const title = streetTrip ? "Marathahalli street map" : "East Bengaluru";
  const legend = {
    streets: [["Normal route", tones.relief], ["Detour", tones.drive], ["Simulated closure", tones.closed]],
    traffic: [["Closed road", tones.closed], ["Heavy modeled traffic", tones.loss]],
    access: [["Care access lost", tones.loss], ["Exercise care site", tones.access], ["Closed road", tones.closed],
      ...(analysis?.disruption.unavailableCare.size ? [["Care site out of service", tones.closed]] : []),
      ...(sites.length ? [["Exercise relief site", tones.relief]] : [])],
    population: [["Under 500", populationColors[0]], ["500–1,499", populationColors[1]],
      ["1,500–3,499", populationColors[2]], ["3,500 or more", populationColors[3]]],
    facilities: [["Mapped healthcare facility", facilityColor]]
  }[layer];
  return <>
    <div className="panel-heading">
      <div className="title-with-icon"><MapIcon size={18} /><div><h2 id={headingId}>{title}</h2>
        <p>{googleMode ? "Google Maps reference · Marathahalli · online" : streetTrip ?
          "OpenStreetMap roads · modeled drive times." : referenceText[layer] ?? referenceText.exercise}</p></div></div>
      <div className="map-actions">
        {setLayer && <select className="map-select" aria-label="Map layer" disabled={googleMode} value={layer} onChange={event => setLayer(event.target.value)}>
          {mapViews.map(([id, label]) => <option value={id} key={id}>{label}</option>)}
        </select>}
        <button type="button" className="icon-button" aria-label="Reset map view" title="Reset map view" disabled={googleMode} onClick={() => applyView(map.current, null, streetTrip?.bounds)}><LocateFixed size={16} /></button>
        {expand && <button ref={expandButton} type="button" className="icon-button" aria-label="Expand map" title="Expand map" onClick={expand}><Maximize2 size={16} /></button>}
        {close && <button type="button" className="map-close" onClick={close} autoFocus><X size={16} />Close map</button>}
      </div>
    </div>
    <div className={"map-frame" + (googleMode ? " google-active" : "")}>
      <div className="map-canvas" ref={host} inert={googleMode} aria-label="Interactive East Bengaluru street map. Drag to pan or use the zoom controls." />
      {googleMode && showEmbed && <iframe src={googleEmbed} className="google-iframe"
        title="Google Maps reference for Marathahalli, Bengaluru" loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />}
    </div>
    <div className="map-footer">
      {googleMode ? <span className="map-key">Google’s public map reference. Exercise layers are available in the exercise map.</span> :
        <div className="map-key" aria-label="Map legend">{legend.map(([label, tone]) =>
        <span key={label}><i style={{ "--swatch": tone }} />{label}</span>)}
      </div>}
      <div className="map-actions">
        <button className="text-button" type="button" aria-pressed={googleMode} onClick={toggleGoogle}>
          {googleMode ? "Back to exercise map" : "Google map reference"}
        </button>
        <a className="google-map-link" href={googleUrl} target="_blank" rel="noreferrer" title="Open the exercise map area in a new tab for geographic reference">
          Open in Google Maps <ExternalLink size={13} aria-hidden="true" />
        </a>
      </div>
    </div>
  </>;
}

export function MapPanel({ analysis, layer, setLayer, shownRoute, sites = [], streetTrip }) {
  const [expanded, setExpanded] = useState(false);
  const [googleMode, setGoogleMode] = useState(false);
  const inlineMap = useRef(null);
  const largeMap = useRef(null);
  const dialog = useRef(null);
  const expandButton = useRef(null);
  const expandedFrom = useRef(null);
  const heading = useId();
  const props = { analysis, layer, setLayer, shownRoute, sites, streetTrip, googleMode, toggleGoogle: () => setGoogleMode(value => !value) };

  useLayoutEffect(() => {
    if (expanded) dialog.current.showModal();
  }, [expanded]);

  function close() {
    const view = readView(largeMap.current);
    if (view) applyView(inlineMap.current, view);
    dialog.current.close();
    setExpanded(false);
    expandButton.current?.focus();
  }

  return <>
    <section className="panel map-panel" aria-label={streetTrip ? "Marathahalli street map" : "East Bengaluru map"}>
      <MapSurface {...props} map={inlineMap} showEmbed={!expanded} expandButton={expandButton} expand={() => {
        expandedFrom.current = readView(inlineMap.current);
        setExpanded(true);
      }} />
    </section>
    {expanded && <dialog className="map-dialog panel map-panel" ref={dialog} aria-labelledby={heading} onCancel={event => {
      event.preventDefault();
      close();
    }}>
      <MapSurface {...props} map={largeMap} showEmbed initialView={expandedFrom.current} headingId={heading} close={close} />
    </dialog>}
  </>;
}
