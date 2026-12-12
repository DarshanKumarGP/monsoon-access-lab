import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import L from "leaflet";
import { ExternalLink, LocateFixed, Map as MapIcon, Maximize2, X } from "lucide-react";
import { pilot } from "../site/data/east-bengaluru.mjs";
import { minutes, whole } from "./exercise.mjs";
import { addReferenceLayer, facilityColor, locationOf, populationColors, streetContext, studyBounds } from "./map-data.mjs";
import { googleMapUrl } from "./map-viewport.mjs";
import { positionMapLabels } from "./map-labels.mjs";

const tones = { road: "#526c6a", closed: "#f38480", access: "#87edc1", loss: "#ffd18f", outside: "#8aa6a7",
  drive: "#76e0c7", bus: "#f9c77d", metro: "#bb9cf5", relief: "#a4c6ff", restored: "#aef28c", walk: "#9aeafb", detour: "#57a5ff" };
const rail = pilot.services.find(service => service.mode === "metro");
const careSites = new Set(pilot.clinics.map(clinic => clinic.node));
const bounds = L.latLngBounds(studyBounds);
const communityBounds = L.latLngBounds(pilot.nodes.map(place => locationOf(place.id)));
const mapViews = [["access", "Care access"], ["traffic", "Traffic"], ["population", "Population"], ["facilities", "Mapped care"]];
const referenceText = {
  population: "WorldPop · 2020 population estimates by grid cell.",
  facilities: "Mapped hospitals and clinics · select a point for its name.",
  exercise: "OpenStreetMap base · simplified exercise routes and sites."
};
const googleEmbed = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15552.922368910591!2d77.6930085!3d12.957091249999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae13b4551d0957%3A0x597894d77e1e4919!2sMarathahalli%2C%20Bengaluru%2C%20Karnataka%20560037!5e0!3m2!1sen!2sin!4v1796221408604!5m2!1sen!2sin";

function element(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

function addPoint(group, point, name, tone, symbol = "") {
  const pin = element("span", symbol, "place-pin");
  pin.style.setProperty("--pin", tone);
  const label = element("span", name, "place-label");
  label.setAttribute("aria-hidden", "true");
  const content = document.createElement("span");
  content.append(element("span", "", "place-label-line"), pin, label);
  const marker = L.marker(point, {
    icon: L.divIcon({ html: content, className: "place-icon", iconSize: [18, 18], iconAnchor: [9, 9] }),
    title: name
  }).addTo(group);
  marker.getElement().setAttribute("aria-label", name);
  return marker;
}

function layoutLabels(instance, group) {
  const labels = [];
  group.eachLayer(marker => {
    const label = marker.getElement?.()?.querySelector(".place-label");
    if (!label) return;
    const { x, y } = instance.latLngToContainerPoint(marker.getLatLng());
    labels.push({ label, x, y, w: label.offsetWidth, h: label.offsetHeight });
  });
  const size = instance.getSize();
  positionMapLabels(labels, size.x, size.y).forEach(([x, y], index) => {
    const { label, w, h } = labels[index];
    label.style.transform = "translate(" + x + "px," + y + "px)";
    const line = label.parentNode.querySelector(".place-label-line");
    const dx = Math.max(x, Math.min(0, x + w));
    const dy = Math.max(y, Math.min(0, y + h));
    line.style.width = Math.hypot(dx, dy) + "px";
    line.style.transform = "rotate(" + Math.atan2(dy, dx) + "rad)";
  });
}

function addOverlay(group, analysis, layer, shownRoute, relief, streetTrip, streetView) {
  if (streetTrip) {
    const { normal, disruption, closed } = streetTrip;
    const route = streetView === "normal" ? normal : disruption;
    const endpoints = [streetTrip.start.place.location, route?.end.place.location ?? streetTrip.endpoints[1]];
    const names = [streetTrip.start.place.name, route?.end.place.name ?? streetTrip.endpointNames[1]];
    L.polyline(streetTrip.streets, { color: "#719298", weight: 1.4, opacity: .65, interactive: false }).addTo(group);
    L.rectangle(streetTrip.bounds, { color: "#e2bb7c", weight: 2, dashArray: "7 5", fill: false, interactive: false }).addTo(group);
    if (route && endpoints[0] !== endpoints[1]) {
      for (const [point, node] of [[endpoints[0], route.coordinates[0]], [endpoints[1], route.coordinates.at(-1)]]) {
        L.polyline([point,node], { color: "#f1ead7", weight: 3, dashArray: "2 4", interactive: false }).addTo(group);
      }
      L.polyline(route.coordinates, { color: "#0d1c34", weight: 10, interactive: false }).addTo(group);
      L.polyline(route.coordinates, { color: tones.detour, weight: 5.5, interactive: false }).addTo(group);
    }
    if (streetView === "disrupted" && closed.length) {
      L.polyline(closed, { color: tones.closed, weight: 7 }).bindTooltip("Simulated road closure").addTo(group);
    }
    endpoints.forEach((point, index) => {
      if (index && point === endpoints[0]) return;
      const name = names[index];
      addPoint(group, point, name, index ? "#f3f8ff" : tones.detour, index ? "B" : "A").bindPopup(element("strong", name));
    });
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
    if (shownRoute.mode === "drive" || shownRoute.mode === "walk") {
      line(shownRoute.nodes, { color: "#0d1c25", weight: 8, interactive: false });
      line(shownRoute.nodes, { color: tones[shownRoute.mode], weight: 4.5,
        dashArray: shownRoute.mode === "walk" ? "3 7" : undefined });
    }
    else {
      line(shownRoute.access.nodes, { color: "#d5e8e6", weight: 3, dashArray: "4 6" });
      line(shownRoute.ride, { color: tones[shownRoute.mode], weight: 5 });
      line(shownRoute.egress.nodes, { color: "#d5e8e6", weight: 3, dashArray: "4 6" });
    }
  }

  for (const place of relief?.communities ?? analysis.communities) {
    const clinic = careSites.has(place.id);
    const closed = analysis.disruption.unavailableCare.has(place.id);
    const outreach = relief?.reachable.includes(place.id);
    const tone = closed ? tones.closed : outreach ? tones.relief : place.restored ? tones.restored :
      clinic || place.covered ? tones.access : place.lost ? tones.loss : tones.outside;
    const marker = addPoint(group, locationOf(place.id), place.name, tone, closed ? "×" : outreach ? "•" : clinic ? "+" : place.restored ? "✓" : "");
    const popup = document.createElement("div");
    popup.append(element("strong", place.name), element("p", whole.format(place.residents) + " modeled residents"),
      element("p", "Modeled access to care: " + minutes(place.minutes)));
    if (relief) {
      popup.append(element("p", "Without this plan: " + minutes(place.before)));
      const row = relief.allocation?.rows.find(r => r.id === place.id);
      if (row) popup.append(element("p", row.served + " of " + row.requests + " requests served this shift."));
      if (place.restored) popup.append(element("p", "Newly within the travel-time target."));
      if (outreach) popup.append(element("p", "Reachable outreach site in this scenario."));
    }
    if (closed) popup.append(element("p", "Care site out of service in this exercise."));
    marker.bindPopup(popup);
  }
}

function fitPadding(instance) {
  const size = instance.getSize();
  return L.point(Math.min(62, size.x * .12), Math.min(42, size.y * .15));
}

function readView(map) {
  if (!map) return null;
  const { instance, target } = map;
  const center = instance.getCenter();
  const offset = instance.getZoom() - instance.getBoundsZoom(target, false, fitPadding(instance).multiplyBy(2));
  return Math.abs(offset) < .001 && center.equals(target.getCenter(), .00015) ? null : { center, offset };
}

function applyView(map, view) {
  const { instance, target } = map;
  const { x, y } = instance.getSize();
  if (!x || !y) return;
  const padding = fitPadding(instance);
  if (view) instance.setView(view.center, instance.getBoundsZoom(target, false, padding.multiplyBy(2)) + view.offset, { animate: false });
  else instance.fitBounds(target, { animate: false, padding });
}

function MapSurface({ analysis, layer, setLayer, shownRoute, relief, map, initialView, expand, close, expandButton, headingId,
  googleMode, toggleGoogle, showEmbed, streetTrip, streetView, setStreetView }) {
  const host = useRef(null);
  const overlay = useRef(null);
  const target = streetTrip ? L.latLngBounds(streetTrip.bounds) :
    layer === "population" || layer === "facilities" ? bounds : communityBounds;
  const [googleUrl, setGoogleUrl] = useState(() => googleMapUrl(bounds.getCenter().lat, bounds.getCenter().lng, 13));
  useEffect(() => {
    const instance = L.map(host.current, {
      preferCanvas: true, scrollWheelZoom: false, zoomSnap: 0, zoomDelta: .65, minZoom: 9, maxZoom: 18, trackResize: false,
      attributionControl: false, maxBounds: bounds.pad(.25), maxBoundsViscosity: 1, zoomAnimation: false, inertia: false
    });
    L.control.attribution({ prefix: false }).addTo(instance);
    streetContext(instance);
    const updateLink = () => {
      const { lat, lng } = instance.getCenter();
      setGoogleUrl(googleMapUrl(lat, lng, instance.getZoom()));
      layoutLabels(instance, overlay.current);
    };
    map.current = { instance, target };
    overlay.current = L.layerGroup().addTo(instance);
    instance.on("moveend zoomend", updateLink);
    applyView(map.current, initialView);
    const resize = new ResizeObserver(() => {
      const view = readView(map.current);
      instance.invalidateSize({ pan: false });
      applyView(map.current, view);
      layoutLabels(instance, overlay.current);
    });
    resize.observe(host.current);
    return () => {
      resize.disconnect();
      instance.off("moveend zoomend", updateLink);
      instance.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    const handle = map.current;
    if (!handle.target.equals(target)) {
      handle.target = target;
      applyView(handle, null);
    }
    overlay.current.clearLayers();
    addOverlay(overlay.current, analysis, layer, shownRoute, relief, streetTrip, streetView);
    layoutLabels(handle.instance, overlay.current);
  }, [analysis, layer, shownRoute, relief, streetTrip, streetView]);
  const title = streetTrip ? streetTrip.areaName + " street map" : "East Bengaluru";
  const legend = {
    streets: [
      ...((streetView === "normal" ? streetTrip?.normal : streetTrip?.disruption) ?
        [[streetView === "normal" || !streetTrip?.closed.length ? "Normal route" : "Route with closure", tones.detour]] : []),
      ...(streetView === "disrupted" && streetTrip?.closed.length ? [["Simulated closure", tones.closed]] : [])
    ],
    traffic: [["Closed road", tones.closed], ["Heavy modeled traffic", tones.loss],
      ...(shownRoute ? [[{ drive: "Road route", walk: "Walking route", metro: "Metro ride", bus: "Bus ride" }[shownRoute.mode], tones[shownRoute.mode]]] : []),
      ...(shownRoute?.ride ? [["Walk to or from transit", "#d5e8e6"]] : [])],
    access: [["Care access lost", tones.loss], ["Exercise care site", tones.access], ["Closed road", tones.closed],
      ...(analysis?.disruption.unavailableCare.size ? [["Care site out of service", tones.closed]] : [])],
    relief: [["Reachable outreach site", tones.relief], ["Newly within target", tones.restored], ["Already within target", tones.access],
      ["Outside target", tones.outside], ["Closed road", tones.closed],
      ...(analysis?.disruption.unavailableCare.size ? [["Care site out of service", tones.closed]] : [])],
    population: [["Under 500", populationColors[0]], ["500–1,499", populationColors[1]],
      ["1,500–3,499", populationColors[2]], ["3,500 or more", populationColors[3]]],
    facilities: [["Mapped healthcare facility", facilityColor]]
  }[layer];
  return <>
    <div className="panel-heading">
      <div className="title-with-icon"><MapIcon size={18} /><div><h2 id={headingId}>{title}</h2>
        <p>{googleMode ? "Google Maps reference · Marathahalli · online" : streetTrip ?
          "OpenStreetMap · " + streetTrip.profile + " routes within the dashed boundary." : relief ? relief.name + (relief.allocation ? " · geographic reach of selected sites." : " · access after deployment.") :
          referenceText[layer] ?? referenceText.exercise}</p></div></div>
      <div className="map-actions">
        {setLayer && <select className="map-select" aria-label="Map layer" disabled={googleMode} value={layer} onChange={event => setLayer(event.target.value)}>
          {mapViews.map(([id, label]) => <option value={id} key={id}>{label}</option>)}
        </select>}
        <button type="button" className="icon-button" aria-label="Fit all points" title="Fit all points" disabled={googleMode} onClick={() => applyView(map.current, null)}><LocateFixed size={16} /></button>
        {expand && <button ref={expandButton} type="button" className="icon-button" aria-label="Expand map" title="Expand map" onClick={expand}><Maximize2 size={16} /></button>}
        {close && <button type="button" className="map-close" onClick={close} autoFocus><X size={16} />Close map</button>}
      </div>
    </div>
    {streetTrip && !googleMode && <div className="map-route-switch" role="group" aria-label="Street route view">
      <button type="button" aria-pressed={streetView === "normal"} onClick={() => setStreetView("normal")}>Normal route</button>
      <button type="button" aria-pressed={streetView === "disrupted"} onClick={() => setStreetView("disrupted")}>With closure</button>
      {!(streetView === "normal" ? streetTrip.normal : streetTrip.disruption) &&
        <span role="status">No route for the selected trip</span>}
    </div>}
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
        {streetTrip?.areaName !== "Hoodi" && <button className="text-button" type="button" aria-pressed={googleMode} onClick={toggleGoogle}>
          {googleMode ? "Back to exercise map" : "Google reference · Marathahalli"}
        </button>}
        <a className="google-map-link" href={googleUrl} target="_blank" rel="noreferrer" title="Open the exercise map area in a new tab for geographic reference">
          Open this area in Google Maps <ExternalLink size={13} aria-hidden="true" />
        </a>
      </div>
    </div>
  </>;
}

export function MapPanel({ analysis, layer, setLayer, shownRoute, relief, streetTrip }) {
  const [expanded, setExpanded] = useState(false);
  const [googleMode, setGoogleMode] = useState(false);
  const [streetView, setStreetView] = useState("disrupted");
  const inlineMap = useRef(null);
  const largeMap = useRef(null);
  const dialog = useRef(null);
  const expandButton = useRef(null);
  const expandedFrom = useRef(null);
  const heading = useId();
  const props = { analysis, layer, setLayer, shownRoute, relief, streetTrip, streetView, setStreetView,
    googleMode, toggleGoogle: () => setGoogleMode(value => !value) };

  useLayoutEffect(() => {
    if (expanded) dialog.current.showModal();
  }, [expanded]);

  function close() {
    const view = readView(largeMap.current);
    applyView(inlineMap.current, view);
    dialog.current.close();
    setExpanded(false);
    expandButton.current?.focus();
  }

  return <>
    <section className="panel map-panel" aria-label={streetTrip ? streetTrip.areaName + " street map" : "East Bengaluru map"}>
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
