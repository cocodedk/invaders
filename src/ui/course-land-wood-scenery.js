// The scenery of Leg 2's land (world 22, the Pencil Wood): denser canopies (small copses), fallen logs, ferns, toadstools and faint side paths between the wood's
// path, clearings and crowns, drawn into a strip as pencil or as colour (course-land-wood.js calls it). As the rest of the wood, a function of `at` and of the seed,
// never of a clock or dice: each piece lies whole inside its strip, rolled from the strip's own dice, in the band, off the path, clear of the crowns and before the end.
// Scenery is quieter than any target: on the sketch open pencil lines only (no fill, no closed ring, ink no darker than the valley's scatter) and every piece is
// smaller than a ground target (GROUND_R); the colour lives on the painted twin, which a seed's burst lets through.
//   scatterWoodScenery(seed, k, course) -> { pieces }   the strip's pieces, { x, y, kind, turn } with kind 'copse', 'log', 'fern', 'toadstool' or 'sidepath' (y down from the strip's top)
//   paintWoodScenery(g, painted, k, seed, course, end)  draws them
import { W, rgba } from './sprites.js';
import { PAL } from './wander-kit.js';
import { landEnd } from './course-land-end.js';
import { STRIP_SPAN, dice, clear } from './course-land-valley.js';
import { pathAt, scatterWood } from './course-land-wood.js';

export const WOOD_SCENERY_MIN = 12; // pieces every whole strip of the leg holds, at least
export const WOOD_BAKE_OPS_MAX = 640; // draw calls a strip's whole bake may make
export const WOOD_TRIES = 200; // pieces tried on a strip: the ones in the band, off the path, clear of the crowns and before the end stay
export const WOOD_SCENERY_MARGIN = 40; // px one keeps from its strip's edges
export const KIND_SHARES = [['copse', 0.2], ['log', 0.4], ['fern', 0.65], ['toadstool', 0.8]]; // cumulative shares of the tries; the rest are side paths
export const COPSE = { r: 11, bumps: 3, spread: 9 }; // px: a small canopy's radius, how many overlap, how far apart they sit
export const LOG = { len: 15, r: 4 }; // px: half the length of a fallen log and its half thickness
export const FERN = { fronds: 5, len: 12, fan: 1.1 }; // fronds from a base point, their length in px and the half fan in radians
export const TOAD = { cap: 5, stem: 5, gap: 9 }; // px: a toadstool's cap radius, its stem's height and the gap between the pair
export const SIDEPATH = { len: 70, sway: 7, step: 7, wave: 12, wide: 5 }; // px: a faint side path's length along the course, its wander, its point step, its wave length and its width in colour
export const WOOD_GAP = 12; // px a piece keeps from the band's edge, the path and a crown
export const WOOD_INK = { line: 0.4, width: 1.2 }; // the sketch's pencil: alpha and px
export const WOOD_REACH = Math.max(COPSE.r + COPSE.spread, LOG.len, FERN.len, 2 * TOAD.gap, SIDEPATH.len / 2); // the widest a piece reaches from its centre, under GROUND_R
const REACH = { copse: COPSE.r + COPSE.spread, log: LOG.len, fern: FERN.len, toadstool: 2 * TOAD.gap, sidepath: SIDEPATH.len / 2 };
const CROWN_SCALE = 1.3; // a crown's scalloped ring reaches this far past its radius

export function scatterWoodScenery(seed, k, course) {
  const r = dice(seed + 13, k);
  const end = landEnd(course);
  const hi = (k + 1) * STRIP_SPAN;
  const { crowns } = scatterWood(seed, k, course);
  const pieces = [];
  for (let i = 0; i < WOOD_TRIES; i++) {
    const x = r() * W;
    const y = WOOD_SCENERY_MARGIN + r() * (STRIP_SPAN - 2 * WOOD_SCENERY_MARGIN);
    const roll = r();
    const turn = r();
    const kind = (KIND_SHARES.find(([, share]) => roll < share) || ['sidepath'])[0];
    const reach = REACH[kind];
    if (clear(course, end, pathAt, x, hi - y, reach, reach, WOOD_GAP) && !crowns.some((t) => Math.hypot(t.x - x, t.y - y) < t.s * CROWN_SCALE + reach)) pieces.push({ x, y, kind, turn });
  }
  return { pieces };
}

const ink = (g, painted, colour, width) => { g.strokeStyle = painted ? colour : rgba(PAL.pencil, WOOD_INK.line); g.lineWidth = painted ? width : WOOD_INK.width; };
const bumpAt = (p, j) => ({ x: p.x + (j - (COPSE.bumps - 1) / 2) * COPSE.spread, y: p.y + (((j + Math.floor(p.turn * 7)) % 2) ? COPSE.r / 3 : 0) });

// Copses: overlapping open arcs, a ring left open on the sketch; in colour filled leaf-green.
function copses(g, list, painted) {
  if (painted) {
    g.fillStyle = PAL.canopy;
    g.beginPath();
    for (const p of list) for (let j = 0; j < COPSE.bumps; j++) { const b = bumpAt(p, j); g.moveTo(b.x + COPSE.r, b.y); g.arc(b.x, b.y, COPSE.r, 0, 7); }
    g.fill();
  }
  ink(g, painted, PAL.canopyLight, WOOD_INK.width);
  g.beginPath();
  for (const p of list) for (let j = 0; j < COPSE.bumps; j++) { const b = bumpAt(p, j); g.moveTo(b.x + COPSE.r, b.y); g.arc(b.x, b.y, COPSE.r, 0, 5.5); }
  g.stroke();
}

// Logs: two long lines and the open arc of the cut end; in colour pale wood between them.
function logs(g, list, painted) {
  if (painted) {
    g.fillStyle = PAL.woodBare;
    for (const p of list) g.fillRect(p.x - LOG.len, p.y - LOG.r, 2 * LOG.len, 2 * LOG.r);
  }
  ink(g, painted, PAL.glider, WOOD_INK.width);
  g.beginPath();
  for (const p of list) {
    for (const s of [-1, 1]) { g.moveTo(p.x - LOG.len, p.y + s * LOG.r); g.lineTo(p.x + LOG.len, p.y + s * LOG.r); }
    g.moveTo(p.x - LOG.len + LOG.r, p.y);
    g.arc(p.x - LOG.len, p.y, LOG.r, 0, 5);
  }
  g.stroke();
}

// Ferns: fronds fanned from a base point.
function ferns(g, list, painted) {
  ink(g, painted, PAL.leaf, 2);
  g.beginPath();
  for (const p of list) {
    for (let j = 0; j < FERN.fronds; j++) {
      const a = -Math.PI / 2 + (j / (FERN.fronds - 1) - 0.5) * 2 * FERN.fan;
      g.moveTo(p.x, p.y);
      g.lineTo(p.x + Math.cos(a) * FERN.len, p.y + Math.sin(a) * FERN.len);
    }
  }
  g.stroke();
}

// Toadstools: a pair, each a dome cap on a stem; in colour a brick-red cap on a pale stem.
function toadstools(g, list, painted) {
  const caps = (p) => [{ x: p.x - TOAD.gap / 2, y: p.y }, { x: p.x + TOAD.gap / 2, y: p.y - TOAD.stem / 2 }];
  if (painted) {
    g.fillStyle = PAL.brick;
    g.beginPath();
    for (const p of list) for (const c of caps(p)) { g.moveTo(c.x + TOAD.cap, c.y); g.arc(c.x, c.y, TOAD.cap, 0, Math.PI, true); }
    g.fill();
  }
  ink(g, painted, PAL.paperLine, WOOD_INK.width);
  g.beginPath();
  for (const p of list) {
    for (const c of caps(p)) {
      g.moveTo(c.x + TOAD.cap, c.y);
      g.arc(c.x, c.y, TOAD.cap, 0, Math.PI, true);
      g.moveTo(c.x, c.y);
      g.lineTo(c.x, c.y + TOAD.stem);
    }
  }
  g.stroke();
}

// Side paths: one wandering faint line along the course, wide and sandy in colour with a fine edge.
function sidepaths(g, list, painted) {
  const trace = () => {
    g.beginPath();
    for (const p of list) {
      for (let s = -SIDEPATH.len / 2; s <= SIDEPATH.len / 2; s += SIDEPATH.step) {
        const x = p.x + Math.sin(s / SIDEPATH.wave + p.turn * 6) * SIDEPATH.sway;
        if (s === -SIDEPATH.len / 2) g.moveTo(x, p.y + s); else g.lineTo(x, p.y + s);
      }
    }
    g.stroke();
  };
  if (painted) { ink(g, painted, PAL.sand, SIDEPATH.wide); trace(); }
  ink(g, painted, PAL.sandLine, 1);
  trace();
}

export function paintWoodScenery(g, painted, k, seed, course, end) {
  if (k * STRIP_SPAN >= end) return; // the strip lies wholly past the land's end
  const { pieces } = scatterWoodScenery(seed, k, course);
  for (const [kind, draw] of [['sidepath', sidepaths], ['log', logs], ['fern', ferns], ['toadstool', toadstools], ['copse', copses]]) {
    const list = pieces.filter((p) => p.kind === kind);
    if (list.length) draw(g, list, painted);
  }
}
