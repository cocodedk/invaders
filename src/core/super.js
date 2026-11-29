import { emit } from './util.js';
import { EPS, SONIC } from './kinds.js';
import { MUZZLE } from './ship.js';
import { SONIC_COOLDOWN, sonicArc } from './sonic.js';
import { MISSILE_LOCKS, lockables, launchAt } from './missiles.js';
import { SUPER_KILLS, SUPER_SECS, superOn } from './super-meter.js';

export { SUPER_KILLS, SUPER_SECS, superOn };

// World 22's super combo. With the meter full (ship.meter, super-meter.js) a fresh tap of the super key (ship.superHeld makes the key an edge)
// starts it: the meter empties, ship.super counts SUPER_SECS down, and 'superOn' { x, y } says so. The slot is paused while it runs: ship.power
// and the reserve wait in ship.paused (they do not tick and do not act) and come back with the time they had. While it runs the gun fires the
// spread at the rapid rate with every bolt homing (ship-gun.js), the beam and the flame burn (weapons.js, flame.js), a sound wave goes up every
// SONIC_COOLDOWN and, at the start, a missile leaves for each target in view, the nearest first, at most MISSILE_LOCKS. The gun, the beam, the
// flame and the waves fire while fire is held, as ever. A respawn ends it and keeps the meter (course-check.js).
export function endSuper(world) {
  const s = world.ship;
  s.super = 0;
  if (!s.paused) return;
  if (s.power) s.reserve = s.paused.power; // a power caught meanwhile runs, and the one that waited becomes its reserve
  else Object.assign(s, s.paused);
  s.paused = null;
}

function startSuper(world) {
  const s = world.ship;
  s.meter = 0;
  s.super = SUPER_SECS;
  s.arc = 0;
  s.paused = { power: s.power, reserve: s.reserve };
  Object.assign(s, { power: null, reserve: null, lock: null }); // a sweep in progress goes with the slot
  const near = (t) => (t.x - s.x) ** 2 + (t.y - s.y) ** 2;
  const ids = lockables(world).sort((a, b) => near(a) - near(b)).slice(0, MISSILE_LOCKS).map((t) => t.key);
  launchAt(world, ids);
  emit(world, 'superOn', { x: s.x, y: s.y });
}

// One tick, after the ship has moved.
export function stepSuper(world, dt, input) {
  const s = world.ship;
  const tapped = Boolean(input.super) && !s.superHeld;
  s.superHeld = Boolean(input.super);
  if (superOn(s)) {
    s.super = Math.max(0, s.super - dt);
    s.arc = Math.max(0, s.arc - dt);
    if (s.alive && input.fire && s.arc <= EPS) {
      s.arc = SONIC_COOLDOWN;
      world.shots.push(sonicArc({ x: s.x, y: s.y - MUZZLE }));
      emit(world, 'fire', { side: 'ship', x: s.x, y: s.y - MUZZLE, power: SONIC });
    }
    if (s.super <= EPS) endSuper(world);
  } else if (tapped && s.alive && s.meter >= SUPER_KILLS) startSuper(world);
}
