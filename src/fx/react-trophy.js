// World 22's trophies in fx. Pure: randomness comes from `rng`, every count goes through emit.js's `count`.
//   rebirth   the phoenix's trophy spends itself (core 'rebirth' { x, y }): a ring of solid ember sparks flying out as far as the burst hurts
//             (trophy-rebirth.js REBIRTH_R), with a few ash puffs; solid like the rest of the world, nothing additive on parchment
import { addParticle } from './particles.js';
import { count } from './emit.js';
import { between, pick } from '../core/rng.js';
import { TAU } from '../core/math.js';
import { REBIRTH_R } from '../core/trophy-rebirth.js';

export const REBIRTH_COLOURS = ['#ffe9a8', '#f2a03a', '#f26a3a', '#c8451f']; // light gold to ember red
export const ASH_COLOUR = '#b9b3a6';
const DRAG = 2;
export const REBIRTH_BURST = {
  sparks: 28, puffs: 6, drag: DRAG, speed: REBIRTH_R * DRAG, life: [0.5, 0.9], size: [3, 6], puffLife: [0.8, 1.3], puffSize: 22, puffGrow: 40,
  puffVx: 60, puffVy: [-90, -20], puffDrag: 1.2, // an ash puff's sideways spread (+-px/s), its rise (px/s) and its drag
}; // speed px/s: a spark at it comes to rest REBIRTH_R out

function rebirth(fx, ev, rng) {
  const b = REBIRTH_BURST;
  for (let i = 0, m = count(fx, b.sparks); i < m; i++) {
    const a = rng() * TAU;
    const v = between(rng, b.speed * 0.4, b.speed);
    addParticle(fx, {
      x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: between(rng, b.life[0], b.life[1]),
      size: between(rng, b.size[0], b.size[1]), grow: -2, color: pick(rng, REBIRTH_COLOURS), kind: 'spark', drag: b.drag,
    });
  }
  for (let i = 0, m = count(fx, b.puffs); i < m; i++) {
    addParticle(fx, {
      x: ev.x, y: ev.y, vx: between(rng, -b.puffVx, b.puffVx), vy: between(rng, b.puffVy[0], b.puffVy[1]), life: between(rng, b.puffLife[0], b.puffLife[1]),
      size: b.puffSize, grow: b.puffGrow, color: ASH_COLOUR, kind: 'smoke', drag: b.puffDrag,
    });
  }
}

export const TROPHY = { rebirth };
