// The moor of Leg 4's land (world 22, the Kite Highlands): heather and gorse on a pale moor green, drawn into a strip as pencil or as colour
// (course-land-art.js calls it for a course whose land is LAND_HIGHLANDS). As the valley's and the wood's, a function of `at` and of the seed, never of a
// clock or dice: each patch lies whole inside its strip, rolled from the strip's own dice, in the band and before the land's end. There is no river
// or path: the pencil line past the land's end runs down the middle (MOOR_LINE_X). A patch is a rough ellipse of heather, a few gorse dots on
// some, and the scenery (course-land-moor-scenery.js) lies between them; the sketch has the pencil outline and a few tufts, the colour bake the heather purple and the gorse yellow a seed lets through.
import { W, rgba } from './sprites.js';
import { MID_X } from '../core/kinds.js';
import { PAL } from './wander-kit.js';
import { STRIP_SPAN, dice, clear } from './course-land-valley.js';
import { paintMoorScenery } from './course-land-moor-scenery.js';
import { TAU } from '../core/math.js';

export const MOOR_TRIES = 18; // patches tried on a strip: the ones in the band and before the end stay
export const MOOR_MARGIN = 70; // px a patch keeps from its strip's edges
export const PATCH = { rx: 40, rxVar: 50, ry: 20, ryVar: 22, gap: 12 }; // a patch's half width and half height, and the least it keeps from the band's edge
export const GORSE_SHARE = 0.35; // the share of patches that carry gorse
export const GORSE_DOTS = 6; // dots of gorse on such a patch
export const GORSE_R = 5; // px
export const TUFTS = 5; // pencil tufts on a patch of the sketch
export const TUFT_LEN = 9; // px
export const PATCH_INK = { line: 0.5, width: 1.3 }; // the sketch's outline: alpha and px
export const MOOR_LINE_X = () => MID_X; // where the runout's pencil line runs
export const NO_CENTRE = () => ({ x: -1e6, w: 0 }); // the moor has no river or path to keep off

export function scatterMoor(seed, k, course, end) {
  const r = dice(seed + 4, k);
  const hi = (k + 1) * STRIP_SPAN;
  const out = [];
  for (let i = 0; i < MOOR_TRIES; i++) {
    const p = { x: r() * W, y: MOOR_MARGIN + r() * (STRIP_SPAN - 2 * MOOR_MARGIN), rx: PATCH.rx + r() * PATCH.rxVar, ry: PATCH.ry + r() * PATCH.ryVar, gorse: r() < GORSE_SHARE, dots: Array.from({ length: 2 * GORSE_DOTS }, r) };
    if (clear(course, end, NO_CENTRE, p.x, hi - p.y, p.rx, p.ry, PATCH.gap)) out.push(p);
  }
  return out;
}

function patch(g, p, painted) {
  g.beginPath();
  g.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU);
  if (painted) {
    g.fillStyle = PAL.heather;
    g.fill();
    if (!p.gorse) return;
    g.fillStyle = PAL.gorse;
    for (let i = 0; i < GORSE_DOTS; i++) {
      g.beginPath();
      g.arc(p.x + (p.dots[2 * i] * 2 - 1) * p.rx * 0.7, p.y + (p.dots[2 * i + 1] * 2 - 1) * p.ry * 0.7, GORSE_R, 0, TAU);
      g.fill();
    }
    return;
  }
  g.strokeStyle = rgba(PAL.pencil, PATCH_INK.line);
  g.lineWidth = PATCH_INK.width;
  g.stroke();
  g.beginPath();
  for (let i = 0; i < TUFTS; i++) {
    const x = p.x + (p.dots[i] * 2 - 1) * p.rx * 0.6;
    const y = p.y + (p.dots[i + TUFTS] * 2 - 1) * p.ry * 0.6;
    g.moveTo(x, y);
    g.lineTo(x - TUFT_LEN / 3, y - TUFT_LEN);
    g.moveTo(x, y);
    g.lineTo(x + TUFT_LEN / 3, y - TUFT_LEN);
  }
  g.stroke();
}

export function paintMoor(g, painted, k, seed, course, end) {
  for (const p of scatterMoor(seed, k, course, end)) patch(g, p, painted);
  paintMoorScenery(g, painted, k, seed, course, end); // walls, clumps, cairns and a burn between the patches
}
