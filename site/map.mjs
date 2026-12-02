export const colors = {
  open: "#69837c", closed: "#f28e7b", loss: "#f1a168", covered: "#8bdaae", outside: "#769696",
  metro: "#c3aafa", bus: "#e8c078", drive: "#a1f1ca", high: "#ecb060", depot: "#efca80"
};

export function drawNetwork(canvas, network, analysis, coverage, baseline, layer, selected, recommended) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  const x = value => 11 + value / 980 * (width - 22);
  const y = value => 7 + value / 580 * (height - 40);
  const points = new Map(network.nodes.map(node => [node.id, [x(node.x), y(node.y)]]));
  const byId = new Map(network.roads.map(road => [road.id, road]));

  function line(ids, color, size, dash = [], offset = 0) {
    ctx.beginPath();
    ids.forEach((id, i) => {
      const point = points.get(id);
      if (i === 0) ctx.moveTo(point[0], point[1] + offset);
      else ctx.lineTo(point[0], point[1] + offset);
    });
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.fillStyle = "#101f21";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#253837";
  ctx.lineWidth = .55;
  ctx.beginPath();
  for (let i = 20; i <= width; i += 24) {
    ctx.moveTo(i, 0);
    ctx.lineTo(i, height);
  }
  for (let i = 20; i <= height; i += 24) {
    ctx.moveTo(0, i);
    ctx.lineTo(width, i);
  }
  ctx.stroke();

  const lakes = [[164, 466, 49, 33, "Bellandur Lake"], [843, 369, 44, 23, "Varthur Lake"], [183, 167, 28, 17, ""]];
  for (const [cx, cy, rx, ry, name] of lakes) {
    ctx.beginPath();
    ctx.ellipse(x(cx), y(cy), Math.max(10, rx * width / 900), Math.max(7, ry * height / 500), 0, 0, Math.PI * 2);
    ctx.fillStyle = "#184048";
    ctx.fill();
    ctx.strokeStyle = "#306069";
    ctx.stroke();
    if (name && width > 570) {
      ctx.fillStyle = "#8baeb3";
      ctx.font = "italic 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(name, x(cx), y(cy) + 3);
    }
  }

  for (const road of analysis.roads.filter(road => !road.closed)) {
    const emphasize = layer === "traffic" && road.ratio >= .85;
    line([road.from, road.to], "#121e21", emphasize ? 7 : 4.8);
    line([road.from, road.to], emphasize ? colors.high : "#58716f", emphasize ? 3.2 : 1.8);
  }
  for (const service of network.services.filter(service => service.mode === "metro")) {
    line(service.stops, "#aa8ee4", 1.65, [5, 6], -5);
  }
  if (layer === "routes" && selected?.mode === "drive") {
    line(selected.nodes, "#102328", 9);
    line(selected.nodes, colors.drive, 4);
  } else if (layer === "routes" && selected) {
    line(selected.access.nodes, "#ccdfdf", 2.4, [3, 5]);
    line(selected.egress.nodes, "#ccdfdf", 2.4, [3, 5]);
    const offset = selected.mode === "metro" ? -5 : 0;
    line(selected.ride, "#182526", 9, [], offset);
    line(selected.ride, colors[selected.mode], 4, [], offset);
  }
  for (const id of analysis.closed) {
    const road = byId.get(id);
    line([road.from, road.to], colors.closed, 2.8, [5, 5]);
    const [ax, ay] = points.get(road.from);
    const [bx, by] = points.get(road.to);
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    ctx.beginPath();
    ctx.arc(mx, my, 5.1, 0, Math.PI * 2);
    ctx.fillStyle = "#703c37";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(mx - 2, my - 2);
    ctx.lineTo(mx + 2, my + 2);
    ctx.moveTo(mx - 2, my + 2);
    ctx.lineTo(mx + 2, my - 2);
    ctx.strokeStyle = "#ffe4dd";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const baselineById = new Map(baseline.rows.map(row => [row.id, row]));
  const clinics = new Set(network.clinics.map(clinic => clinic.node));
  const large = width > 570;
  const smallLabels = new Set(["krp", "itpl", "white", "mara", "bell", "var", "hoodi", "hal", "nall", "mun"]);
  for (const row of coverage.rows) {
    const [px, py] = points.get(row.id);
    const isClinic = clinics.has(row.id);
    const isRelief = recommended.includes(row.id);
    const lost = baselineById.get(row.id).covered && !row.covered;
    const shade = layer !== "access" ? "#c1d5d3" : colors[lost ? "loss" : row.covered ? "covered" : "outside"];
    if (layer === "access") {
      ctx.beginPath();
      ctx.arc(px, py, isClinic || isRelief ? 13 : 7 + row.residents / 1250, 0, Math.PI * 2);
      ctx.fillStyle = shade + "2b";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(px, py, isClinic || isRelief ? 6.2 : 3.3, 0, Math.PI * 2);
    ctx.fillStyle = isRelief ? colors.depot : shade;
    ctx.fill();
    if (isClinic || isRelief) {
      ctx.strokeStyle = "#142222";
      ctx.lineWidth = 1.3;
      ctx.stroke();
      if (isClinic) {
        ctx.beginPath();
        ctx.moveTo(px - 2.5, py);
        ctx.lineTo(px + 2.5, py);
        ctx.moveTo(px, py - 2.5);
        ctx.lineTo(px, py + 2.5);
        ctx.stroke();
      }
    }
    if (large || smallLabels.has(row.id)) {
      ctx.font = (isClinic || isRelief ? "600 " : "") + (large ? 11 : 9) + "px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#122024";
      ctx.lineWidth = 3;
      ctx.strokeText(row.name, px, py - 10);
      ctx.fillStyle = "#e4efea";
      ctx.fillText(row.name, px, py - 10);
    }
  }
}
