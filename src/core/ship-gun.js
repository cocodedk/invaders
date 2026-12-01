import { emit } from './util.js';
import { SONIC, NOVA, CHAIN, RICOCHET, BOOMERANG } from './kinds.js';
import { BOOMERANG_COOLDOWN, boomerangShot } from './boomerang.js';
import { droneShots } from './drones.js';
import { RICOCHET_DEGS, RICOCHET_BOUNCES, RICOCHET_LIFE } from './ricochet.js';
import { novaRing } from './nova.js';
import { SONIC_COOLDOWN, sonicArc } from './sonic.js';
import { kitesOf } from './trophy-kites.js';
import { superOn } from './super-meter.js';
import { COOLDOWN, RAPID_COOLDOWN, MUZZLE, SHOT_SPEED, TRIDENT_R, HOMING_TURN, HOMING_SPEED, bolt, shotSpeed, escortsOf, twinOf } from './ship.js';

// The ship's gun, moved out of ship.js unchanged: one trigger pull (shoot) and the broadside's pair (sideGuns).

const SPREAD = [-20, -10, 0, 10, 20]; // degrees off straight up, under the spread power
const GUN_DX = 22; // px: the side guns sit this far to either side of the ship's centre (broadside)

const trident = (x, y, vx, vy) => ({ ...bolt(x, y, vx, vy), r: TRIDENT_R, trident: true, pierced: [] });

// One trigger pull: a single shot, or the spread's five. Rapid shortens the wait and its shot flies faster. A homing shot
// is the single shot, slower, with `seek`: stepBullet steers it toward the nearest alien ahead. The
// trident's is the single shot as a trident bolt, at the base rate. Under
// the wingmen each escort fires a copy of the straight shot from its own place (the power is the
// running one, so the ship's own shot is that straight one); under the mirror the twin fires one
// straight shot, marked `mirror` for the drawing. While the broadside is open (world 13)
// the volley also sends one shot straight out of each side, level with the ship; 'sideShot' says
// where, for the sound and the flash. The sound wave sends its one arc instead of the bolt (sonic.js).
export function shoot(world) {
  const s = world.ship;
  const sup = superOn(s); // the super's gun: the spread at the rapid rate, every bolt homing (super.js)
  const power = s.power?.kind ?? null;
  s.cooldown = power === 'rapid' || sup ? RAPID_COOLDOWN : power === SONIC ? SONIC_COOLDOWN : power === BOOMERANG ? BOOMERANG_COOLDOWN : COOLDOWN;
  s.shotAt = world.tick; // the tick of the last trigger pull, for the echo (echo.js)
  const at = { x: s.x, y: s.y - MUZZLE };
  const speed = sup ? HOMING_SPEED : shotSpeed(power);
  if (power === SONIC) world.shots.push(sonicArc(at)); // one arc in place of the bolt (sonic.js)
  else if (power === BOOMERANG && !sup) world.shots.push(boomerangShot(at)); // one blade in place of the bolt (boomerang.js)
  else if (power === NOVA) world.shots.push(...novaRing({ x: s.x, y: s.y }, shotSpeed(null))); // a ring from the ship's centre in place of the bolt (nova.js)
  else for (const deg of power === 'spread' || sup ? SPREAD : power === RICOCHET ? RICOCHET_DEGS : [0]) {
    const a = (deg * Math.PI) / 180;
    const shot = (power === 'trident' ? trident : bolt)(at.x, at.y, Math.sin(a) * speed, -Math.cos(a) * speed);
    if (power === 'homing' || sup) shot.seek = HOMING_TURN;
    else if (power === CHAIN) shot.chain = true; // the lightning jumps on from what it hits (chain.js); the super's gun has none
    else if (power === RICOCHET) Object.assign(shot, { bounces: RICOCHET_BOUNCES, life: RICOCHET_LIFE }); // ricochet.js
    world.shots.push(shot);
  }
  for (const e of escortsOf(s)) world.shots.push(bolt(e.x, e.y - MUZZLE, 0, -speed));
  for (const k of kitesOf(s)) world.shots.push(bolt(k.x, k.y - MUZZLE, 0, -speed)); // the Kite Train's kites, one base bolt each
  world.shots.push(...droneShots(world, speed)); // the drones' aimed bolts, none without the power (drones.js)
  for (const t of twinOf(s)) world.shots.push({ ...bolt(t.x, t.y - MUZZLE, 0, -speed), mirror: true });
  if (s.broadside > 0) sideGuns(world);
  emit(world, 'fire', { side: 'ship', x: at.x, y: at.y, power });
}

// The broadside's pair: one shot straight out of each side, level with the ship.
export function sideGuns(world) {
  const s = world.ship;
  for (const dir of [-1, 1]) {
    const x = s.x + dir * GUN_DX;
    world.shots.push({ ...bolt(x, s.y, dir * SHOT_SPEED, 0), broadside: dir });
    emit(world, 'sideShot', { x, y: s.y, dir });
  }
}
