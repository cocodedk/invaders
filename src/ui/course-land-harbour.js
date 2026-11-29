// The still water of Leg 5's land (world 22, the Harbour of Bells): ripples and buoys on pale water, drawn into a strip as pencil or as colour
// (course-land-art.js calls it for a course whose land is LAND_HARBOUR; the water itself is the strip's fill). As the moor's, a function of `at` and of the seed,
// never of a clock or dice: each buoy lies whole inside its strip, rolled from the strip's own dice, in the band and before the land's end. The sketch has the
// pencil ripples and the buoy's outline; the colour bake the buoy's vermilion with a lamp gold band, and ripples a shade darker than the water.
import { W, rgba } from './sprites.js';
import { PAL } from './wander-kit.js';
import { STRIP_SPAN, dice, clear } from './course-land-valley.js';
import { paintHarbourScenery } from './course-land-harbour-scenery.js';
import { TAU } from '../core/math.js';

export const WATER_TRIES = 16; // buoys and ripples tried on a strip: the ones in the band and before the end stay
export const WATER_MARGIN = 60; // px one keeps from its strip's edges
export const BUOY_SHARE = 0.3; // the share of tries that are a buoy; the rest are ripples
export const BUOY_R = 11; // px
export const BAND_H = 0.35; // a buoy's gold band: its height as a share of its radius
export const RIPPLE = { rx: 34, rxVar: 30, gap: 14, arcs: 3, step: 7 }; // a ripple's half width, what it may add, the room it keeps from the band's edge, how many arcs, and px between them
export const RIPPLE_INK = { line: 0.45, width: 1.3 }; // the sketch's pencil: alpha and px
const NO_CENTRE = () => ({ x: -1e6, w: 0 }); // the harbour has no river or path to keep off

export function scatterWater(seed, k, course, end) {
  const r = dice(seed + 5, k);
  const hi = (k + 1) * STRIP_SPAN;
  const out = [];
  for (let i = 0; i < WATER_TRIES; i++) {
    const p = { x: r() * W, y: WATER_MARGIN + r() * (STRIP_SPAN - 2 * WATER_MARGIN), buoy: r() < BUOY_SHARE, rx: RIPPLE.rx + r() * RIPPLE.rxVar };
    if (clear(course, end, NO_CENTRE, p.x, hi - p.y, p.buoy ? BUOY_R : p.rx, RIPPLE.step * RIPPLE.arcs, RIPPLE.gap)) out.push(p);
  }
  return out;
}

function ripple(g, p, painted) {
  g.strokeStyle = painted ? PAL.waterLine : rgba(PAL.pencil, RIPPLE_INK.line);
  g.lineWidth = RIPPLE_INK.width;
  g.beginPath();
  for (let i = 0; i < RIPPLE.arcs; i++) {
    const rx = p.rx * (1 - i * 0.25);
    g.moveTo(p.x - rx, p.y + i * RIPPLE.step);
    g.quadraticCurveTo(p.x, p.y + i * RIPPLE.step - RIPPLE.step, p.x + rx, p.y + i * RIPPLE.step);
  }
  g.stroke();
}

function buoy(g, p, painted) {
  g.beginPath();
  g.arc(p.x, p.y, BUOY_R, 0, TAU);
  if (!painted) {
    g.strokeStyle = rgba(PAL.pencil, RIPPLE_INK.line * 2);
    g.lineWidth = RIPPLE_INK.width;
    g.stroke();
    return;
  }
  g.fillStyle = PAL.vermilion;
  g.fill();
  g.fillStyle = PAL.lamp;
  g.fillRect(p.x - BUOY_R * 0.9, p.y - BUOY_R * BAND_H / 2, BUOY_R * 1.8, BUOY_R * BAND_H);
}

export function paintHarbour(g, painted, k, seed, course, end) {
  for (const p of scatterWater(seed, k, course, end)) (p.buoy ? buoy : ripple)(g, p, painted);
  paintHarbourScenery(g, painted, k, seed, course, end); // quays, boats, piers, coils and water lines between the buoys and ripples
}
