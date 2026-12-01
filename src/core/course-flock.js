import { ALIEN_R, EPS } from './kinds.js';
import { ROLE } from './levels-2.js';
import { dropFor, KITES_T } from './trophy.js';
import { dropPickup } from './powerups.js';
import { emit } from './util.js';
import { SPAWN_Y } from './course-kinds.js';
import { TAU, dist2, lerp } from './math.js';

// The Flock (world 22, Leg 3): FLOCK_N motes that wheel round a centre which drifts down at FLOCK_VY, one air entry with the path 'flock'.
// They sit in world.aliens like any air craft ({ id, role: grunt, hp 1, mode: 'path', path: 'flock', t, x0, group, i, sc }): group is the
// id of the first mote (the whole flock's; the Kite Train's kites carry one too, course-train.js), i the mote's place on the wheel, sc the scatter record or null. A mote fires nothing, rolls
// no drop (powerups.js skips a mote), and its place is a pure function of t, x0, i and sc, so a replay follows it exactly and no rng is drawn.
//   scatter  a live ship shot within SCATTER_R of a mote (course-air stepFlocks runs first in stepAir) flings the whole flock away from
//            the shot: sc = { t, sx, sy }, each mote leaving the point it stood on at sc.t along the line from the shot at SCATTER_SPEED
//            for SCATTER_SECS, then flying back to its place on the wheel over REGROUP_SECS, when sc is cleared. 'flockScatter' { x, y }
//            (the shot's) says so; a flock already scattering takes no second scatter
//   drop     the mote killed last drops an ordinary random pickup, where it died (its motes trophy was cut, 2026-12-01; a train drops its kites): a flock whose last mote dies on this tick, a loop's
//            catch of the whole wheel included. A mote that leaves past AIR_MARGIN (course-air.js) is retired, not killed, so a flock
//            that leaves with motes alive drops nothing

export const FLOCK_N = 12; // motes in a flock
export const FLOCK_R = Math.ceil(ALIEN_R / Math.sin(Math.PI / FLOCK_N)) + 10; // px: the wheel's radius, wide enough that no two motes' discs touch
export const FLOCK_VY = 90; // px/s the wheel's centre drifts down at
export const FLOCK_SPIN = 1.2; // rad/s the wheel turns at
export const SCATTER_R = 120; // px: a shot this close to a mote scatters the flock
export const SCATTER_SPEED = 420; // px/s a scattered mote flies away from the shot at
export const SCATTER_SECS = 0.8; // s it flies away
export const REGROUP_SECS = 1.2; // s it takes to fly back to the wheel

// Where the wheel's centre is `t` s after the flock spawned at x0 (the 'flock' path).
export const flockCentre = (t, x0) => ({ x: x0, y: SPAWN_Y + FLOCK_VY * t });

const wheel = (a, t) => {
  const c = flockCentre(t, a.x0);
  const turn = FLOCK_SPIN * t + (a.i * TAU) / FLOCK_N;
  return { x: c.x + FLOCK_R * Math.cos(turn), y: c.y + FLOCK_R * Math.sin(turn) };
};

// Where mote `a` is at its own time a.t.
function motePos(a) {
  if (!a.sc) return wheel(a, a.t);
  const { sc } = a;
  const u = a.t - sc.t;
  const p = wheel(a, sc.t);
  const d = Math.max(EPS, Math.hypot(p.x - sc.sx, p.y - sc.sy));
  const run = SCATTER_SPEED * Math.min(u, SCATTER_SECS);
  const far = { x: p.x + ((p.x - sc.sx) / d) * run, y: p.y + ((p.y - sc.sy) / d) * run };
  if (u <= SCATTER_SECS) return far;
  const k = Math.min(1, (u - SCATTER_SECS) / REGROUP_SECS);
  const w = wheel(a, a.t);
  return { x: lerp(far.x, w.x, k), y: lerp(far.y, w.y, k) };
}

// A flock of the course entry `e`: FLOCK_N motes on the wheel at t = 0.
export function spawnFlock(world, e) {
  const flock = world.nextId;
  const role = ROLE[e.role];
  for (let i = 0; i < FLOCK_N; i++) {
    const mote = { id: world.nextId++, role, hp: 1, maxHp: 1, mode: 'path', path: 'flock', t: 0, x0: e.x, aim: null, pattern: e.pattern, group: flock, i, sc: null };
    world.aliens.push({ ...mote, ...motePos(mote) });
  }
}

// The last craft of a group (a flock's motes, a train's kites) that died on this tick (hp 0, not retired) drops a pickup, when none of its group
// is left alive. Shared with course-train.js.
export function dropLast(world, all) {
  if (!all.some((a) => a.hp <= 0)) return; // none has died: no group is dead out
  for (const group of new Set(all.map((a) => a.group))) {
    const mine = all.filter((a) => a.group === group);
    if (mine.some((a) => a.hp > 0)) continue;
    const dead = mine.filter((a) => !a.left);
    const last = dead.at(-1);
    if (last?.path === 'train') dropFor(world, KITES_T, last, !dead.some((d) => d.rammed)); // a rammed member means the train was not all downed
    else if (last) dropPickup(world, last); // a flock: an ordinary random pickup, its motes trophy cut (2026-12-01)
  }
}

// The parts of `all` that fly in the group of `head`. Shared by the dragon and phoenix families.
export const groupOf = (all, head) => all.filter((a) => a.group === head.group);

// A craft of a group leaves the field without dying (no kill, no score, no drop): the screen's edge took it, or its dragon was called.
export const retire = (a) => Object.assign(a, { hp: 0, left: true });

// The head died: every craft of its group folds with it (hp 0, and no kill of their own).
export function foldGroup(all, head) {
  for (const a of groupOf(all, head)) a.hp = 0;
}

// One part of a group that flies a path (a dragon's, a phoenix's, a train's kite): in world.aliens at `pos`, on its own clock t, `extra` after the common fields.
export function pathCraft(world, group, i, { role, path, pos, hp, t, x0, pattern }, extra = {}) {
  world.aliens.push({ id: world.nextId++, role, ...pos, hp, maxHp: hp, mode: 'path', path, t, x0, aim: null, pattern, group, i, ...extra });
}

function scatter(world, all) {
  for (const s of world.shots) {
    if (s.life <= 0) continue;
    const hit = all.find((a) => a.hp > 0 && !a.left && dist2(a, s) <= SCATTER_R ** 2);
    if (!hit || all.some((a) => a.group === hit.group && a.sc)) continue;
    for (const a of all) if (a.group === hit.group) a.sc = { t: a.t, sx: s.x, sy: s.y };
    emit(world, 'flockScatter', { x: s.x, y: s.y });
  }
}

// One tick of every flock (`all`, the motes of world.aliens), `dt` being the enemy time: the drop for a flock that has just died out, the scatter a shot calls, then the wheel
// (or the scatter) moves on. `gone` says whether a mote has left the screen for good (course-air.js): it is retired with hp 0 and left set.
export function stepFlocks(world, all, dt, gone) {
  if (all.length === 0) return;
  dropLast(world, all);
  scatter(world, all);
  for (const a of all) {
    if (a.hp <= 0) continue;
    a.t += dt;
    if (a.sc && a.t - a.sc.t >= SCATTER_SECS + REGROUP_SECS) a.sc = null;
    Object.assign(a, motePos(a));
    if (gone(a)) retire(a);
  }
}
