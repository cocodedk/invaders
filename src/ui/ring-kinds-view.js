// The shockwave rings that have a drawing of their own, by kind (fx-view.js draws the rest): a ring of one of these kinds goes to its module.
import { drawBloom } from './burst-view.js'; // a firework burst (world 14): its own baked flower
import { drawBubble } from './bubble-view.js'; // a bullet the maelstrom swallowed (world 15): a bubble spiralling down and popping
import { drawMend, drawScatter } from './mending-fx-view.js'; // glass flying together or apart (world 16)
import { drawArc } from './arc-fx-view.js'; // electric arcs (world 18): jagged bolts that crackle out of a point
import { drawInkRing } from './loop-flash-view.js'; // solid gold and graphite rings (Leg 5)

const DRAWERS = { inkring: drawInkRing, bloom: drawBloom, mend: drawMend, scatter: drawScatter, arc: drawArc, bubble: drawBubble };

// Draws ring `r` if its kind has its own drawing; says whether it did.
export function drawKindRing(ctx, r) {
  const draw = DRAWERS[r.kind];
  if (!draw) return false;
  draw(ctx, r);
  return true;
}
