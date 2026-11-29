import { EPS } from './kinds.js';
import { emit, tap } from './util.js';

// World 22's stealth charge. A fresh tap of the stealth key (ship.stealthHeld makes the key an edge) with a charge held and no stealth
// running spends one: ship.stealth counts STEALTH_SECS down, and ship.decoy is where the ship stood when it began, fixed for the whole
// stealth. 'stealthOn' { x, y } and 'stealthOff' { x, y } say so. Its clock runs always (it is spent on purpose); a respawn ends it
// (course-check.js) and keeps the charges. It is not a shield: hits and rams land as ever.
export const STEALTH_SECS = 5;
export const stealthInit = () => ({ stealthCharges: 0, stealth: 0, decoy: null, stealthHeld: false }); // what the ship carries for it

export function stepStealth(world, dt, input) {
  const s = world.ship;
  const tapped = tap(s, 'stealthHeld', input.stealth);
  if (s.stealth > 0) {
    s.stealth = Math.max(0, s.stealth - dt);
    if (s.stealth <= EPS) endStealth(world);
  } else if (tapped && s.alive && s.stealthCharges > 0) {
    s.stealthCharges -= 1;
    s.stealth = STEALTH_SECS;
    s.decoy = { x: s.x, y: s.y };
    emit(world, 'stealthOn', { x: s.x, y: s.y });
  }
}

// Stealth over, by running out or by a respawn: the decoy goes, and it says so once.
export function endStealth(world) {
  const s = world.ship;
  const was = s.stealth > 0;
  s.stealth = 0;
  s.decoy = null;
  if (was) emit(world, 'stealthOff', { x: s.x, y: s.y });
}

// What the enemies aim at: the decoy while the ship is stealthed, else the ship itself.
export const aimPoint = (world) => (world.ship.stealth > 0 && world.ship.decoy ? world.ship.decoy : world.ship);
