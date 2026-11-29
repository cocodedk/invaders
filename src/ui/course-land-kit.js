// What the land files of every leg (world 22) share: the sketch's pencil, the floor with no river or path, the one loop that scatters a strip's pieces and
// the one that paints them kind by kind. Every piece is rolled from the strip's own dice, so the draws a leg's `make` takes are the picture's seed.
//   scatterPieces({ seed, k, course, end, tries, make, fit, centre }) -> [piece]   `make(r)` rolls a piece ({ x, y, ... }, y down from the strip's top); `fit(piece)`
//                                           is false to drop it, else [half, reach, gap] for clear() (course-land-valley.js); `seed` is the dice's seed
//   pieceOf(margin, shares, last) -> make   a scenery piece { x, y, kind, turn }: kind by the cumulative `shares` of one roll, `last` when none holds
//   paintPieces(g, painted, pieces, order)  draws each kind of `order` ([kind, draw] pairs) that has pieces, in that order
//   sceneryPainter(scatter, order) -> paint(g, painted, k, seed, course, end)  a scenery leg's painter: its strip's pieces (from `scatter`), drawn in `order`, unless the strip lies wholly past the land's end
//   along(x, half, n, j) -> px   the j-th of n evenly spaced places on the span x - half .. x + half
//   paintRibbon(g, painted, k, end, { centreAt, step, fill, edge, ink })   the valley's river and the wood's path: one ribbon of strip k
//   keepOff(REACH, gap, blocked) -> fit      the `fit` of a scenery leg: [reach, reach, gap] for a piece nothing blocks (reach from the REACH table by kind)
import { W } from './sprites.js';
import { pencil } from './wander-kit.js';
import { STRIP_SPAN, dice, clear } from './course-land-valley.js';

export const SKETCH_INK = { line: 0.4, width: 1.2 }; // the scenery's sketch pencil: alpha and px
const NO_CENTRE = () => ({ x: -1e6, w: 0 }); // a floor with no river or path to keep off

// A scenery leg's `fit`: the piece's reach comes from the leg's REACH table (by kind); blocked(piece, reach) is true when something of the leg lies in its way.
export const keepOff = (reachOf, gap, blocked) => (p) => {
  const reach = reachOf[p.kind];
  return !blocked(p, reach) && [reach, reach, gap];
};

export const ink = (g, painted, colour, width) => { g.strokeStyle = painted ? colour : pencil(SKETCH_INK.line); g.lineWidth = painted ? width : SKETCH_INK.width; };

export function scatterPieces({ seed, k, course, end, tries, make, fit, centre = NO_CENTRE }) {
  const r = dice(seed, k);
  const hi = (k + 1) * STRIP_SPAN;
  const out = [];
  for (let i = 0; i < tries; i++) {
    const p = make(r);
    const room = fit(p);
    if (room && clear(course, end, centre, p.x, hi - p.y, ...room)) out.push(p);
  }
  return out;
}

export const pieceOf = (margin, shares, last) => (r) => {
  const x = r() * W;
  const y = margin + r() * (STRIP_SPAN - 2 * margin);
  const roll = r();
  const turn = r();
  return { x, y, kind: (shares.find(([, share]) => roll < share) || [last])[0], turn };
};

// A ribbon down strip k (the valley's river, the wood's path): its middle ({ x, w } on a row) from centreAt, sampled every `step` from one step past each end of the
// strip so no bank breaks and no fill closes inside it, and stopping on the row `end`; the colour fill, then each bank pencilled. ink is { alpha, width }.
export function paintRibbon(g, painted, k, end, { centreAt, step, fill, edge, ink: bank }) {
  const lo = k * STRIP_SPAN;
  const hi = lo + STRIP_SPAN;
  const pts = [];
  for (let at = lo - step; at <= hi + step; at += step) {
    const row = Math.min(at, end);
    pts.push({ ...centreAt(row), y: hi - row });
    if (row === end) break;
  }
  if (painted) {
    g.beginPath();
    for (const p of pts) g.lineTo(p.x - p.w, p.y);
    for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i].x + pts[i].w, pts[i].y);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }
  g.strokeStyle = painted ? edge : pencil(bank.alpha);
  g.lineWidth = bank.width;
  for (const side of [-1, 1]) {
    g.beginPath();
    for (const p of pts) g.lineTo(p.x + side * p.w, p.y);
    g.stroke();
  }
}

export function paintPieces(g, painted, pieces, order) {
  for (const [kind, draw] of order) {
    const list = pieces.filter((p) => p.kind === kind);
    if (list.length) draw(g, list, painted);
  }
}

export const sceneryPainter = (scatter, order) => (g, painted, k, seed, course, end) => {
  if (k * STRIP_SPAN >= end) return; // the strip lies wholly past the land's end
  paintPieces(g, painted, scatter(seed, k, course).pieces, order);
};

export const along = (x, half, n, j) => x - half + ((j + 0.5) / n) * 2 * half;
