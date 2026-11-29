// The scenery of Leg 5's land (world 22, the Harbour of Bells): quays with bollards, moored boats, piers, rope coils and water lines on the still water, drawn into
// a strip as pencil or as colour (course-land-harbour.js calls it). As the rest of the harbour, a function of `at` and of the seed, never of a clock or dice: each piece
// lies whole inside its strip, rolled from the strip's own dice, in the band, clear of the buoys and ripples and before the land's end.
// Scenery is quieter than any target: on the sketch open pencil lines only (no fill, no closed ring, ink no darker than the valley's scatter) and every piece is
// smaller than a ground target (GROUND_R); the colour lives on the painted twin, which a seed's burst lets through.
//   scatterHarbourScenery(seed, k, course) -> { pieces }   the strip's pieces, { x, y, kind, turn } with kind 'quay', 'boat', 'pier', 'coil' or 'wline' (y down from the strip's top)
//   paintHarbourScenery(g, painted, k, seed, course, end)  draws them
import { W, rgba } from './sprites.js';
import { PAL } from './wander-kit.js';
import { landEnd } from './course-land-end.js';
import { STRIP_SPAN, dice, clear } from './course-land-valley.js';
import { scatterWater, BUOY_R } from './course-land-harbour.js';

export const HARBOUR_SCENERY_MIN = 12; // pieces every whole strip of the leg holds, at least
export const HARBOUR_BAKE_OPS_MAX = 640; // draw calls a strip's whole bake may make
export const HARBOUR_TRIES = 90; // pieces tried on a strip: the ones in the band, clear of the water's marks and before the end stay
export const HARBOUR_SCENERY_MARGIN = 40; // px one keeps from its strip's edges
export const HARBOUR_SHARES = [['quay', 0.2], ['boat', 0.4], ['pier', 0.6], ['coil', 0.75]]; // cumulative shares of the tries; the rest are water lines
export const QUAY = { len: 28, bollards: 3, bollard: 3, wide: 5 }; // px: half the length of a quay, bollards along it, a bollard's radius, its width in colour
export const BOAT = { half: 14, deep: 9, mast: 12 }; // px: half a hull's length, how deep it sags, a mast's height
export const PIER = { len: 30, gap: 8, posts: 5, tick: 3, wide: 9 }; // px: half the length of a pier along the course, the room between its rails, posts along each, a post's tick, its width in colour
export const COIL = { r: [3, 6, 9], wide: 2 }; // px: the radii of a rope coil's turns, and the rope's width in colour
export const WLINE = { half: 22, lines: 3, step: 6, wave: 8, rise: 3, wide: 1.4 }; // px: half a line's length, how many, px between them, a wave's length, its height, the colour's width
export const HARBOUR_GAP = 12; // px a piece keeps from the band's edge
export const HARBOUR_INK = { line: 0.4, width: 1.2 }; // the sketch's pencil: alpha and px
export const HARBOUR_REACH = Math.max(QUAY.len, BOAT.half, PIER.len, COIL.r[2], WLINE.half); // the widest a piece reaches from its centre, under GROUND_R
const REACH = { quay: QUAY.len, boat: BOAT.half, pier: PIER.len, coil: COIL.r[2], wline: WLINE.half };
const NO_CENTRE = () => ({ x: -1e6, w: 0 }); // the harbour has no river or path to keep off

export function scatterHarbourScenery(seed, k, course) {
  const r = dice(seed + 15, k);
  const end = landEnd(course);
  const hi = (k + 1) * STRIP_SPAN;
  const water = scatterWater(seed, k, course, end);
  const pieces = [];
  for (let i = 0; i < HARBOUR_TRIES; i++) {
    const x = r() * W;
    const y = HARBOUR_SCENERY_MARGIN + r() * (STRIP_SPAN - 2 * HARBOUR_SCENERY_MARGIN);
    const roll = r();
    const turn = r();
    const kind = (HARBOUR_SHARES.find(([, share]) => roll < share) || ['wline'])[0];
    const reach = REACH[kind];
    const onWater = water.some((p) => Math.abs(x - p.x) < (p.buoy ? BUOY_R : p.rx) + reach && Math.abs(y - p.y) < reach + BUOY_R + 14);
    if (!onWater && clear(course, end, NO_CENTRE, x, hi - y, reach, reach, HARBOUR_GAP)) pieces.push({ x, y, kind, turn });
  }
  return { pieces };
}

const ink = (g, painted, colour, width) => { g.strokeStyle = painted ? colour : rgba(PAL.pencil, HARBOUR_INK.line); g.lineWidth = painted ? width : HARBOUR_INK.width; };
const dot = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 5.5); };

// Quays: a long stone edge with a bollard at intervals; in colour a pale stone band and dark bollards.
function quays(g, list, painted) {
  const trace = (bollards) => {
    g.beginPath();
    for (const p of list) {
      g.moveTo(p.x - QUAY.len, p.y);
      g.lineTo(p.x + QUAY.len, p.y);
      if (!bollards) continue;
      for (let j = 0; j < QUAY.bollards; j++) dot(g, p.x - QUAY.len + ((j + 0.5) / QUAY.bollards) * 2 * QUAY.len, p.y - QUAY.bollard - 1, QUAY.bollard);
    }
    g.stroke();
  };
  if (painted) { ink(g, painted, PAL.stoneLight, QUAY.wide); trace(false); }
  ink(g, painted, painted ? PAL.stoneDark : PAL.pencil, 1);
  trace(true);
}

// Boats: an open hull and a mast; in colour a vermilion-brown hull with a dark edge.
function boats(g, list, painted) {
  const hull = () => list.forEach((p) => {
    g.moveTo(p.x - BOAT.half, p.y);
    g.quadraticCurveTo(p.x, p.y + 2 * BOAT.deep, p.x + BOAT.half, p.y);
  });
  if (painted) {
    g.fillStyle = PAL.brick;
    g.beginPath();
    hull();
    g.fill();
  }
  ink(g, painted, painted ? PAL.brickDark : PAL.pencil, 1);
  g.beginPath();
  hull();
  for (const p of list) { g.moveTo(p.x, p.y + BOAT.deep / 2); g.lineTo(p.x, p.y - BOAT.mast); }
  g.stroke();
}

// Piers: two rails out along the course with posts; in colour a plank band.
function piers(g, list, painted) {
  const trace = (posts) => {
    g.beginPath();
    for (const p of list) {
      for (const side of [-1, 1]) {
        const x = p.x + side * PIER.gap;
        g.moveTo(x, p.y - PIER.len);
        g.lineTo(x, p.y + PIER.len);
        if (!posts) continue;
        for (let j = 0; j < PIER.posts; j++) {
          const y = p.y - PIER.len + ((j + 0.5) / PIER.posts) * 2 * PIER.len;
          g.moveTo(x - PIER.tick, y);
          g.lineTo(x + PIER.tick, y);
        }
      }
    }
    g.stroke();
  };
  if (painted) { ink(g, painted, PAL.bridge, PIER.wide); g.beginPath(); for (const p of list) { g.moveTo(p.x, p.y - PIER.len); g.lineTo(p.x, p.y + PIER.len); } g.stroke(); }
  ink(g, painted, painted ? PAL.bridgeLine : PAL.pencil, 1);
  trace(true);
}

// Coils: a rope coiled in open turns; in colour a rope-coloured line.
function coils(g, list, painted) {
  ink(g, painted, PAL.sandLine, COIL.wide);
  g.beginPath();
  for (const p of list) for (const r of COIL.r) { g.moveTo(p.x + r, p.y); g.arc(p.x, p.y, r, 0, 5.5); }
  g.stroke();
}

// Water lines: short wavy strokes stacked on the water; in colour a darker teal.
function wlines(g, list, painted) {
  ink(g, painted, PAL.riverDeep, WLINE.wide);
  g.beginPath();
  for (const p of list) {
    for (let j = 0; j < WLINE.lines; j++) {
      const y = p.y + (j - 1) * WLINE.step;
      g.moveTo(p.x - WLINE.half * (1 - j * 0.2), y);
      for (let s = -WLINE.half; s <= WLINE.half; s += WLINE.wave) g.lineTo(p.x + s * (1 - j * 0.2), y + (Math.round(s / WLINE.wave) % 2 ? WLINE.rise : -WLINE.rise));
    }
  }
  g.stroke();
}

export function paintHarbourScenery(g, painted, k, seed, course, end) {
  if (k * STRIP_SPAN >= end) return; // the strip lies wholly past the land's end
  const { pieces } = scatterHarbourScenery(seed, k, course);
  for (const [kind, draw] of [['wline', wlines], ['pier', piers], ['quay', quays], ['boat', boats], ['coil', coils]]) {
    const list = pieces.filter((p) => p.kind === kind);
    if (list.length) draw(g, list, painted);
  }
}
