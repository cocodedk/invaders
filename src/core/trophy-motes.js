import { wrapAngle, clamp } from './math.js';
import { EPS } from './kinds.js';
import { lockables } from './missiles.js';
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

const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

// The ring made whole: a new mote grows where the last one is, a third of a turn on.
function grow(s) {
  while (s.motes.length < MOTE_N) s.motes.push((s.motes.at(-1) ?? 0) + (2 * Math.PI) / MOTE_N);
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

function steer(m, dt, list) {
  let to = list.find((t) => t.key === m.targetId);
  if (!to) {
    to = null;
    for (const t of list) if (t.y < m.y && (!to || dist2(t, m) < dist2(to, m))) to = t;
    m.targetId = to ? to.key : null;
  }
  if (!to) return;
  const heading = Math.atan2(m.vy, m.vx);
  const turn = clamp(wrapAngle(Math.atan2(to.y - m.y, to.x - m.x) - heading), -MOTE_TURN * dt, MOTE_TURN * dt);
  m.vx = Math.cos(heading + turn) * MOTE_SPEED;
  m.vy = Math.sin(heading + turn) * MOTE_SPEED;
}

// One tick, after the ship has moved: the ring turns, the dart goes when its wait is up, the darts in flight steer.
export function stepMotes(world, dt) {
  const s = world.ship;
  if (!s.alive || s.power?.kind !== MOTES_T) {
    s.motes = [];
    s.moteCool = 0;
  } else {
    if (s.motes.length === 0) {
      s.moteCool = MOTE_COOL;
      grow(s);
    }
    s.motes = s.motes.map((a) => a + MOTE_SPIN * dt);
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
  for (const m of flying) steer(m, dt, list);
}
