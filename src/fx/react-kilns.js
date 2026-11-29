// World 22, Leg 6's events told in pencil and firelight (solid like the rest of the world: no additive flash or ring on parchment). Pure: randomness
// comes from `rng`, `world` is only read. Every count goes through emit.js's `count`, so fx.density thins them.
//   kindle       a heap is kindled (core 'kindle' { x, y, freed }): gold sparks and kiln-rose sparks erupt from it with a few warm puffs; a freed bird (one
//                already flew) also rises and bursts into fireflies, gold motes that drift up and fade slowly
//   phoenixFold  a phoenix folds (core 'phoenixFold' { x, y, reborn }): one shared burst of grey ash flakes (page particles), not one a part
//   emberOut     the coal goes out (core 'emberOut' { x, y }): a puff of pale steam that rises
import { addParticle } from './particles.js';
import { count } from './emit.js';
import { GOLDS } from './react-road.js';
import { between, pick } from '../core/rng.js';
import { TAU } from '../core/math.js';

export const KILN_ROSES = ['#e8707c', '#d8492b']; // kiln rose and ember red (ui/course-fire-view.js KILN_ROSE; react-kilns.test.js keeps the first alike)
export const ASH_GREYS = ['#d9d3c4', '#b9b3a6', '#8d877b', '#5f5a55']; // the phoenix's grey paper and its cinders
export const STEAM_COLOURS = ['#efe9dc', '#d9d3c4'];
export const KINDLE = { sparks: 22, puffs: 6, spread: 40, speed: 380, size: [2, 5], life: [0.5, 1], gravity: 160, drag: 1.6, puffSize: 20, puffGrow: 36, puffRise: 70 }; // the eruption: sparks (px/s at most, radius px, life s), warm puffs
export const FIREFLIES = { n: 14, life: [1.6, 2.6], size: [2, 4], speed: 120, rise: 90, lift: 60, drag: 0.8 }; // a freed bird's motes: how many, life (s), radius (px), scatter and rise (px/s), the upward pull (px/s^2)
export const FOLD_ASH = { flakes: 16, speed: 240, size: [10, 18], life: [1, 1.8], gravity: 90, drag: 1.4 };
export const KINDLE_PUFF_DRIFT = 40; // px/s: a warm puff drifts sideways this much at most, either way
export const KINDLE_PUFF_LIFE = [0.9, 1.4]; // s a warm puff lives
export const SPARK_SPEED_MIN = 0.3; // x KINDLE.speed: the slowest spark
export const PUFF_RISE_MIN = 0.5; // x the rise: the slowest puff or mote
export const STEAM_DRIFT = 20; // px/s: a steam puff drifts sideways this much at most, either way
export const STEAM = { puffs: 4, spread: 10, size: 12, grow: 22, rise: 70, life: [0.8, 1.3] };

function kindle(fx, ev, rng) {
  const colours = [...GOLDS, ...GOLDS, ...KILN_ROSES]; // mostly gold
  for (let i = 0, m = count(fx, KINDLE.sparks); i < m; i++) {
    const a = rng() * TAU;
    const v = between(rng, KINDLE.speed * SPARK_SPEED_MIN, KINDLE.speed);
    addParticle(fx, {
      x: ev.x + between(rng, -KINDLE.spread, KINDLE.spread) * 0.5, y: ev.y + between(rng, -KINDLE.spread, KINDLE.spread) * 0.5,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - KINDLE.speed * 0.2, life: between(rng, KINDLE.life[0], KINDLE.life[1]),
      size: between(rng, KINDLE.size[0], KINDLE.size[1]), grow: -1, color: pick(rng, colours), kind: 'spark', gravity: KINDLE.gravity, drag: KINDLE.drag,
    });
  }
  for (let i = 0, m = count(fx, KINDLE.puffs); i < m; i++) {
    addParticle(fx, {
      x: ev.x + between(rng, -KINDLE.spread, KINDLE.spread), y: ev.y + between(rng, -KINDLE.spread, KINDLE.spread) * 0.5, vx: between(rng, -KINDLE_PUFF_DRIFT, KINDLE_PUFF_DRIFT),
      vy: -KINDLE.puffRise * between(rng, PUFF_RISE_MIN, 1), life: between(rng, KINDLE_PUFF_LIFE[0], KINDLE_PUFF_LIFE[1]), size: KINDLE.puffSize, grow: KINDLE.puffGrow, color: pick(rng, KILN_ROSES), kind: 'smoke', drag: 1.2,
    });
  }
  if (!ev.freed) return;
  for (let i = 0, m = count(fx, FIREFLIES.n); i < m; i++) {
    addParticle(fx, {
      x: ev.x, y: ev.y, vx: between(rng, -FIREFLIES.speed, FIREFLIES.speed), vy: -between(rng, FIREFLIES.rise * PUFF_RISE_MIN, FIREFLIES.rise),
      life: between(rng, FIREFLIES.life[0], FIREFLIES.life[1]), size: between(rng, FIREFLIES.size[0], FIREFLIES.size[1]), grow: -0.5,
      color: pick(rng, GOLDS), kind: 'spark', gravity: -FIREFLIES.lift, drag: FIREFLIES.drag,
    });
  }
}

function phoenixFold(fx, ev, rng) {
  for (let i = 0, m = count(fx, FOLD_ASH.flakes); i < m; i++) {
    const a = rng() * TAU;
    const v = between(rng, FOLD_ASH.speed * 0.3, FOLD_ASH.speed);
    addParticle(fx, {
      x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - FOLD_ASH.speed * 0.3, life: between(rng, FOLD_ASH.life[0], FOLD_ASH.life[1]),
      size: between(rng, FOLD_ASH.size[0], FOLD_ASH.size[1]), grow: 0, color: pick(rng, ASH_GREYS), kind: 'page', gravity: FOLD_ASH.gravity, drag: FOLD_ASH.drag,
    });
  }
}

function emberOut(fx, ev, rng) {
  for (let i = 0, m = count(fx, STEAM.puffs); i < m; i++) {
    addParticle(fx, {
      x: ev.x + between(rng, -STEAM.spread, STEAM.spread), y: ev.y + between(rng, -STEAM.spread, STEAM.spread), vx: between(rng, -STEAM_DRIFT, STEAM_DRIFT),
      vy: -STEAM.rise * between(rng, PUFF_RISE_MIN, 1), life: between(rng, STEAM.life[0], STEAM.life[1]), size: STEAM.size, grow: STEAM.grow, color: pick(rng, STEAM_COLOURS), kind: 'smoke', drag: 1.2,
    });
  }
}

export const KILNS = { kindle, phoenixFold, emberOut };
