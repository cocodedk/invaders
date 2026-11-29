// The downs of Leg 6's land (world 22, the Kiln Downs): firefly dots and low kiln-rose brick heaps on dusky green, drawn into a strip as pencil or as colour
// (course-land-art.js calls it for a course whose land is LAND_KILNS; the green itself is the strip's fill). As the moor's and the harbour's, a function of `at`
// and of the seed, never of a clock or dice: each mark lies whole inside its strip, rolled from the strip's own dice, in the band and before the land's end.
// The sketch has pencil rings; the colour bake firefly gold dots and kiln rose heaps with a brick course, which a seed's burst lets through.
import { W, rgba } from './sprites.js';
import { PAL } from './wander-kit.js';
import { STRIP_SPAN, dice, clear } from './course-land-valley.js';
import { paintKilnsScenery } from './course-land-kilns-scenery.js';
import { TAU } from '../core/math.js';

export const DOWN_TRIES = 18; // marks tried on a strip: the ones in the band and before the end stay
export const DOWN_MARGIN = 50; // px one keeps from its strip's edges
export const HEAP_SHARE = 0.35; // the share of tries that are a brick heap; the rest are firefly dots
export const HEAP_R = 20; // px: a heap's half width
export const DOT_R = 5; // px: a firefly dot
export const DOWN_INK = { line: 0.45, width: 1.3 }; // the sketch's pencil: alpha and px
const NO_CENTRE = () => ({ x: -1e6, w: 0 }); // the downs have no river or path to keep off

export function scatterDowns(seed, k, course, end) {
  const r = dice(seed + 6, k);
  const hi = (k + 1) * STRIP_SPAN;
  const out = [];
  for (let i = 0; i < DOWN_TRIES; i++) {
    const p = { x: r() * W, y: DOWN_MARGIN + r() * (STRIP_SPAN - 2 * DOWN_MARGIN), heap: r() < HEAP_SHARE };
    if (clear(course, end, NO_CENTRE, p.x, hi - p.y, p.heap ? HEAP_R : DOT_R, HEAP_R, DOT_R)) out.push(p);
  }
  return out;
}

function heap(g, p, painted) {
  g.beginPath();
  g.ellipse(p.x, p.y, HEAP_R, HEAP_R * 0.6, 0, Math.PI, 0);
  g.closePath();
  if (!painted) {
    g.strokeStyle = rgba(PAL.pencil, DOWN_INK.line * 2);
    g.lineWidth = DOWN_INK.width;
    g.stroke();
    return;
  }
  g.fillStyle = PAL.kilnRose;
  g.fill();
  g.strokeStyle = PAL.brickDark;
  g.lineWidth = DOWN_INK.width;
  g.beginPath();
  g.moveTo(p.x - HEAP_R * 0.6, p.y - HEAP_R * 0.3);
  g.lineTo(p.x + HEAP_R * 0.6, p.y - HEAP_R * 0.3);
  g.stroke();
}

function dot(g, p, painted) {
  g.beginPath();
  g.arc(p.x, p.y, DOT_R, 0, TAU);
  if (!painted) {
    g.strokeStyle = rgba(PAL.pencil, DOWN_INK.line);
    g.lineWidth = DOWN_INK.width;
    g.stroke();
    return;
  }
  g.fillStyle = PAL.fireflyGold;
  g.fill();
}

export function paintKilns(g, painted, k, seed, course, end) {
  for (const p of scatterDowns(seed, k, course, end)) (p.heap ? heap : dot)(g, p, painted);
  paintKilnsScenery(g, painted, k, seed, course, end); // meadows, ricks, hedges, kilns and a stream between the dots and heaps
}
