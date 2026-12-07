import React, { useEffect, useRef, useState } from "react";
import { Box, ExternalLink, LocateFixed, Map as MapIcon, Maximize2 } from "lucide-react";
import * as maplibre from "maplibre-gl";
import workerUrl from "virtual:map-worker-url";
import "maplibre-gl/dist/maplibre-gl.css";
import streets from "./data/openstreetmap-east.json";
import { pilot } from "../site/data/east-bengaluru.mjs";
import { careMinutes, whole } from "./exercise.mjs";
import { locationOf } from "./map-data.mjs";
import { bundledStyle, exerciseFeatures } from "./explorer-data.mjs";
import { MapPanel } from "./MapPanel.jsx";

maplibre.setWorkerUrl(workerUrl);
const area = [[streets.bounds[0], streets.bounds[1]], [streets.bounds[2], streets.bounds[3]]];
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function CityMap({ analysis, updateJourney }) {
  const host = useRef(null), frame = useRef(null), instance = useRef(null), latest = useRef(analysis);
  const [fallback, setFallback] = useState(false);
  const [online, setOnline] = useState(false), onlineRef = useRef(false);
  const [tilted, setTilted] = useState(false);
  const [focus, setFocus] = useState("all");
  const [message, setMessage] = useState("Bundled street geography · available offline");
  const [selected, setSelected] = useState(null);
  function perspective(tilt) {
    const point = focus === "all" ? null : locationOf(focus);
    instance.current?.easeTo({ ...(point ? { center: [point[1], point[0]], zoom: 16 } : {}),
      pitch: tilt ? 55 : 0, bearing: tilt ? -15 : 0, duration: reducedMotion() ? 0 : 600 });
    setTilted(tilt);
  }
  latest.current = analysis;
  function fit() { instance.current?.fitBounds(area, { padding: 55, pitch: 0, bearing: 0, duration: reducedMotion() ? 0 : 450 }); setFocus("all"); setTilted(false); }
  useEffect(() => {
    if (fallback) return;
    let map, resize, markers = [], timeout;
    try {
      map = new maplibre.Map({ container: host.current, style: bundledStyle(streets), center: [77.71, 12.97], zoom: 12,
        maxBounds: [[77.61, 12.87], [77.82, 13.06]], minZoom: 10, maxZoom: 18, attributionControl: false,
        canvasContextAttributes: { antialias: true }, cooperativeGestures: true });
      instance.current = map;
      map.addControl(new maplibre.NavigationControl({ visualizePitch: true }), "top-left");
      map.addControl(new maplibre.AttributionControl({ compact: true }));
      map.fitBounds(area, { padding: 55, duration: 0 });
      map.on("style.load", () => {
        clearTimeout(timeout);
        map.addSource("exercise", { type: "geojson", data: exerciseFeatures(latest.current, locationOf) });
        map.addLayer({ id: "exercise-open", type: "line", source: "exercise", filter: ["==", ["get", "closed"], false],
          paint: { "line-color": ["case", ["get", "heavy"], "#ffcf8d", "#448779"], "line-width": 2, "line-opacity": .65 } });
        map.addLayer({ id: "exercise-closed", type: "line", source: "exercise", filter: ["==", ["get", "closed"], true],
          paint: { "line-color": "#ff7676", "line-width": 4, "line-dasharray": [2, 2] } });
        if (onlineRef.current) {
          map.addSource("building-context", { type: "vector", url: "https://tiles.openfreemap.org/planet" });
          const firstLabel = map.getStyle().layers.find(l => l.type === "symbol")?.id;
          map.addLayer({ id: "city-buildings", source: "building-context", "source-layer": "building", type: "fill-extrusion", minzoom: 14,
            filter: ["!=", ["get", "hide_3d"], true], paint: { "fill-extrusion-color": "#91b7c2", "fill-extrusion-opacity": .85,
              "fill-extrusion-height": ["coalesce", ["get", "render_height"], 0], "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0] } }, firstLabel);
          setMessage("Online map style loaded · zoom into a neighborhood for mapped buildings");
        }
      });
      for (const place of pilot.nodes) {
        const button = document.createElement("button"); button.type = "button"; button.className = "city-marker";
        button.textContent = place.name; button.title = "Inspect " + place.name;
        button.addEventListener("click", () => setSelected(place.id));
        const [lat, lon] = locationOf(place.id);
        markers.push(new maplibre.Marker({ element: button }).setLngLat([lon, lat]).addTo(map));
      }
      map.on("error", () => setMessage(onlineRef.current ? "Some online map data could not load. Use the bundled map if detail is missing." : "The map could not finish loading. Switch to the standard map below."));
      map.on("webglcontextlost", () => setFallback(true));
      map.once("idle", () => { if (host.current) host.current.dataset.ready = "true"; });
      resize = new ResizeObserver(() => map.resize()); resize.observe(host.current);
      // The style may be unavailable without emitting an error on a stalled connection.
      map.loadDetailed = () => {
        onlineRef.current = true; setOnline(true); setMessage("Loading online street and building context…");
        map.setStyle("https://tiles.openfreemap.org/styles/liberty");
        timeout = setTimeout(() => setMessage("If map detail is missing, switch back to the bundled map. Online tiles may be unavailable."), 15000);
      };
      map.loadBundled = () => { clearTimeout(timeout); onlineRef.current = false; setOnline(false); map.setStyle(bundledStyle(streets)); setMessage("Bundled street geography · available offline"); };
    } catch { setFallback(true); }
    return () => { clearTimeout(timeout); resize?.disconnect(); markers.forEach(m => m.remove()); map?.remove(); instance.current = null; };
  }, [fallback]);
  useEffect(() => { instance.current?.getSource("exercise")?.setData(exerciseFeatures(analysis, locationOf)); }, [analysis]);
  const community = analysis.communities.find(p => p.id === selected);
  if (fallback) return <div><p className="feedback">Standard map selected. It includes the same exercise and works without WebGL.</p><MapPanel analysis={analysis} layer="access" /></div>;
  return <section ref={frame} className="panel city-frame" aria-label="City explorer map">
    <div className="city-toolbar"><div className="segmented" role="group" aria-label="Map perspective"><button type="button" aria-pressed={!tilted} onClick={() => perspective(false)}><MapIcon size={15} />2D</button><button type="button" aria-pressed={tilted} onClick={() => perspective(true)}><Box size={15} />3D</button></div><select aria-label="Focus on neighborhood" value={focus} onChange={e => {
      setFocus(e.target.value); if (e.target.value === "all") return fit();
      const [lat, lon] = locationOf(e.target.value);
      instance.current?.easeTo({ center: [lon, lat], zoom: 16, pitch: tilted ? 55 : 0, bearing: tilted ? -15 : 0, duration: reducedMotion() ? 0 : 700 }); setSelected(e.target.value);
    }}><option value="all">Whole pilot area</option>{pilot.nodes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select><button className="button-secondary" type="button" onClick={() => online ? instance.current?.loadBundled() : instance.current?.loadDetailed()}>{online ? "Use bundled map" : "Load detailed map · online"}</button><button className="icon-button" type="button" aria-label="Fit whole pilot area" onClick={fit}><LocateFixed size={17} /></button><button className="icon-button" type="button" aria-label="Toggle fullscreen explorer" onClick={async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await frame.current.requestFullscreen(); } catch { setMessage("Fullscreen is unavailable in this browser. The map can still be panned and zoomed here."); } }}><Maximize2 size={17} /></button></div>
    <div className="city-canvas" ref={host} aria-label="City map. Use the neighborhood selector or map controls to explore." />
    <div className="city-status" role="status">{message}</div>
    {community && <div className="city-inspection"><div><span className="eyebrow">SELECTED COMMUNITY</span><h3>{community.name}</h3></div><p><strong>{careMinutes(community.minutes)}</strong> to care in this exercise</p><p>{whole.format(community.residents)} modeled residents</p><a href="#/travel" onClick={() => updateJourney(previous => ({ ...previous, from: selected }))}>Compare travel from here</a></div>}
    <div className="map-footer"><div className="map-key"><span><i style={{ "--swatch": "#ff7676" }} />Exercise closure</span><span><i style={{ "--swatch": "#ffcf8d" }} />Heavy modeled traffic</span></div><button className="text-button" type="button" onClick={() => setFallback(true)}>Use standard map</button></div>
  </section>;
}

export default function CityExplorer({ title, analysis, updateJourney }) {
  useEffect(() => { document.getElementById("page-title")?.focus({ preventScroll: true }); }, []);
  return <><div className="page-heading"><div><div className="overline">EAST BENGALURU / SPATIAL EXPLORER</div><h1 id="page-title" tabIndex={-1}>{title}</h1><p>Explore the city's streets and buildings. See your exercise in its geographic context.</p></div><span className="status-tag">{analysis.disruption.closed.size} exercise closures</span></div>
    <CityMap analysis={analysis} updateJourney={updateJourney} /><div className="explorer-notes"><div><h2>A closer look at the city</h2><p>Choose a neighborhood, load the detailed map, and switch to 3D. Drag to explore. Fit whole pilot area returns to the overview. The bundled map works offline.</p></div><div><h2>Read the layers correctly</h2><p>Buildings are mapped context. Heights depend on available data. Colored connections are simplified exercise links; they do not trace surveyed streets or show flood depth.</p><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">Map data and attribution <ExternalLink size={13} /></a></div></div></>;
}
