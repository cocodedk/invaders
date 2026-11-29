// The scenery of Leg 4's land (world 22, the Kite Highlands): dry-stone walls across the moor, denser heather and gorse, cairns and a burn between the moor's
// patches, drawn into a strip as pencil or as colour (course-land-moor.js calls it). As the rest of the moor, a function of `at` and of the seed, never of a clock or
// dice: each piece lies whole inside its strip, rolled from the strip's own dice, in the band, clear of the patches and before the land's end.
// Scenery is quieter than any target: on the sketch open pencil lines only (no fill, no closed ring, ink no darker than the valley's scatter) and every piece is
// smaller than a ground target (GROUND_R); the colour lives on the painted twin, which a seed's burst lets through.
//   scatterMoorScenery(seed, k, course) -> { pieces }   the strip's pieces, { x, y, kind, turn } with kind 'wall', 'heath', 'gorse', 'cairn' or 'burn' (y down from the strip's top)
//   paintMoorScenery(g, painted, k, seed, course, end)  draws them
import { PAL } from './wander-kit.js';
import { landEnd } from './course-land-end.js';
import { STRIP_SPAN } from './course-land-valley.js';
import { ink, scatterPieces, pieceOf, paintPieces, keepOff } from './course-land-kit.js';
import { scatterMoor } from './course-land-moor.js';

export const MOOR_TRIES = 120; // pieces tried on a strip: the ones in the band, clear of the patches and before the end stay
const MOOR_SCENERY_MARGIN = 40; // px one keeps from its strip's edges
const MOOR_SHARES = [['wall', 0.2], ['heath', 0.5], ['gorse', 0.7], ['cairn', 0.85]]; // cumulative shares of the tries; the rest are burns
export const WALL = { len: 30, sway: 3, step: 6, stones: 5, tick: 4, wide: 4 }; // px: half the length of a wall, its wobble, its point step, stones along it, a stone's tick, its width in colour
const HEATH = { tufts: 5, spread: 14, len: 7, dot: 3 }; // px: tufts in a clump, how far they scatter, a tuft's length, a heather dot in colour
const GORSE = { dots: 4, spread: 11, dot: 3, tick: 4 }; // px: dots in a clump, how far they scatter, a dot in colour, a pencil cross's arm
export const CAIRN = { r: [7, 5, 3], rise: 5 }; // px: the radii of a cairn's stacked stones, bottom to top, and how far each sits above the last
const BURN = { len: 56, sway: 6, step: 7, wave: 14, wide: 5 }; // px: a burn's length along the course, its wander, its point step, its wave length and its width in colour
const MOOR_GAP = 12; // px a piece keeps from the band's edge and a patch
const REACH = { wall: WALL.len, heath: HEATH.spread + HEATH.len, gorse: GORSE.spread + GORSE.dot, cairn: CAIRN.r[0], burn: BURN.len / 2 + BURN.sway };
export const MOOR_REACH = Math.max(...Object.values(REACH)); // the widest a piece reaches from its centre, under GROUND_R
const PATCH_SCALE = 1.2; // a patch's outline counts this far past its half size when a piece keeps off it

export function scatterMoorScenery(seed, k, course) {
  const end = landEnd(course);
  const patches = scatterMoor(seed, k, course, end);
  const fit = keepOff(REACH, MOOR_GAP, ({ x, y }, reach) => patches.some((p) => ((x - p.x) / (p.rx * PATCH_SCALE + reach)) ** 2 + ((y - p.y) / (p.ry * PATCH_SCALE + reach)) ** 2 < 1));
  return { pieces: scatterPieces({ seed: seed + 14, k, course, end, tries: MOOR_TRIES, make: pieceOf(MOOR_SCENERY_MARGIN, MOOR_SHARES, 'burn'), fit }) };
}

const scatterAt = (p, j, spread) => ({ x: p.x + (Math.sin((p.turn * 7 + j) * 12.9) * spread), y: p.y + (Math.cos((p.turn * 5 + j) * 7.3) * spread * 0.6) });

// Walls: a wobbly line across the moor with short ticks for the stones; in colour a grey band.
function walls(g, list, painted) {
  const trace = (stones) => {
    g.beginPath();
    for (const p of list) {
      for (let s = -WALL.len; s <= WALL.len; s += WALL.step) {
        const y = p.y + Math.sin((s / WALL.step) * 1.7 + p.turn * 6) * WALL.sway;
        if (s === -WALL.len) g.moveTo(p.x + s, y); else g.lineTo(p.x + s, y);
      }
      if (!stones) continue;
      for (let j = 0; j < WALL.stones; j++) {
        const x = p.x - WALL.len + ((j + 0.5) / WALL.stones) * 2 * WALL.len;
        g.moveTo(x, p.y - WALL.tick);
        g.lineTo(x, p.y + WALL.tick);
      }
    }
    g.stroke();
  };
  if (painted) { ink(g, painted, PAL.stone, WALL.wide); trace(false); }
  ink(g, painted, PAL.stoneDark, 1);
  trace(true);
}

// A clump at each piece of `list`: `n` marks scattered over `spread` px; in colour dots of `dot` px in `colour`, on the sketch each mark as mark(g, t) draws it.
function clump(g, list, painted, { n, spread, dot }, colour, mark) {
  if (painted) {
    g.fillStyle = colour;
    g.beginPath();
    for (const p of list) for (let j = 0; j < n; j++) { const t = scatterAt(p, j, spread); g.moveTo(t.x + dot, t.y); g.arc(t.x, t.y, dot, 0, 7); }
    g.fill();
  }
  ink(g, painted, PAL.pencil, 1);
  g.beginPath();
  for (const p of list) for (let j = 0; j < n; j++) mark(g, scatterAt(p, j, spread));
  g.stroke();
}

// Heath: a clump of small tufts; in colour purple dots.
const heaths = (g, list, painted) => clump(g, list, painted, { n: HEATH.tufts, spread: HEATH.spread, dot: HEATH.dot }, PAL.heather, (c, t) => {
  c.moveTo(t.x, t.y);
  c.lineTo(t.x - HEATH.len / 3, t.y - HEATH.len);
  c.moveTo(t.x, t.y);
  c.lineTo(t.x + HEATH.len / 3, t.y - HEATH.len);
});

// Gorse: a few small crosses; in colour yellow dots.
const gorses = (g, list, painted) => clump(g, list, painted, { n: GORSE.dots, spread: GORSE.spread, dot: GORSE.dot }, PAL.gorse, (c, t) => {
  c.moveTo(t.x - GORSE.tick, t.y);
  c.lineTo(t.x + GORSE.tick, t.y);
  c.moveTo(t.x, t.y - GORSE.tick);
  c.lineTo(t.x, t.y + GORSE.tick);
});

// Cairns: three stacked stones, each an open arc on the sketch; in colour pale grey stones.
function cairns(g, list, painted) {
  const stones = (p) => CAIRN.r.map((r, j) => ({ x: p.x, y: p.y - j * CAIRN.rise, r }));
  if (painted) {
    g.fillStyle = PAL.stoneLight;
    g.beginPath();
    for (const p of list) for (const s of stones(p)) { g.moveTo(s.x + s.r, s.y); g.arc(s.x, s.y, s.r, 0, 7); }
    g.fill();
  }
  ink(g, painted, painted ? PAL.stoneDark : PAL.pencil, 1);
  g.beginPath();
  for (const p of list) for (const s of stones(p)) { g.moveTo(s.x + s.r, s.y); g.arc(s.x, s.y, s.r, 0, 5.5); }
  g.stroke();
}

// Burns: one wandering line along the course, wide and blue in colour with a fine edge.
function burns(g, list, painted) {
  const trace = () => {
    g.beginPath();
    for (const p of list) {
      for (let s = -BURN.len / 2; s <= BURN.len / 2; s += BURN.step) {
        const x = p.x + Math.sin(s / BURN.wave + p.turn * 6) * BURN.sway;
        if (s === -BURN.len / 2) g.moveTo(x, p.y + s); else g.lineTo(x, p.y + s);
      }
    }
    g.stroke();
  };
  if (painted) { ink(g, painted, PAL.waterLine, BURN.wide); trace(); }
  ink(g, painted, PAL.riverDeep, 1);
  trace();
}

export function paintMoorScenery(g, painted, k, seed, course, end) {
  if (k * STRIP_SPAN >= end) return; // the strip lies wholly past the land's end
  const { pieces } = scatterMoorScenery(seed, k, course);
  paintPieces(g, painted, pieces, [['burn', burns], ['wall', walls], ['heath', heaths], ['gorse', gorses], ['cairn', cairns]]);
}
