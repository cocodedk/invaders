// The scenery of Leg 6's land (world 22, the Kiln Downs): striped hay meadows, hayricks, hedges, small kilns and a stream with stars in it, drawn into a strip as
// pencil or as colour (course-land-kilns.js calls it). As the rest of the downs, a function of `at` and of the seed, never of a clock or dice: each piece lies whole
// inside its strip, rolled from the strip's own dice, in the band, clear of the firefly dots and heaps and before the land's end.
// Scenery is quieter than any target: on the sketch open pencil lines only (no fill, no closed ring, ink no darker than the valley's scatter) and every piece is
// smaller than a ground target (GROUND_R); the colour lives on the painted twin, which a seed's burst lets through.
//   scatterKilnsScenery(seed, k, course) -> { pieces }   the strip's pieces, { x, y, kind, turn } with kind 'meadow', 'rick', 'hedge', 'kiln' or 'stream' (y down from the strip's top)
//   paintKilnsScenery(g, painted, k, seed, course, end)  draws them
import { W, rgba } from './sprites.js';
import { PAL } from './wander-kit.js';
import { landEnd } from './course-land-end.js';
import { STRIP_SPAN, dice, clear } from './course-land-valley.js';
import { scatterDowns, HEAP_R } from './course-land-kilns.js';

export const KILNS_SCENERY_MIN = 12; // pieces every whole strip of the leg holds, at least
export const KILNS_BAKE_OPS_MAX = 640; // draw calls a strip's whole bake may make
export const KILNS_TRIES = 90; // pieces tried on a strip: the ones in the band, clear of the downs' marks and before the end stay
export const KILNS_SCENERY_MARGIN = 40; // px one keeps from its strip's edges
export const KILNS_SHARES = [['meadow', 0.2], ['rick', 0.45], ['hedge', 0.7], ['kiln', 0.8]]; // cumulative shares of the tries; the rest are streams
export const MEADOW = { half: 30, deep: 16, stripes: 5, wide: 7 }; // px: half a meadow's width, half its depth, stripes across it, a stripe's width in colour
export const RICK = { r: 12, base: 16, wide: 2.5 }; // px: a hayrick's dome radius, half its base, its line's width in colour
export const HEDGE = { half: 26, bumps: 5, r: 5, wide: 3 }; // px: half a hedge's length, scallops along it, a scallop's radius, its width in colour
export const KILN = { base: 9, top: 5, high: 18, wide: 2.5 }; // px: half a kiln's foot, half its mouth, its height, its width in colour
export const STREAM = { half: 30, wave: 10, rise: 4, stars: 3, star: 3, wide: 4 }; // px: half a stream's length, a wave's length, its height, stars beside it, a star's arm, the stream's width in colour
export const KILNS_GAP = 12; // px a piece keeps from the band's edge
export const KILNS_INK = { line: 0.4, width: 1.2 }; // the sketch's pencil: alpha and px
export const KILNS_REACH = Math.max(MEADOW.half, RICK.base, HEDGE.half, KILN.high, STREAM.half); // the widest a piece reaches from its centre, under GROUND_R
const REACH = { meadow: MEADOW.half, rick: RICK.base, hedge: HEDGE.half, kiln: KILN.high, stream: STREAM.half };
const NO_CENTRE = () => ({ x: -1e6, w: 0 }); // the downs have no river or path to keep off

export function scatterKilnsScenery(seed, k, course) {
  const r = dice(seed + 17, k);
  const end = landEnd(course);
  const hi = (k + 1) * STRIP_SPAN;
  const marks = scatterDowns(seed, k, course, end);
  const pieces = [];
  for (let i = 0; i < KILNS_TRIES; i++) {
    const x = r() * W;
    const y = KILNS_SCENERY_MARGIN + r() * (STRIP_SPAN - 2 * KILNS_SCENERY_MARGIN);
    const roll = r();
    const turn = r();
    const kind = (KILNS_SHARES.find(([, share]) => roll < share) || ['stream'])[0];
    const reach = REACH[kind];
    const onMark = marks.some((p) => Math.abs(x - p.x) < reach + HEAP_R && Math.abs(y - p.y) < reach + HEAP_R);
    if (!onMark && clear(course, end, NO_CENTRE, x, hi - y, reach, reach, KILNS_GAP)) pieces.push({ x, y, kind, turn });
  }
  return { pieces };
}

const ink = (g, painted, colour, width) => { g.strokeStyle = painted ? colour : rgba(PAL.pencil, KILNS_INK.line); g.lineWidth = painted ? width : KILNS_INK.width; };

// Meadows: mown stripes side by side, no outline; in colour hay gold bands.
function meadows(g, list, painted) {
  ink(g, painted, PAL.field, MEADOW.wide);
  g.beginPath();
  for (const p of list) {
    for (let j = 0; j < MEADOW.stripes; j++) {
      const x = p.x - MEADOW.half + ((j + 0.5) / MEADOW.stripes) * 2 * MEADOW.half;
      g.moveTo(x, p.y - MEADOW.deep);
      g.lineTo(x, p.y + MEADOW.deep);
    }
  }
  g.stroke();
}

// Hayricks: an open dome on a base line; in colour a dark hay line.
function ricks(g, list, painted) {
  ink(g, painted, PAL.fieldLine, RICK.wide);
  g.beginPath();
  for (const p of list) {
    g.moveTo(p.x - RICK.base, p.y);
    g.lineTo(p.x + RICK.base, p.y);
    g.moveTo(p.x - RICK.r, p.y);
    g.arc(p.x, p.y, RICK.r, Math.PI, 0);
  }
  g.stroke();
}

// Hedges: a row of open scallops; in colour a leaf green.
function hedges(g, list, painted) {
  ink(g, painted, PAL.leaf, HEDGE.wide);
  g.beginPath();
  for (const p of list) {
    for (let j = 0; j < HEDGE.bumps; j++) {
      const x = p.x - HEDGE.half + ((j + 0.5) / HEDGE.bumps) * 2 * HEDGE.half;
      g.moveTo(x - HEDGE.r, p.y);
      g.arc(x, p.y, HEDGE.r, Math.PI, 0);
    }
  }
  g.stroke();
}

// Kilns: a bottle-shaped chimney in open lines, not closed; in colour brick.
function kilns(g, list, painted) {
  ink(g, painted, PAL.brick, KILN.wide);
  g.beginPath();
  for (const p of list) {
    g.moveTo(p.x - KILN.base, p.y);
    g.lineTo(p.x - KILN.top, p.y - KILN.high);
    g.lineTo(p.x + KILN.top, p.y - KILN.high);
    g.lineTo(p.x + KILN.base, p.y);
  }
  g.stroke();
}

// Streams: one wavy line across the course with small starry ticks beside it; in colour a river line with gold stars.
function streams(g, list, painted) {
  ink(g, painted, PAL.river, STREAM.wide);
  g.beginPath();
  for (const p of list) {
    g.moveTo(p.x - STREAM.half, p.y);
    for (let s = -STREAM.half; s <= STREAM.half; s += STREAM.wave) g.lineTo(p.x + s, p.y + (Math.round(s / STREAM.wave) % 2 ? STREAM.rise : -STREAM.rise));
  }
  g.stroke();
  ink(g, painted, PAL.fireflyGold, 1.5);
  g.beginPath();
  for (const p of list) {
    for (let j = 0; j < STREAM.stars; j++) {
      const x = p.x - STREAM.half + ((j + 0.5) / STREAM.stars) * 2 * STREAM.half;
      const y = p.y + (j % 2 ? 1 : -1) * 2 * STREAM.rise + STREAM.rise;
      g.moveTo(x - STREAM.star, y);
      g.lineTo(x + STREAM.star, y);
      g.moveTo(x, y - STREAM.star);
      g.lineTo(x, y + STREAM.star);
    }
  }
  g.stroke();
}

export function paintKilnsScenery(g, painted, k, seed, course, end) {
  if (k * STRIP_SPAN >= end) return; // the strip lies wholly past the land's end
  const { pieces } = scatterKilnsScenery(seed, k, course);
  for (const [kind, draw] of [['meadow', meadows], ['stream', streams], ['hedge', hedges], ['rick', ricks], ['kiln', kilns]]) {
    const list = pieces.filter((p) => p.kind === kind);
    if (list.length) draw(g, list, painted);
  }
}
