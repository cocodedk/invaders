import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURTAIN_T, THORNS_T, MOTES_T, KITES_T, COIL_T, REBIRTH_T, TROPHIES, dropTrophy } from '../../src/core/trophy.js';
import { hurtAlien } from '../../src/core/aliens.js';
import { hurtGround } from '../../src/core/course-ground.js';
import { stepPickups, POWER_TIME } from '../../src/core/powerups.js';
import { launched, col } from './course-kit.js';
import { step, seconds } from './world-kit.js';
import { hold, kite, gate, standing } from './course-kit.js';

// Trophies (world 22): what a defeated creature drops, where it died (trophy.js). Each site is one creature's death.
const entry = (path, o = {}) => ({ kind: 'air', at: 0, role: 'g', path, x: col(0.5), pattern: 'aimed', ...o });
const flown = (spawns, secs = 1) => {
  const w = launched(spawns, { starts: ['line', 'lasso', 'brush'], fireMult: 0 });
  w.ship.invuln = Infinity;
  w.ship.cooldown = Infinity;
  seconds(w, secs);
  return w;
};
const kinds = (w) => w.pickups.map((p) => p.kind);
const killAll = (w, path) => { for (const a of w.aliens.filter((b) => b.path === path)) hurtAlien(w, a, 99); step(w); };

test('the six trophies are six different kinds, defined once', () => {
  const all = [CURTAIN_T, THORNS_T, MOTES_T, KITES_T, COIL_T, REBIRTH_T];
  assert.equal(new Set(all).size, 6);
});

test('dropTrophy lets a pickup of that kind fall where it was told, clamped into the zone', () => {
  const w = flown([]);
  dropTrophy(w, COIL_T, 700, 300);
  assert.deepEqual(w.pickups.map((p) => [p.kind, p.x, p.y]), [[COIL_T, 700, 300]]);
});

test('a downed Smudge (a hang craft) drops the curtain, always', () => {
  const w = flown([entry('hang', { role: 'u', pattern: 'curtain' })], 4);
  const [a] = w.aliens;
  hurtAlien(w, a, 99);
  assert.deepEqual(kinds(w), [CURTAIN_T]);
});

test('a Flock drops the motes when its last mote falls, and not before; no random pickup beside it', () => {
  const w = flown([entry('flock')]);
  const all = w.aliens.filter((a) => a.path === 'flock');
  for (const a of all.slice(1)) hurtAlien(w, a, 99);
  step(w);
  assert.deepEqual(kinds(w), []);
  hurtAlien(w, all[0], 99);
  step(w);
  assert.deepEqual(kinds(w), [MOTES_T]);
});

test('a Kite Train drops the kites when its last kite falls', () => {
  const w = flown([entry('train')]);
  killAll(w, 'train');
  assert.deepEqual(kinds(w), [KITES_T]);
});

test('a hedge drops the thorns for its first broken piece only', () => {
  const w = flown([]);
  const piece = (x) => ({ id: w.nextId++, kind: 'thorn', at: 500, x, y: 400, hp: 1, w: 80, h: 60 });
  const row = [piece(300), piece(600), piece(900)];
  w.course.ground.push(...row);
  for (const g of row) hurtGround(w, g, 1);
  assert.deepEqual(kinds(w), [THORNS_T]);
  const other = { id: w.nextId++, kind: 'thorn', at: 900, x: 300, y: 400, hp: 1, w: 80, h: 60 };
  w.course.ground.push(other);
  hurtGround(w, other, 1);
  assert.deepEqual(kinds(w), [THORNS_T, THORNS_T], 'the next hedge pays its own');
});

test('a hurt but standing hedge piece drops nothing', () => {
  const w = flown([]);
  const g = { id: w.nextId++, kind: 'thorn', at: 500, x: 300, y: 400, hp: 5, w: 80, h: 60 };
  w.course.ground.push(g);
  hurtGround(w, g, 1);
  assert.deepEqual(kinds(w), []);
});

test('a downed dragon drops the coil where its head died; parts shot away drop nothing', () => {
  const w = flown([entry('dragon', { role: 'u', pattern: 'heavy' })], 0.5);
  const parts = w.aliens.filter((a) => a.path === 'dragon');
  hurtAlien(w, parts[1], 99);
  step(w);
  assert.deepEqual(kinds(w), []);
  hurtAlien(w, parts[0], 99);
  step(w);
  assert.deepEqual(kinds(w), [COIL_T]);
});

test('a phoenix folded drops the rebirth; a reborn one drops nothing', () => {
  const w = flown([entry('phoenix', { role: 'a', pattern: 'rain' })], 0.5);
  hurtAlien(w, w.aliens.find((a) => a.path === 'phoenix' && a.i === 0), 999);
  step(w);
  assert.deepEqual(kinds(w), [REBIRTH_T]);
  const r = flown([entry('phoenix', { role: 'a', pattern: 'rain' })], 0.5);
  const body = r.aliens.find((a) => a.path === 'phoenix' && a.i === 0);
  body.reborn = true;
  hurtAlien(r, body, 999);
  step(r);
  assert.deepEqual(kinds(r), []);
});

test('a ram of a hang craft or the wash of a hold drops no trophy: only a downed creature does', () => {
  const w = flown([entry('hang', { role: 'u', pattern: 'curtain' })], 4);
  w.aliens[0].hp = 0; // retired as a hold's wash does, not downed by a hit
  step(w);
  assert.deepEqual(kinds(w), []);
});

test('a caught trophy takes the slot, sends the running power to the reserve and costs the medal', () => {
  const w = flown([]);
  w.ship.power = { kind: 'rapid', left: 4 };
  const before = w.ship.powersUsed;
  dropTrophy(w, COIL_T, w.ship.x, w.ship.y);
  stepPickups(w, 0);
  assert.deepEqual(w.ship.power, { kind: COIL_T, left: POWER_TIME });
  assert.deepEqual(w.ship.reserve, { kind: 'rapid', left: 4 });
  assert.equal(w.ship.powersUsed, before + 1);
});

// A creature the player did not down drops no new trophy (a random pickup may stay): a ram sets hp 0 and a.rammed, an elder drops nothing new.
const ram = (w, a) => { w.ship.invuln = 0; w.ship.x = a.x; w.ship.y = a.y; step(w); };
const noTrophy = (w) => w.pickups.every((p) => !TROPHIES.includes(p.kind));

test('ramming a dragon head, a phoenix body or a train\'s last kite drops no trophy', () => {
  for (const [path, role, pattern] of [['dragon', 'u', 'heavy'], ['phoenix', 'a', 'rain']]) {
    const w = flown([entry(path, { role, pattern })], 0.5);
    ram(w, w.aliens.find((a) => a.path === path && a.i === 0));
    step(w);
    assert.ok(noTrophy(w), path);
  }
  const w = flown([entry('train')]);
  const all = w.aliens.filter((a) => a.path === 'train');
  for (const a of all.slice(1)) hurtAlien(w, a, 99);
  ram(w, all[0]);
  step(w);
  assert.ok(noTrophy(w), 'train');
  assert.ok(w.ship.lives < 3 || w.ship.invuln > 0, 'the ram hit the glider');
});

test('the Bell Mole\'s elder dragon drops no coil when downed', () => {
  const w = standing([hold({ elder: true, targets: [600, 960, 1320].map((x) => gate(x)), flights: [kite(0, { role: 'd', x: 500 })] })]);
  w.ship.invuln = Infinity;
  w.ship.cooldown = Infinity;
  step(w);
  const head = w.aliens.find((a) => a.elder && a.i === 0);
  assert.ok(head);
  hurtAlien(w, head, 1e6);
  step(w);
  assert.ok(noTrophy(w));
});
