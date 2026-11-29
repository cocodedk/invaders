// World 22, Leg 5's dragon events told as pencil and watercolour (solid like the rest of the world: no additive flash or ring on parchment). Pure:
// randomness comes from `rng`, `world` is only read. Every count goes through emit.js's `count`, so fx.density thins them.
//   dragonCall   a loop called a dragon (core 'dragonCall' at its head): two gold rings swell from the head and fade (kind 'inkring', ui/loop-flash-view.js),
//                and puffs and chips of harbour vermilion and lamp gold burst from it
//   lasso        wraps road's lasso: a loop that closed round a living dragon's part (it was not called, so the dragon still stands in the world) also
//                ripples there, one graphite ring, the loop snapping off
//   dragonFold   a dragon folds (core 'dragonFold' at its head): one shared burst of grey paper scraps (page particles) and graphite chips, not one a part
import { addParticle } from './particles.js';
import { addRing } from './fx.js';
import { count, debris } from './emit.js';
import { ROAD, GOLDS, GRAPHITE } from './react-road.js';
import { between, pick } from '../core/rng.js';
import { TAU } from '../core/math.js';

export const HARBOUR_COLOURS = ['#d8492b', '#e9b949']; // harbour vermilion and lamp gold (ui/course-ally-view.js ALLY_COLOURS; react-harbour.test.js keeps them alike)
export const PAPER_GREYS = ['#d9d3c4', '#b9b3a6', '#8d877b']; // the dragons' grey paper
export const CALL_RING = { rings: 2, r0: 40, maxR: 260, life: 0.9, width: 10, colors: [GOLDS[1], GOLDS[0]] }; // the call's rings: how many (each r0 larger), their reach (px), life (s), line width (px) and colours
export const CALL_BURST = { puffs: 10, chips: 12, spread: 30, size: 22, grow: 30, rise: 60, chipSpeed: 300, chipSize: [3, 7] };
export const RIPPLE = { r0: 20, maxR: 90, life: 0.5, width: 5, color: GRAPHITE }; // the ripple of a loop slipping off a dragon
export const FOLD = { pages: 14, chips: 10, speed: 260, pageSize: [14, 22], pageLife: [0.9, 1.6], chipSize: [3, 6] }; // a fold's scraps: sheets (their radius px and life s) and chips

function ring(fx, x, y, k, r0, color, spec) {
  addRing(fx, { x, y, r0: r0 + k * (spec.r0 ?? 0), maxR: spec.maxR, width: spec.width, color, kind: 'inkring', life: spec.life });
}

function dragonCall(fx, ev, rng) {
  CALL_RING.colors.slice(0, CALL_RING.rings).forEach((c, k) => ring(fx, ev.x, ev.y, k, 0, c, CALL_RING));
  for (let i = 0, m = count(fx, CALL_BURST.puffs); i < m; i++) {
    addParticle(fx, {
      x: ev.x + between(rng, -CALL_BURST.spread, CALL_BURST.spread), y: ev.y + between(rng, -CALL_BURST.spread, CALL_BURST.spread),
      vx: between(rng, -60, 60), vy: -CALL_BURST.rise * between(rng, 0.5, 1), life: between(rng, 0.9, 1.5), size: CALL_BURST.size,
      grow: CALL_BURST.grow, color: pick(rng, HARBOUR_COLOURS), kind: 'smoke', drag: 1.2,
    });
  }
  debris(fx, rng, ev.x, ev.y, CALL_BURST.chips, HARBOUR_COLOURS, CALL_BURST.chipSpeed, CALL_BURST.chipSize);
}

function inside(poly, x, y) { // the loop's flat points [x0, y0, ...]: is (x, y) in it
  let odd = false;
  const n = Math.floor(poly.length / 2);
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [ax, ay, bx, by] = [poly[2 * i], poly[2 * i + 1], poly[2 * j], poly[2 * j + 1]];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
}

const rippleFor = (usual) => (fx, ev, rng, world) => {
  usual(fx, ev, rng, world);
  const held = world?.aliens?.filter((a) => a.path === 'dragon' && a.hp > 0 && inside(ev.poly, a.x, a.y));
  const at = held?.find((a) => a.i === 0) ?? held?.[0];
  if (at) ring(fx, at.x, at.y, 0, RIPPLE.r0, RIPPLE.color, RIPPLE);
};

function dragonFold(fx, ev, rng) {
  for (let i = 0, m = count(fx, FOLD.pages); i < m; i++) {
    const a = rng() * TAU;
    const v = between(rng, FOLD.speed * 0.3, FOLD.speed);
    addParticle(fx, {
      x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - FOLD.speed * 0.3, life: between(rng, FOLD.pageLife[0], FOLD.pageLife[1]),
      size: between(rng, FOLD.pageSize[0], FOLD.pageSize[1]), grow: 0, color: pick(rng, PAPER_GREYS), kind: 'page', gravity: 120, drag: 1.4,
    });
  }
  debris(fx, rng, ev.x, ev.y, FOLD.chips, [GRAPHITE, ...PAPER_GREYS], FOLD.speed, FOLD.chipSize);
}

export const HARBOUR = { dragonCall, dragonFold, lasso: rippleFor(ROAD.lasso) };
