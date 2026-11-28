// The diameter of the smallest circle that holds every point of `pts` ([x, y] pairs): the best of the circles through two or three of them
// (brute force; the lists the tests hand it are a dozen points).
const holds = (c, pts) => pts.every(([x, y]) => Math.hypot(x - c.x, y - c.y) <= c.r + 1e-9);

function through3([ax, ay], [bx, by], [cx, cy]) {
  const k = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(k) < 1e-9) return null;
  const [a2, b2, c2] = [ax * ax + ay * ay, bx * bx + by * by, cx * cx + cy * cy];
  const x = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / k;
  const y = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / k;
  return { x, y, r: Math.hypot(ax - x, ay - y) };
}

export function enclosingDiameter(pts) {
  let best = Infinity;
  const take = (c) => { if (c && c.r < best && holds(c, pts)) best = c.r; };
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      take({ x: (pts[i][0] + pts[j][0]) / 2, y: (pts[i][1] + pts[j][1]) / 2, r: Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) / 2 });
      for (let k = j + 1; k < pts.length; k++) take(through3(pts[i], pts[j], pts[k]));
    }
  }
  return pts.length < 2 ? 0 : best * 2;
}
