import { TICK, KITES_T } from './kinds.js';
import { powerOn } from './power-end.js';

// The Kite Train's trophy (world 22): while the 'kites' power runs, KITE_N paper kites trail the glider along the path it has flown
// (ship.kitePath, its place on each tick, newest last), the first KITE_LAG s behind it and each next KITE_LAG s further back. A kite exists once
// the path reaches that far back. Each fires one base bolt on each of the glider's trigger pulls (ship-gun.js shoot reads kitesOf), with no ammo
// and no rate of its own. The path is forgotten with the power, with the ship's death and with a respawn.

export const KITE_N = 8; // kites (the owner, 2026-12-02: "the kite powerup must have 8 kites"; it was 2)
export const KITE_LAG = 0.25; // s between the glider and the first kite, and between one kite and the next

const LAG_TICKS = Math.round(KITE_LAG / TICK);

// The kites' places, nearest the glider first. [] when the power is not running.
export function kitesOf(ship) {
  if (!powerOn(ship, KITES_T)) return [];
  const path = ship.kitePath;
  const list = [];
  for (let i = 1; i <= KITE_N; i++) {
    const p = path[path.length - 1 - i * LAG_TICKS];
    if (p) list.push(p);
  }
  return list;
}

// One tick, after the ship has moved: record where it is.
export function stepKites(world) {
  const s = world.ship;
  if (!powerOn(s, KITES_T)) {
    s.kitePath = [];
    return;
  }
  s.kitePath.push({ x: s.x, y: s.y });
  if (s.kitePath.length > KITE_N * LAG_TICKS + 1) s.kitePath.shift();
}
