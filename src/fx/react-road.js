// World 22's events (Wanderlight) told as pencil and watercolour on parchment. On the pale parchment an additive flash or ring is a white blob
// (react-ground.js says so), so none is used here: colour is carried by soft opaque puffs and solid chips, plain shapes and no glow. Every count
// goes through emit.js's `count`, so fx.density thins them. Pure: randomness comes from `rng`, `world` is only read.
//   checkpoint   a lantern is lit (core 'checkpoint', at the lantern): warm gold puffs rise from it and a few gold chips jump
//   ability      the ship's gift (wraps STORY.ability's caption, react-story.js): gold puffs rise around the ship; the event has no place of its own
//   seedBurst    a seed bursts (at its x, y over its burst radius r): the paint's own colours puff out over the burst, with chips
//   chip         a bullet struck and flying on: a few violet flecks (the colour of what hurts here)
//   cut          a bullet broken (world 22 only; wraps world's cut, react-world.js): violet chips and a puff of violet, a crack drawn
//   respawn      the ship set down again at the checkpoint: gold puffs rise
//   lineStop     a bullet stopped by your line (core 'lineStop'; Leg 2 on): a few soft graphite puffs that stay where they are and fade in about two seconds, and two graphite flecks
//   lasso        a loop closes (core 'lasso', Leg 3; poly flat [x0, y0, ...], x, y its centre): its outline flashes dark gold for LOOP_FLASH_LIFE (fx.loops, ui/loop-flash-view.js), and LOOP_SPARKS gold sparkles start along its edge and fly outward, solid like the rest (no additive flash on parchment)
//   brushCut     a kite cut by wet ink (core 'brushCut', Leg 4) turns to colour and flies free: one coloured kite (a turning sheet) rises and spins away for FREED_LIFE, its string trailing behind in graphite flecks
//   runBurst     a wet run leaves its mark (core 'runBurst'): a small puff of the paint's colours
//   holdBreak    the Grey Gate falls and colour floods the valley: soft blobs of every paint colour swell over the whole field and fade, and
//                chips of colour fall out of them. The core washes the sky clean on the same tick (course-hold.js washAway), so nothing is
//                drawn where the craft and the bullets were: the flood covers them
import { addParticle } from './particles.js';
import { addLoop } from './fx.js';
import { count, debris } from './emit.js';
import { STORY } from './react-story.js';
import { WORLD } from './react-world.js';
import { between, pick } from '../core/rng.js';
import { TAU } from '../core/math.js';
import { WIDTH, HEIGHT } from '../core/kinds.js';
import { LAND_WOOD, LAND_HIGHLANDS, LAND_HARBOUR } from '../core/levels-8-kit.js';

export const ROAD_WORLD = 22; // the renderer's WANDER_WORLD (ui/wander-kit.js; react-road.test.js keeps the two alike)
// The colours, copied from ui/wander-kit.js PAL (react-road.test.js keeps them alike): the lantern's golds, what hurts, and the paint the valley floods with.
export const GOLDS = ['#e9b949', '#c8901f', '#ffe9a8'];
export const VIOLETS = ['#7a5cc4', '#2e2250'];
export const WOOD_PAINTS = ['#3f7d3a', '#a6d672', '#5a6fd6', '#c3de92', '#b4d9a0']; // Leg 2's: canopy greens, canopy edge, bluebell, clearing (PAL; react-road.test.js keeps them alike)
export const HIGHLANDS_PAINTS = ['#8f5fb8', '#f0cf3c', '#c9d3a0']; // Leg 4's: heather, gorse, moor (PAL; react-highlands.test.js keeps them alike)
export const HARBOUR_PAINTS = ['#d8492b', '#ffc85a', '#b5d3d1']; // Leg 5's: harbour vermilion, lamp gold, still water (PAL; react-road.test.js keeps them alike)
export const GRAPHITE = '#34302c'; // the line's ink (ui/course-line-view.js LINE_COLOUR; react-road.test.js keeps the two alike)
export const PAINTS = ['#a9cf74', '#3fa7a5', '#d8c35a', '#4f8f45', '#bee68c', '#e0533a', '#e9b949', '#4fc3c0'];

export const GLOW = { checkpoint: 8, ability: 6, respawn: 8, chips: 6, spread: 26, size: 24, rise: 90 }; // gold puffs of each (counts), gold chips of a checkpoint, and the puffs' spread, radius (px) and rise (px/s)
export const SEED = { puffs: 12, chips: 8, size: 24, chipSpeed: 220, chipSize: [3, 6] };
export const FLECKS = { chip: 3, cut: 8, speed: 180, cutSpeed: 320, size: [2, 5], puffs: 2 }; // violet chips of a struck and a broken bullet, their speeds (px/s at most) and sizes (px radius)
export const SMUDGE = { puffs: 3, chips: 2, spread: 10, size: 16, grow: 14, life: [1.8, 2.2], chipSpeed: 90, chipSize: [2, 4] }; // the smudge a broken shot leaves: puffs (swelling, not rising) and flecks (level or falling, never up)
export const LOOP_SPARKS = 48; // sparkles a closing loop bursts, spread evenly along its edge
export const LOOP_FLASH_LIFE = 0.2; // s the closed loop's outline stays lit, fading
export const SPARKLE = { jitter: 6, speed: [60, 200], size: [2, 4], life: [0.5, 0.9], drag: 2 }; // their scatter off the edge (px), outward speed (px/s), radius (px) and life (s)
export const FREED_LIFE = 1.6; // s a freed kite flies, fading
export const KITE = { size: 30, spread: 8, lift: 50, rise: 340, drift: 60, drag: 0.6 }; // the freed kite: half-height (px), scatter (px), how far above the cut it starts (clear of the pop-up and kill ring), rise (px/s at most; it rises at least half) and sideways drift (px/s at most), drag
export const STRING = { chips: 9, size: [4, 5], life: 1.3 }; // its string: graphite flecks (debris) spaced from the cut to the kite, each moving a share of the kite's velocity so they stay a line; radius (px) and life (s)
const PUFF_DRIFT = 30; // px/s: a puff slides sideways this much at most, either way, unless it says otherwise
export const PUFF = { puffs: 4, spread: 12, size: 14, grow: 18 }; // a run burst's puff of colour
export const FLOOD = { spots: 14, puffs: 5, chips: 3, spread: 240, size: [40, 70], grow: 90, life: [1.4, 2.4], chipSpeed: 420, chipSize: [4, 9] }; // a spot is a place, spread over the field, where puffs and chips come from

// k soft puffs of `colors` over a radius of `spread` px around (x, y), each starting at `size` and swelling, rising at `rise` px/s (0 drifts), sliding sideways by `drift` px/s at most.
export function puffs(fx, rng, x, y, k, colors, { spread, size, rise = 0, grow = size, life = [0.9, 1.5], drift = PUFF_DRIFT }) {
  for (let i = 0, m = count(fx, k); i < m; i++) {
    addParticle(fx, {
      x: x + between(rng, -spread, spread), y: y + between(rng, -spread, spread), vx: between(rng, -drift, drift), vy: -rise * between(rng, 0.5, 1),
      life: between(rng, life[0], life[1]), size, grow, color: pick(rng, colors), kind: 'smoke', drag: 1.2,
    });
  }
}

// k flat scraps of `colors` (page particles: a fold's paper, its ash) thrown from (x, y) in every direction, up at most `speed` px/s, each living `life` s at a radius of `size` px.
export function scraps(fx, rng, x, y, k, colors, { speed, size, life, gravity, drag }) {
  for (let i = 0, m = count(fx, k); i < m; i++) {
    const a = rng() * TAU;
    const v = between(rng, speed * 0.3, speed);
    addParticle(fx, {
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, life: between(rng, life[0], life[1]),
      size: between(rng, size[0], size[1]), grow: 0, color: pick(rng, colors), kind: 'page', gravity, drag,
    });
  }
}

// k solid sparks of `colors` thrown from (x, y) in every direction (kept within +-`jitter` px of it when that is set), each at `minShare` to 1 times `speed` px/s,
// `lift` px/s upward more, pulled down by `gravity` (0 if none), shrinking at `grow` (negative), living `life` s at a radius of `size` px.
export function sparks(fx, rng, x, y, k, colors, { speed, minShare, size, life, grow, drag, gravity = 0, jitter = 0, lift = 0 }) {
  for (let i = 0, m = count(fx, k); i < m; i++) {
    const a = rng() * TAU;
    const v = between(rng, speed * minShare, speed);
    addParticle(fx, {
      x: jitter ? x + between(rng, -jitter, jitter) : x, y: jitter ? y + between(rng, -jitter, jitter) : y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - lift, life: between(rng, life[0], life[1]),
      size: between(rng, size[0], size[1]), grow, color: pick(rng, colors), kind: 'spark', gravity, drag,
    });
  }
}

const lit = (fx, rng, x, y, k) => puffs(fx, rng, x, y, k, GOLDS, { spread: GLOW.spread, size: GLOW.size, rise: GLOW.rise });

function checkpoint(fx, ev, rng) {
  lit(fx, rng, ev.x, ev.y, GLOW.checkpoint);
  debris(fx, rng, ev.x, ev.y, GLOW.chips, GOLDS, SEED.chipSpeed, SEED.chipSize);
}

const abilityFor = (caption) => (fx, ev, rng, world) => {
  caption(fx, ev, rng, world);
  if (world?.ship) lit(fx, rng, world.ship.x, world.ship.y, GLOW.ability);
};

const LAND_PAINTS = { [LAND_WOOD]: WOOD_PAINTS, [LAND_HIGHLANDS]: HIGHLANDS_PAINTS, [LAND_HARBOUR]: HARBOUR_PAINTS };
const paintsOf = (fx) => LAND_PAINTS[fx.land] ?? PAINTS; // the land the session's leg learned (react-story.js openLeg)

function seedBurst(fx, ev, rng) {
  const paints = paintsOf(fx);
  puffs(fx, rng, ev.x, ev.y, SEED.puffs, paints, { spread: ev.r ?? 0, size: SEED.size });
  debris(fx, rng, ev.x, ev.y, SEED.chips, paints, SEED.chipSpeed, SEED.chipSize);
}

function chip(fx, ev, rng) {
  debris(fx, rng, ev.x, ev.y, FLECKS.chip, VIOLETS, FLECKS.speed, FLECKS.size);
}

function snap(fx, ev, rng) {
  debris(fx, rng, ev.x, ev.y, FLECKS.cut, VIOLETS, FLECKS.cutSpeed, FLECKS.size);
  puffs(fx, rng, ev.x, ev.y, FLECKS.puffs, VIOLETS, { spread: GLOW.spread / 2, size: GLOW.size / 2 });
}

const cutFor = (usual) => (fx, ev, rng, world) => (world?.level?.world === ROAD_WORLD ? snap(fx, ev, rng) : usual(fx, ev, rng, world));

// The line stopped a bullet: graphite puffs that stay put and flecks that drop or drift sideways, never up.
function lineStop(fx, ev, rng) {
  puffs(fx, rng, ev.x, ev.y, SMUDGE.puffs, [GRAPHITE], SMUDGE);
  for (let i = 0, m = count(fx, SMUDGE.chips); i < m; i++) {
    addParticle(fx, {
      x: ev.x + between(rng, -SMUDGE.spread, SMUDGE.spread), y: ev.y + between(rng, -SMUDGE.spread, SMUDGE.spread),
      vx: between(rng, -SMUDGE.chipSpeed, SMUDGE.chipSpeed), vy: between(rng, 0, SMUDGE.chipSpeed), life: between(rng, SMUDGE.life[0], SMUDGE.life[1]),
      size: between(rng, SMUDGE.chipSize[0], SMUDGE.chipSize[1]), grow: -1, color: GRAPHITE, kind: 'debris', gravity: 0, drag: 1.2,
    });
  }
}

function lasso(fx, ev, rng) {
  const n = Math.floor(ev.poly.length / 2);
  if (n === 0) return;
  addLoop(fx, { poly: ev.poly, life: LOOP_FLASH_LIFE });
  for (let i = 0, m = count(fx, LOOP_SPARKS); i < m; i++) {
    const k = Math.floor((i * n) / m);
    const [x, y] = [ev.poly[2 * k] + between(rng, -SPARKLE.jitter, SPARKLE.jitter), ev.poly[2 * k + 1] + between(rng, -SPARKLE.jitter, SPARKLE.jitter)];
    const [dx, dy] = [x - ev.x, y - ev.y];
    const d = Math.hypot(dx, dy) || 1;
    const v = between(rng, SPARKLE.speed[0], SPARKLE.speed[1]);
    addParticle(fx, {
      x, y, vx: (dx / d) * v, vy: (dy / d) * v, life: between(rng, SPARKLE.life[0], SPARKLE.life[1]),
      size: between(rng, SPARKLE.size[0], SPARKLE.size[1]), grow: -1, color: pick(rng, GOLDS), kind: 'spark', drag: SPARKLE.drag,
    });
  }
}

function brushCut(fx, ev, rng) {
  const [x, vx, vy] = [ev.x + between(rng, -KITE.spread, KITE.spread), between(rng, -KITE.drift, KITE.drift), -between(rng, KITE.rise / 2, KITE.rise)];
  addParticle(fx, { x, y: ev.y - KITE.lift, vx, vy, life: FREED_LIFE, size: KITE.size, grow: 0, color: pick(rng, paintsOf(fx)), kind: 'kite', drag: KITE.drag });
  for (let i = 1, m = count(fx, STRING.chips); i <= m; i++) { // the string: a line of flecks from the cut up to the kite
    const share = 1 - i / (m + 1);
    addParticle(fx, {
      x: ev.x + (x - ev.x) * share, y: ev.y - KITE.lift * share, vx: vx * share, vy: vy * share, life: STRING.life,
      size: between(rng, STRING.size[0], STRING.size[1]), grow: 0, color: GRAPHITE, kind: 'debris', drag: KITE.drag,
    });
  }
}

const runBurst = (fx, ev, rng) => puffs(fx, rng, ev.x, ev.y, PUFF.puffs, paintsOf(fx), PUFF);

function respawn(fx, ev, rng) {
  lit(fx, rng, ev.x, ev.y, GLOW.respawn);
}

function holdBreak(fx, ev, rng) {
  const paints = paintsOf(fx);
  for (let i = 0; i < FLOOD.spots; i++) {
    const [x, y] = [between(rng, 0, WIDTH), between(rng, 0, HEIGHT)];
    puffs(fx, rng, x, y, FLOOD.puffs, paints, { spread: FLOOD.spread, size: between(rng, FLOOD.size[0], FLOOD.size[1]), grow: FLOOD.grow, life: FLOOD.life });
    debris(fx, rng, x, y, FLOOD.chips, paints, FLOOD.chipSpeed, FLOOD.chipSize);
  }
}

export const ROAD = { checkpoint, ability: abilityFor(STORY.ability), seedBurst, chip, cut: cutFor(WORLD.cut), lineStop, lasso, brushCut, runBurst, respawn, holdBreak };
