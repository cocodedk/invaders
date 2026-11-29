// What the land files of every leg (world 22) share: the sketch's pencil, the floor with no river or path, the one loop that scatters a strip's pieces and
// the one that paints them kind by kind. Every piece is rolled from the strip's own dice, so the draws a leg's `make` takes are the picture's seed.
//   scatterPieces({ seed, k, course, end, tries, make, fit, centre }) -> [piece]   `make(r)` rolls a piece ({ x, y, ... }, y down from the strip's top); `fit(piece)`
//                                           is false to drop it, else [half, reach, gap] for clear() (course-land-valley.js); `seed` is the dice's seed
//   pieceOf(margin, shares, last) -> make   a scenery piece { x, y, kind, turn }: kind by the cumulative `shares` of one roll, `last` when none holds
//   paintPieces(g, painted, pieces, order)  draws each kind of `order` ([kind, draw] pairs) that has pieces, in that order
import { W } from './sprites.js';
import { pencil } from './wander-kit.js';
import { STRIP_SPAN, dice, clear } from './course-land-valley.js';

export const SKETCH_INK = { line: 0.4, width: 1.2 }; // the scenery's sketch pencil: alpha and px
export const NO_CENTRE = () => ({ x: -1e6, w: 0 }); // a floor with no river or path to keep off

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

export function paintPieces(g, painted, pieces, order) {
  for (const [kind, draw] of order) {
    const list = pieces.filter((p) => p.kind === kind);
    if (list.length) draw(g, list, painted);
  }
}
