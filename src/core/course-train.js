import { ROLE } from './levels-2.js';
import { roleHp } from './aliens.js';
import { SPAWN_Y } from './course-kinds.js';
import { dropLast } from './course-flock.js';

// The Kite Train (world 22, Leg 4): TRAIN_N kites on one string, one air entry with the path 'train'. They sit in world.aliens like any air
// craft ({ id, role, hp, mode: 'path', path: 'train', t, x0, group, i, ... }): group is the id of the head (the whole train's), i the kite's place
// (0 the head). The head is the entry's role, fires its pattern and has that role's hp; the body has TRAIN_HP and fires nothing (course-air.js).
// All fly the one path, each TRAIN_GAP s behind the one before: kite i's own clock starts at -i * TRAIN_GAP, so its place is a pure function of
// t and x0 and no rng is drawn. The last kite to die drops one pickup, as the Flock's last mote does (dropLast); a kite that leaves is retired.

export const TRAIN_N = 8; // kites on the string
export const TRAIN_GAP = 0.28; // s each kite flies behind the one before it
export const TRAIN_HP = 2; // hp of a body kite
export const TRAIN_AMP = 260; // px: how far the string swings either side of its x
export const TRAIN_W = 1.4; // rad/s the swing turns at
export const TRAIN_VY = 200; // px/s the string comes down at

// Where the head is, and so where a kite is, at its clock t (the 'train' path).
export const trainPos = (t, x0) => ({ x: x0 + TRAIN_AMP * Math.sin(TRAIN_W * t), y: SPAWN_Y + TRAIN_VY * t });

// A train of the course entry `e`: the head first, each kite on its own clock.
export function spawnTrain(world, e) {
  const group = world.nextId;
  const role = ROLE[e.role];
  for (let i = 0; i < TRAIN_N; i++) {
    const hp = i === 0 ? roleHp(world, role) : TRAIN_HP;
    const t = -i * TRAIN_GAP;
    world.aliens.push({
      id: world.nextId++, role, ...trainPos(t, e.x), hp, maxHp: hp, mode: 'path', path: 'train', t, x0: e.x, aim: null, pattern: e.pattern, group, i,
    });
  }
}

// One tick of every train, `dt` being the enemy time: the drop for a train that has just died out, then the string flies on. `gone` says whether a kite
// has left the screen for good (course-air.js): it is retired with hp 0 and left set.
export function stepTrains(world, dt, gone) {
  const all = world.aliens.filter((a) => a.path === 'train');
  if (all.length === 0) return;
  dropLast(world, all);
  for (const a of all) {
    if (a.hp <= 0) continue;
    a.t += dt;
    Object.assign(a, trainPos(a.t, a.x0));
    if (gone(a)) Object.assign(a, { hp: 0, left: true });
  }
}
