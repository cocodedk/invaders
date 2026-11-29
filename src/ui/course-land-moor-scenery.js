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
import { ink, scatterPieces, pieceOf, paintPieces } from './course-land-kit.js';
import { scatterMoor } from './course-land-moor.js';

export const MOOR_TRIES = 120; // pieces tried on a strip: the ones in the band, clear of the patches and before the end stay
export const MOOR_SCENERY_MARGIN = 40; // px one keeps from its strip's edges
export const MOOR_SHARES = [['wall', 0.2], ['heath', 0.5], ['gorse', 0.7], ['cairn', 0.85]]; // cumulative shares of the tries; the rest are burns
export const WALL = { len: 30, sway: 3, step: 6, stones: 5, tick: 4, wide: 4 }; // px: half the length of a wall, its wobble, its point step, stones along it, a stone's tick, its width in colour
export const HEATH = { tufts: 5, spread: 14, len: 7, dot: 3 }; // px: tufts in a clump, how far they scatter, a tuft's length, a heather dot in colour
export const GORSE = { dots: 4, spread: 11, dot: 3, tick: 4 }; // px: dots in a clump, how far they scatter, a dot in colour, a pencil cross's arm
export const CAIRN = { r: [7, 5, 3], rise: 5 }; // px: the radii of a cairn's stacked stones, bottom to top, and how far each sits above the last
export const BURN = { len: 56, sway: 6, step: 7, wave: 14, wide: 5 }; // px: a burn's length along the course, its wander, its point step, its wave length and its width in colour
export const MOOR_GAP = 12; // px a piece keeps from the band's edge and a patch
export const MOOR_REACH = Math.max(WALL.len, HEATH.spread + HEATH.len, GORSE.spread + GORSE.dot, CAIRN.r[0], BURN.len / 2 + BURN.sway); // the widest a piece reaches from its centre, under GROUND_R
const REACH = { wall: WALL.len, heath: HEATH.spread + HEATH.len, gorse: GORSE.spread + GORSE.dot, cairn: CAIRN.r[0], burn: BURN.len / 2 + BURN.sway };
const PATCH_SCALE = 1.2; // a patch's outline counts this far past its half size when a piece keeps off it

export function scatterMoorScenery(seed, k, course) {
  const end = landEnd(course);
  const patches = scatterMoor(seed, k, course, end);
  const fit = ({ x, y, kind }) => {
    const reach = REACH[kind];
    const onPatch = patches.some((p) => ((x - p.x) / (p.rx * PATCH_SCALE + reach)) ** 2 + ((y - p.y) / (p.ry * PATCH_SCALE + reach)) ** 2 < 1);
    return !onPatch && [reach, reach, MOOR_GAP];
  };
  return { pieces: scatterPieces({ seed: seed + 14, k, course, end, tries: MOOR_TRIES, make: pieceOf(MOOR_SCENERY_MARGIN, MOOR_SHARES, 'burn'), fit }) };
}

const scatterAt = (p, j, n, spread) => ({ x: p.x + (Math.sin((p.turn * 7 + j) * 12.9) * spread), y: p.y + (Math.cos((p.turn * 5 + j) * 7.3) * spread * 0.6), n });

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

// Heath: a clump of small tufts; in colour purple dots.
function heaths(g, list, painted) {
  if (painted) {
    g.fillStyle = PAL.heather;
    g.beginPath();
    for (const p of list) for (let j = 0; j < HEATH.tufts; j++) { const t = scatterAt(p, j, 0, HEATH.spread); g.moveTo(t.x + HEATH.dot, t.y); g.arc(t.x, t.y, HEATH.dot, 0, 7); }
    g.fill();
  }
  ink(g, painted, PAL.pencil, 1);
  g.beginPath();
  for (const p of list) {
    for (let j = 0; j < HEATH.tufts; j++) {
      const t = scatterAt(p, j, 0, HEATH.spread);
      g.moveTo(t.x, t.y);
      g.lineTo(t.x - HEATH.len / 3, t.y - HEATH.len);
      g.moveTo(t.x, t.y);
      g.lineTo(t.x + HEATH.len / 3, t.y - HEATH.len);
    }
  }
  g.stroke();
}

// Gorse: a few small crosses; in colour yellow dots.
function gorses(g, list, painted) {
  if (painted) {
    g.fillStyle = PAL.gorse;
    g.beginPath();
    for (const p of list) for (let j = 0; j < GORSE.dots; j++) { const t = scatterAt(p, j, 0, GORSE.spread); g.moveTo(t.x + GORSE.dot, t.y); g.arc(t.x, t.y, GORSE.dot, 0, 7); }
    g.fill();
  }
  ink(g, painted, PAL.pencil, 1);
  g.beginPath();
  for (const p of list) {
    for (let j = 0; j < GORSE.dots; j++) {
      const t = scatterAt(p, j, 0, GORSE.spread);
      g.moveTo(t.x - GORSE.tick, t.y);
      g.lineTo(t.x + GORSE.tick, t.y);
      g.moveTo(t.x, t.y - GORSE.tick);
      g.lineTo(t.x, t.y + GORSE.tick);
    }
  }
  g.stroke();
}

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
