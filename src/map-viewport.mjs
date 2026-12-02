export function coverZoom(viewWidth, viewHeight, extentWidth, extentHeight) {
  return Math.log2(Math.max(viewWidth / extentWidth, viewHeight / extentHeight));
}

export function googleMapUrl(lat, lon, zoom) {
  const center = lat.toFixed(5) + "," + lon.toFixed(5);
  const params = new URLSearchParams({ api: "1", map_action: "map", center, zoom: String(Math.round(zoom)) });
  return "https://www.google.com/maps/@" + "?" + params.toString();
}
