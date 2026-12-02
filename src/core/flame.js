import { MUZZLE } from './ship.js';
import { BEAM_DPS } from './weapons.js';
import { targets, drip } from './damage.js';
import { burnGround } from './course-ground.js';
import { standingGround } from './course-shots.js';
import { FLAME, EPS } from './kinds.js';
import { emit } from './util.js';
import { beamOn } from './super-meter.js';

// World 22's flame thrower: while the 'flame' power is active and fire is held there is no bolt, a cone of fire from the muzzle
// instead. Every target whose centre lies within FLAME_RANGE of the muzzle and within FLAME_HALF of straight up collects FLAME_DPS a
// second (damage.js drip for air craft, wrecks and boss parts, the same burn a ground target collects in the beam's column), and is set
// burning: t.burning counts AFTERBURN_SECS down, flame on or off, and while it burns outside the cone it collects AFTERBURN_DPS a second.
// ship.flame says whether the flame is on this tick (the drawing reads it, and t.burning for the fire left on what it touched).
// The owner, 2026-12-01: "now the fire must become devastating", then yes to twice the reach, twice the width, three times the heat and
// two more seconds of burning on whatever it touches.

export const FLAME_RANGE = 640; // px from the muzzle
export const FLAME_HALF = 0.7; // rad: half the cone's opening (about 40 degrees)
export const FLAME_DPS = BEAM_DPS * 6; // damage a second to everything in the cone
export const AFTERBURN_SECS = 2; // s whatever the cone touched burns on after it leaves the cone
export const AFTERBURN_DPS = BEAM_DPS * 2; // damage a second while it burns on (the cone's heat before it became devastating)
export const FLAME_BEAT = 0.18; // s between the 'fire' events a lit flame sends (the sound's puffs; the first goes up as it lights)

function inCone(t, from) {
  const dx = t.x - from.x;
  const dy = from.y - t.y; // up is positive
  return dy > 0 && Math.hypot(dx, dy) <= FLAME_RANGE && Math.abs(Math.atan2(dx, dy)) <= FLAME_HALF;
}

export function stepFlame(world, dt, input) {
  const s = world.ship;
  const on = beamOn(s, FLAME, input);
  s.flameBeat = on ? (s.flame ? s.flameBeat - dt : 0) : 0;
  if (on && s.flameBeat <= EPS) {
    s.flameBeat = FLAME_BEAT;
    emit(world, 'fire', { side: 'ship', x: s.x, y: s.y - MUZZLE, power: FLAME });
  }
  s.flame = on;
  if (!on && !world.course) return; // nothing burns on outside world 22's courses: the flame is theirs
  const from = { x: s.x, y: s.y - MUZZLE };
  for (const t of targets(world)) heat(world, t, on && inCone(t, from), dt, drip);
  for (const g of standingGround(world)) heat(world, g, on && inCone(g, from), dt, burnGround);
}

// One tick of fire on the target t: the cone's heat while it is `lit` (and it is set burning), else what is left of its burning.
function heat(world, t, lit, dt, burn) {
  if (lit) {
    burn(world, t, FLAME_DPS * dt);
    t.burning = AFTERBURN_SECS;
    return;
  }
  if (!(t.burning > 0)) return;
  burn(world, t, AFTERBURN_DPS * Math.min(dt, t.burning));
  t.burning = Math.max(0, t.burning - dt);
}
