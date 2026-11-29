import { dist2, TAU } from './math.js';
import { EPS } from './kinds.js';
import { lockables, steerShot } from './missiles.js';
import { MOTES_T } from './trophy.js';

// The Flock's trophy (world 22): while the 'motes' power runs, MOTE_N colour motes circle the glider (ship.motes, their angles; ship.moteCool the
// wait). Every MOTE_COOL s the ring is made whole again and, when anything is in view, one mote darts at the nearest target there (the
// arsenal's lockables: what a bolt can hurt and is on screen) as a world.shots entry { pattern: 'mote', targetId } of MOTE_DMG that the shot
// rules hurt with as they do a bolt. It steers at up to MOTE_TURN rad/s, to the nearest target ahead when its own is gone, and flies on
// straight when there is none. With nothing in view the motes only circle. The ring ends with the power, with the ship's death and with a respawn.

export const MOTE_N = 3; // motes in the ring
export const MOTE_COOL = 0.8; // s between two darts
export const MOTE_DMG = 3;
export const MOTE_ORBIT = 70; // px: the ring's radius, from the glider's centre
export const MOTE_SPIN = 2.5; // rad/s: how fast the ring turns
export const MOTE_SPEED = 1100; // px/s
export const MOTE_TURN = 8; // rad/s: how hard a dart steers toward its target
export const MOTE_R = 9; // px
export const MOTE_LIFE = 2; // s

const isMote = (s) => s.pattern === 'mote';
export const moteShots = (world) => world.shots.filter((s) => isMote(s) && s.life > 0);
export const moteAt = (ship, a) => ({ x: ship.x + Math.cos(a) * MOTE_ORBIT, y: ship.y + Math.sin(a) * MOTE_ORBIT });

// The ring made whole: a new mote grows where the last one is, a third of a turn on.
function grow(s) {
  while (s.motes.length < MOTE_N) s.motes.push((s.motes.at(-1) ?? 0) + TAU / MOTE_N);
}

function dart(world, ship) {
  let best = null;
  for (const t of lockables(world)) if (!best || dist2(t, ship) < dist2(best, ship)) best = t;
  if (!best) return;
  const a = ship.motes.shift();
  const at = moteAt(ship, a);
  const to = Math.atan2(best.y - at.y, best.x - at.x);
  world.shots.push({ pattern: 'mote', ...at, vx: Math.cos(to) * MOTE_SPEED, vy: Math.sin(to) * MOTE_SPEED, r: MOTE_R, life: MOTE_LIFE, dmg: MOTE_DMG, targetId: best.key });
}

// One tick, after the ship has moved: the ring turns, the dart goes when its wait is up, the darts in flight steer.
export function stepMotes(world, dt) {
  const s = world.ship;
  if (!s.alive || s.power?.kind !== MOTES_T) {
    if (s.motes.length) s.motes = [];
    s.moteCool = 0;
  } else {
    if (s.motes.length === 0) {
      s.moteCool = MOTE_COOL;
      grow(s);
    }
    for (let i = 0; i < s.motes.length; i++) s.motes[i] += MOTE_SPIN * dt;
    s.moteCool -= dt;
    if (s.moteCool <= EPS) {
      s.moteCool = MOTE_COOL;
      grow(s);
      dart(world, s);
    }
  }
  const flying = moteShots(world);
  if (flying.length === 0) return;
  const list = lockables(world);
  for (const m of flying) steerShot(m, dt, list, MOTE_TURN, MOTE_SPEED);
}
