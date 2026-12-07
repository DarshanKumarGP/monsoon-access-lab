export function exerciseFeatures(analysis, locationOf) {
  return { type: "FeatureCollection", features: analysis.disruption.roads.map(road => ({ type: "Feature", id: road.id,
    properties: { name: road.name, closed: road.closed, heavy: !road.closed && road.ratio >= .85 },
    geometry: { type: "LineString", coordinates: [locationOf(road.from), locationOf(road.to)].map(([lat, lon]) => [lon, lat]) }
  })) };
}

export function bundledStyle(streets) {
  return { version: 8, sources: {
    streets: { type: "geojson", attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://openfreemap.org/">OpenFreeMap</a> · OpenMapTiles', data: { type: "FeatureCollection", features: Object.entries(streets.roads).flatMap(([kind, paths]) => paths.map(path => ({
      type: "Feature", properties: { kind }, geometry: { type: "LineString", coordinates: path.map(([lat, lon]) => [lon, lat]) }
    }))) } },
    water: { type: "geojson", data: { type: "FeatureCollection", features: streets.water.map(polygon => {
      const coordinates = polygon.map(ring => {
        const points = ring.map(([lat, lon]) => [lon, lat]);
        if (points[0][0] !== points.at(-1)[0] || points[0][1] !== points.at(-1)[1]) points.push(points[0]);
        return points;
      });
      return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates } };
    }) } }
  }, layers: [
    { id: "background", type: "background", paint: { "background-color": "#102329" } },
    { id: "water", type: "fill", source: "water", paint: { "fill-color": "#1e4e60" } },
    { id: "streets", type: "line", source: "streets", paint: { "line-color": "#557078", "line-width": .9 } }
  ] };
}
