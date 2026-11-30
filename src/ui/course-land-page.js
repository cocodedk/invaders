// The land of Leg 7 (world 22, the Last Page): blank parchment ruled with faint construction lines, as a page waiting for the map's last drawing. It has no
// scenery: the paper's rules, one margin line, and a few long slanted guides rolled from the strip's own dice (so each strip bakes the same every time and
// the colour bake, the same parchment, changes nothing). Drawn into a strip as pencil or as colour alike, in the ink of the guides past a land's end.
//   paintPage(g, painted, k, seed)   draws strip k's ruling over its parchment fill (painted changes nothing: the page has no colour)
import { W } from './sprites.js';
import { MID_X } from '../core/kinds.js';
import { pencil } from './wander-kit.js';
import { STRIP_SPAN, dice } from './course-land-valley.js';
import { GUIDE_INK } from './course-land-end.js';

export const RULE_GAP = 90; // rows between two rules (it divides STRIP_SPAN, so the rules run on through every seam)
export const SLANTS = 2; // long slanted guides on a strip
const MARGIN_X = 160; // px from the left edge: the page's margin line
const RULE_WIDTH = 1.2;

export function paintPage(g, _painted, k, seed) {
  const r = dice(seed + 3, k);
  g.strokeStyle = pencil(GUIDE_INK);
  g.lineWidth = RULE_WIDTH;
  g.beginPath();
  for (let y = 0; y <= STRIP_SPAN; y += RULE_GAP) {
    g.moveTo(0, y);
    g.lineTo(W, y);
  }
  g.moveTo(MARGIN_X, 0);
  g.lineTo(MARGIN_X, STRIP_SPAN);
  g.moveTo(MID_X, 0);
  g.lineTo(MID_X, STRIP_SPAN);
  for (let i = 0; i < SLANTS; i++) {
    g.moveTo(0, r() * STRIP_SPAN); // both ends inside the strip, so no stub ends on a seam
    g.lineTo(W, r() * STRIP_SPAN);
  }
  g.stroke();
}
