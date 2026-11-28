import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FREE_ZONE } from '../../src/core/ship.js';
import { hurtAlien, MAX_BULLETS } from '../../src/core/aliens.js';
import { PATH_NAMES, pathPos } from '../../src/core/course-air.js';
import {
  PHOENIX_N, WING_DX, TAIL_GAP, STOOP_WARN, STOOP_V, ASH_N, ASH_COOL, ASH_WIND, PHOENIX_HP, PHOENIX_PLUME_HP, PHOENIX_SCORE, LOCK_T, SWOOP_RX,
  phoenixPos, heading, partPos,
} from '../../src/core/course-phoenix.js';
import { phoenix } from '../../src/core/levels-8-kit.js';
import { launched, col } from './course-kit.js';
import { TICK, step, seconds, ofType } from './world-kit.js';

const X = col(0.5);
const ENTRY = { kind: 'air', at: 0, role: 'a', path: 'phoenix', x: X, pattern: 'rain' };
const parts = (w) => w.aliens.filter((a) => a.path === 'phoenix' && a.hp > 0);
const dist = (p, c) => Math.hypot(p.x - c.x, p.y - c.y);
const flown = (secs = 0) => {
  const w = launched([ENTRY], { starts: ['line'] });
  w.ship.invuln = Infinity;
  w.ship.cooldown = Infinity;
  seconds(w, secs);
  return w;
};
const drained = (w, ticks) => {
  const out = [];
  for (let i = 0; i < ticks; i++) {
    step(w);
    out.push(...w.events);
    w.events.length = 0;
  }
  return out;
};

test('the kit entry is a phoenix path an armored bird flies, and the data check knows the name', () => {
  assert.deepEqual(phoenix(7, X), { kind: 'air', at: 7, role: 'a', path: 'phoenix', x: X, pattern: 'rain' });
  assert.ok(PATH_NAMES.includes('phoenix'));
  assert.equal(pathPos('phoenix', 0.5, X, null).y, phoenixPos(0.5, X).y);
  assert.equal(PHOENIX_N, 5);
});

test('one entry spawns PHOENIX_N parts with their own ids, one group id, and the hp of a body, wings and plumes', () => {
  const w = flown();
  assert.equal(w.aliens.length, PHOENIX_N);
  assert.equal(new Set(w.aliens.map((a) => a.id)).size, PHOENIX_N);
  assert.deepEqual([...new Set(w.aliens.map((a) => a.group))], [w.aliens[0].id]);
  assert.deepEqual(w.aliens.map((a) => a.i), [0, 1, 2, 3, 4]);
  assert.deepEqual(w.aliens.map((a) => a.hp), [PHOENIX_HP, ...Array(PHOENIX_N - 1).fill(PHOENIX_PLUME_HP)]);
});

test('the wings sit WING_DX either side across the heading and the tail trails by TAIL_GAP, before and after the lock', () => {
  for (const secs of [0.5, 2, 3, 4.3, 5, 5.5]) {
    const w = flown(secs);
    const [b, l, r, t1, t2] = w.aliens;
    const h = heading(b.t, X, b.aim);
    assert.ok(Math.abs(Math.hypot(h.x, h.y) - 1) < 1e-9);
    for (const wing of [l, r]) {
      const d = { x: wing.x - b.x, y: wing.y - b.y };
      assert.ok(Math.abs(Math.hypot(d.x, d.y) - WING_DX) < 1e-6, `wing at ${secs} s`);
      assert.ok(Math.abs(d.x * h.x + d.y * h.y) < 1e-6, 'across the heading');
    }
    assert.ok(Math.abs(l.x + r.x - 2 * b.x) < 1e-6 && Math.abs(l.y + r.y - 2 * b.y) < 1e-6, 'one either side');
    assert.ok(dist(t1, { x: b.x - h.x * TAIL_GAP, y: b.y - h.y * TAIL_GAP }) < 1e-6, `tail 1 at ${secs} s`);
    assert.ok(dist(t2, { x: b.x - h.x * 2 * TAIL_GAP, y: b.y - h.y * 2 * TAIL_GAP }) < 1e-6, `tail 2 at ${secs} s`);
    for (const a of w.aliens) assert.ok(dist(a, partPos(a.i, a.t, X, a.aim)) < 1e-6);
  }
});

test('it falls in, then swoops wide of its x', () => {
  const w = flown(0.5);
  assert.equal(w.aliens[0].x, X);
  let wide = 0;
  for (let i = 0; i < 60 * LOCK_T; i++) {
    step(w);
    wide = Math.max(wide, Math.abs(w.aliens[0].x - X));
  }
  assert.ok(wide > SWOOP_RX / 2, `swoops ${wide} px`);
});

test('the lock takes the glider clamped into the free zone, says phoenixLock once and shares the aim', () => {
  for (const [sx, sy, ax, ay] of [[700, 600, 700, 600], [5, 1070, FREE_ZONE.x0, FREE_ZONE.y1], [1915, 20, FREE_ZONE.x1, FREE_ZONE.y0]]) {
    const w = flown();
    Object.assign(w.ship, { x: sx, y: sy });
    const locks = ofType(drained(w, 60 * (LOCK_T + 1)), 'phoenixLock');
    assert.equal(locks.length, 1);
    assert.deepEqual({ ax: locks[0].ax, ay: locks[0].ay }, { ax, ay });
    assert.ok(parts(w).every((a) => a.aim.x === ax && a.aim.y === ay));
  }
});

test('it rears STOOP_WARN s, then dives straight through the aim at STOOP_V, never curving, and leaves', () => {
  const w = flown();
  Object.assign(w.ship, { x: 1500, y: 900 });
  let lockedAt = null;
  const trace = [];
  const body = w.aliens[0];
  for (let i = 0; i < 60 * 12 && parts(w).length > 0; i++) {
    step(w);
    if (lockedAt === null && body.aim) lockedAt = body.t;
    if (lockedAt !== null) trace.push({ t: body.t - lockedAt, x: body.x, y: body.y, hp: body.hp });
  }
  const rear = trace.filter((p) => p.t < STOOP_WARN - TICK);
  assert.ok(rear.length > 10 && rear.every((p) => dist(p, rear[0]) < 1e-6), 'it holds still while rearing');
  const dive = trace.filter((p) => p.t > STOOP_WARN + TICK && p.hp > 0);
  assert.ok(dive.length > 3);
  const [p0, p1] = dive;
  assert.ok(Math.abs(dist(p0, p1) / (p1.t - p0.t) - STOOP_V) < 1, 'dives at STOOP_V');
  const dir = { x: p1.x - p0.x, y: p1.y - p0.y };
  for (const p of dive) assert.ok(Math.abs((p.x - p0.x) * dir.y - (p.y - p0.y) * dir.x) < 1e-6 * (1 + dist(p0, p1) * dist(p0, p)), 'one straight line');
  assert.ok(dive.some((p) => dist(p, { x: 1500, y: 900 }) < STOOP_V * TICK), 'through the aim');
  assert.equal(parts(w).length, 0, 'and out');
  assert.equal(w.pickups.length, 0, 'a bird that leaves drops nothing');
  assert.equal(ofType(w.events, 'phoenixFold').length, 0);
});

test('only the body sheds: ASH_N rain shots every ASH_COOL s, in view only', () => {
  const w = flown();
  const shed = [];
  const b = w.aliens[0];
  for (let i = 0; i < 60 * 8; i++) {
    const before = w.bullets.length;
    step(w);
    const fires = ofType(w.events, 'fire');
    w.events.length = 0;
    if (fires.length) {
      shed.push(i);
      assert.equal(fires[0].id, b.id, 'only the body');
      assert.ok(b.x >= 0 && b.x <= 1920 && b.y >= 0 && b.y <= 1080, 'in view');
      assert.ok(w.bullets.length - before >= ASH_N);
    }
    if (b.hp <= 0) break;
  }
  assert.ok(shed.length >= 3, 'it sheds again and again');
  assert.ok(w.bullets.every((x) => x.pattern === 'rain'));
  for (let k = 1; k < shed.length; k++) assert.ok(Math.abs((shed[k] - shed[k - 1]) * TICK - ASH_COOL) < 2 * TICK);
  assert.ok(ASH_WIND > 0);
});

test('a fan is lost while the field holds MAX_BULLETS', () => {
  const w = flown();
  for (let i = 0; i < 60 * 6; i++) {
    while (w.bullets.length < MAX_BULLETS) w.bullets.push({ pattern: 'aimed', x: 5, y: 5, vx: 0, vy: 0, r: 8, life: 9 });
    step(w);
    assert.ok(w.bullets.length <= MAX_BULLETS);
  }
});

test('the body at 0 folds every part: one phoenixFold, PHOENIX_SCORE, one drop, no per-part kill', () => {
  const w = flown(2);
  const [b] = w.aliens;
  const score = w.score;
  w.events.length = 0;
  hurtAlien(w, b, b.hp);
  assert.equal(w.score, score + PHOENIX_SCORE);
  step(w);
  const [fold, ...more] = ofType(w.events, 'phoenixFold');
  assert.equal(more.length, 0);
  assert.deepEqual({ reborn: fold.reborn, near: dist(fold, b) < 1e-9 }, { reborn: false, near: true });
  assert.equal(ofType(w.events, 'kill').length, 1, 'the body only');
  assert.equal(w.aliens.length, 0);
  assert.equal(w.pickups.length, 1);
  assert.equal(w.score, score + PHOENIX_SCORE, 'the folding parts score nothing');
});

test('a wing shot away leaves the bird flying; the body is not folded by it', () => {
  const w = flown(2);
  hurtAlien(w, w.aliens[1], 99);
  step(w);
  assert.equal(parts(w).length, PHOENIX_N - 1);
  assert.equal(ofType(w.events, 'phoenixFold').length, 0);
});

test('a phoenix draws no rng', () => {
  const w = flown();
  const s = w.rng.s;
  seconds(w, 8);
  assert.equal(w.rng.s, s);
});
