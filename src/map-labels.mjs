function overlap(a, b) {
  return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x))
    * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
}

export function positionMapLabels(points, width, height) {
  const gap = 11;
  const limits = { x: 4, y: 4, w: width - 8, h: height - 22 };
  const obstacles = [{ x: 0, y: 0, w: 45, h: 85 }, ...points.map(({ x, y }) => (
    { x: x - 9, y: y - 9, w: 18, h: 18 }
  ))];
  const candidates = points.map(({ x, y, w, h }) => [
      [-w / 2, -h - gap], [gap, -h / 2], [-w - gap, -h / 2], [-w / 2, gap],
      [gap, -h - 5], [-w - gap, -h - 5], [gap, 5], [-w - gap, 5],
      [-w / 2, -2 * h - gap], [-w / 2, h + gap],
      [gap, -1.5 * h], [-w - gap, -1.5 * h], [gap, h / 2], [-w - gap, h / 2],
      [-w + 5, -h - gap], [-5, -h - gap], [-w + 5, gap], [-5, gap],
      [-w + 5, -2 * h - gap], [-5, -2 * h - gap], [-w + 5, h + gap], [-5, h + gap]
    ].map(offset => {
      const box = { x: x + offset[0] - 1, y: y + offset[1] - 1, w: w + 2, h: h + 2 };
      const clipped = box.w * box.h - overlap(box, limits);
      const cost = 3 * clipped + obstacles.reduce((sum, obstacle) => sum + overlap(box, obstacle), 0);
      return { offset, box, cost };
    }));
  const placements = [];
  function place(index) {
    let best = Infinity;
    for (const candidate of candidates[index]) {
      const score = candidate.cost + placements.reduce((sum, other, i) =>
        i === index ? sum : sum + overlap(candidate.box, other.box), 0);
      if (score >= best) continue;
      best = score;
      placements[index] = candidate;
      if (!score) break;
    }
  }
  for (const index of candidates.keys()) place(index);
  for (let index = placements.length - 1; index >= 0; index--) place(index);
  for (const index of candidates.keys()) place(index);
  return placements.map(({ offset }) => offset);
}
