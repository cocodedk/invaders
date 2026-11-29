import { wrapAngle, clamp } from './math.js';
import { ALIEN_R, EPS, MISSILES } from './kinds.js';
import { MUZZLE } from './ship.js';
import { liveParts } from './boss-hit.js';
import { hurtable, reachOf } from './course-shots.js';
import { inView } from './course-kinds.js';
import { emit } from './util.js';

// World 22's guided missiles: while the 'missiles' power runs, a fresh tap of the lock key (ship.lockHeld makes the key an edge) starts a
// sweep, ship.lock = { t, ids, cd }: t is the seconds it has run, ids the targets locked so far (a kind letter and an id: a air craft, p
// boss part, g ground object), cd the wait to the next lock. The column LOCK_HALF_W either side of the ship (a target's own reach counting)
// and above it locks its nearest unlocked target every LOCK_SECS, at most MISSILE_LOCKS. A second tap, the cap or LOCK_MAX_SECS launches one
// missile per lock and ends the sweep; with nothing locked it only ends. A missile is a world.shots entry { pattern: 'missile', targetId }
// that the shot rules hurt with as they do a bolt (dmg MISSILE_DMG); it steers toward its target at up to MISSILE_TURN rad/s, to the nearest
// target ahead when that is gone, and flies on straight when there is none. The sweep ends with the power, with the ship's death and with
// a respawn; missiles already flying fly on. The targets are what a bolt can hurt and is on screen: air craft, boss parts that take damage,
// ground objects.
export const LOCK_HALF_W = 140; // px: the lock column's half width
export const LOCK_SECS = 0.2; // s between two locks
export const LOCK_MAX_SECS = 2; // s: a sweep ends by itself after this
export const MISSILE_LOCKS = 6; // locks at most
export const MISSILE_SPEED = 1000; // px/s
export const MISSILE_TURN = 7; // rad/s: how hard it steers toward its target
export const MISSILE_DMG = 6;
export const MISSILE_R = 12; // px
export const MISSILE_LIFE = 3; // s
export const LAUNCH_FAN = 0.3; // rad between two missiles as they leave the muzzle, fanned about straight up

const isMissile = (s) => s.pattern === 'missile';

// What can be locked, in a fixed order: { key, x, y, rx }, rx how far it reaches sideways from its centre.
export function lockables(world) {
  const list = [];
  for (const a of world.aliens) if (a.hp > 0 && inView(a)) list.push({ key: `a${a.id}`, x: a.x, y: a.y, rx: ALIEN_R });
  for (const p of liveParts(world)) if ((p.weak || p.armor) && inView(p)) list.push({ key: `p${p.id}`, x: p.x, y: p.y, rx: p.w / 2 });
  for (const g of world.course?.ground ?? []) if (hurtable(g)) list.push({ key: `g${g.id}`, x: g.x, y: g.y, rx: reachOf(g).x });
  return list;
}

// The nearest unlocked target in the ship's column and above it, or null.
function pick(world, ids) {
  const s = world.ship;
  let best = null;
  for (const t of lockables(world)) {
    if (ids.includes(t.key) || t.y >= s.y || Math.abs(t.x - s.x) > LOCK_HALF_W + t.rx) continue;
    if (!best || t.y > best.y) best = t;
  }
  return best;
}

// One missile at each of the target keys `ids`, fanned about straight up from the muzzle.
export function launchAt(world, ids) {
  const s = world.ship;
  const n = ids.length;
  ids.forEach((targetId, i) => {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * LAUNCH_FAN;
    const at = { x: s.x, y: s.y - MUZZLE };
    world.shots.push({ pattern: 'missile', ...at, vx: Math.cos(a) * MISSILE_SPEED, vy: Math.sin(a) * MISSILE_SPEED, r: MISSILE_R, life: MISSILE_LIFE, dmg: MISSILE_DMG, targetId });
    emit(world, 'missileLaunch', { ...at, n: i });
  });
}

function launch(world) {
  launchAt(world, world.ship.lock.ids);
  world.ship.lock = null;
}

function sweep(world, dt, tapped) {
  const lock = world.ship.lock;
  if (tapped) {
    launch(world);
    return;
  }
  lock.t += dt;
  lock.cd = Math.max(0, lock.cd - dt);
  if (lock.cd <= EPS && lock.ids.length < MISSILE_LOCKS) {
    const t = pick(world, lock.ids);
    if (t) {
      lock.ids.push(t.key);
      lock.cd = LOCK_SECS;
      emit(world, 'lockOn', { x: t.x, y: t.y, n: lock.ids.length - 1 });
    }
  }
  if (lock.ids.length >= MISSILE_LOCKS || lock.t >= LOCK_MAX_SECS - EPS) launch(world);
}

// Turn the missile `m` toward its target (the nearest ahead of it when its own is gone) by at most MISSILE_TURN * dt.
function fly(world, m, dt, list) {
  let to = list.find((t) => t.key === m.targetId);
  if (!to) {
    to = null;
    for (const t of list) if (t.y < m.y && (!to || (t.x - m.x) ** 2 + (t.y - m.y) ** 2 < (to.x - m.x) ** 2 + (to.y - m.y) ** 2)) to = t;
    m.targetId = to ? to.key : null;
  }
  if (!to) return;
  const heading = Math.atan2(m.vy, m.vx);
  const turn = clamp(wrapAngle(Math.atan2(to.y - m.y, to.x - m.x) - heading), -MISSILE_TURN * dt, MISSILE_TURN * dt);
  m.vx = Math.cos(heading + turn) * MISSILE_SPEED;
  m.vy = Math.sin(heading + turn) * MISSILE_SPEED;
}

// One tick, after the ship has moved (the shots have already moved): the key's edge, the sweep, then the steering of every missile flying.
export function stepMissiles(world, dt, input) {
  const s = world.ship;
  let tapped = Boolean(input.lock) && !s.lockHeld;
  s.lockHeld = Boolean(input.lock);
  if (!s.alive || s.power?.kind !== MISSILES) s.lock = null;
  else if (!s.lock && tapped) {
    s.lock = { t: 0, ids: [], cd: 0 };
    tapped = false; // the tap that starts it is not the one that ends it
  }
  if (s.lock) sweep(world, dt, tapped);
  const flying = world.shots.filter((m) => isMissile(m) && m.life > 0);
  if (flying.length === 0) return;
  const list = lockables(world);
  for (const m of flying) fly(world, m, dt, list);
}
