import { MUZZLE } from './ship.js';
import { BEAM_DPS } from './weapons.js';
import { targets, drip } from './damage.js';
import { hurtGround } from './course-ground.js';
import { hurtable } from './course-shots.js';
import { FLAME, EPS } from './kinds.js';
import { emit } from './util.js';
import { superOn, firing } from './super-meter.js';

// World 22's flame thrower: while the 'flame' power is active and fire is held there is no bolt, a cone of fire from the muzzle
// instead. Every target whose centre lies within FLAME_RANGE of the muzzle and within FLAME_HALF of straight up collects FLAME_DPS a
// second (damage.js drip for air craft, wrecks and boss parts, the same burn a ground target collects in the beam's column). ship.flame
// says whether it is on this tick (the drawing reads it).

export const FLAME_RANGE = 320; // px from the muzzle
export const FLAME_HALF = 0.35; // rad: half the cone's opening (about 20 degrees)
export const FLAME_DPS = BEAM_DPS * 2; // damage a second to everything in the cone
export const FLAME_BEAT = 0.18; // s between the 'fire' events a lit flame sends (the sound's puffs; the first goes up as it lights)

export function inCone(t, from) {
  const dx = t.x - from.x;
  const dy = from.y - t.y; // up is positive
  return dy > 0 && Math.hypot(dx, dy) <= FLAME_RANGE && Math.abs(Math.atan2(dx, dy)) <= FLAME_HALF;
}

export function stepFlame(world, dt, input) {
  const s = world.ship;
  const on = s.alive && (s.power?.kind === FLAME || superOn(s)) && firing(s, input);
  s.flameBeat = on ? (s.flame ? s.flameBeat - dt : 0) : 0;
  if (on && s.flameBeat <= EPS) {
    s.flameBeat = FLAME_BEAT;
    emit(world, 'fire', { side: 'ship', x: s.x, y: s.y - MUZZLE, power: FLAME });
  }
  s.flame = on;
  if (!on) return;
  const from = { x: s.x, y: s.y - MUZZLE };
  for (const t of targets(world)) if (inCone(t, from)) drip(world, t, FLAME_DPS * dt);
  for (const g of world.course?.ground ?? []) {
    if (!hurtable(g) || !inCone(g, from)) continue;
    g.burn = (g.burn ?? 0) + FLAME_DPS * dt;
    while (g.burn >= 1 - EPS && g.hp > 0) {
      g.burn -= 1;
      hurtGround(world, g, 1);
    }
  }
}
