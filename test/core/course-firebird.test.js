import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TICK } from '../../src/core/kinds.js';
import { KINDLE_SCORE } from '../../src/core/course-kindle.js';
import { ORBIT_R, ORBIT_SECS, FIRE_V, TRAIL_N, FIRE_SECS, stepFire } from '../../src/core/course-firebird.js';
import { washAt } from '../../src/core/course-run.js';
import { stateHash } from '../../src/core/state-hash.js';
import { stepAlly } from '../../src/core/course-voice.js';
import { drain, ofType } from './world-kit.js';
import { lassoWorld, gnd, bullet, CX, CY } from './course-lasso-kit.js';

// The firebird (world 22, Leg 6): a kindle makes it, it circles the glider in a ring of fire (course-firebird.js).
const LIGHT = ['line', 'lasso', 'brush', 'light'];
const kindled = () => {
  const w = lassoWorld(LIGHT);
  w.ship.x = CX;
  w.ship.y = CY;
  washAt(w, (gnd(w, 'ash', CX + ORBIT_R, CY, 1), { x: CX + ORBIT_R, y: CY }));
  return w;
};
const fly = (w, secs) => {
  for (let i = 0; i < Math.round(secs / TICK); i++) stepFire(w, TICK);
};
const alien = (w, o) => {
  const a = { id: w.nextId++, role: 'grunt', hp: 3, maxHp: 3, ...o };
  w.aliens.push(a);
  return a;
};

test('a kindle with no firebird flying makes one, the next kindle is freed; no light, no firebird', () => {
  const w = kindled();
  assert.deepEqual([w.course.fire.t, w.course.fire.trail.length, ofType(drain(w), 'kindle')[0].freed], [0, 1, false]);
  const before = w.score;
  washAt(w, (gnd(w, 'ash', 300, 300, 1), { x: 300, y: 300 }));
  assert.deepEqual([ofType(drain(w), 'kindle')[0].freed, w.score - before, w.course.kindled], [true, 2 * KINDLE_SCORE, 2]);
  assert.equal(w.course.fire.trail.length, 1, 'no second ring');
  const plain = lassoWorld(['line', 'lasso']);
  washAt(plain, (gnd(plain, 'ash', 300, 300, 1), { x: 300, y: 300 }));
  assert.equal(plain.course.fire, null);
});

test('it circles the glider at ORBIT_R, a lap in ORBIT_SECS, never faster than FIRE_V', () => {
  const w = kindled();
  const f = w.course.fire;
  const radii = [];
  let top = 0;
  for (let i = 0; i < Math.round(ORBIT_SECS / TICK) * 2; i++) {
    const [x, y] = [f.x, f.y];
    stepFire(w, TICK);
    top = Math.max(top, Math.hypot(f.x - x, f.y - y) / TICK);
    radii.push(Math.hypot(f.x - w.ship.x, f.y - w.ship.y));
  }
  assert.ok(top <= FIRE_V + 1e-6);
  assert.ok(radii.slice(-Math.round(ORBIT_SECS / TICK)).every((r) => Math.abs(r - ORBIT_R) < 1));
  assert.equal(f.trail.length, TRAIL_N);
  assert.ok(Math.abs(f.a - Math.atan2(0, 1) - 2 * Math.PI * (2 * Math.round(ORBIT_SECS / TICK) * TICK) / ORBIT_SECS) < 1e-6);
});

test('a pointer jump does not yank it: it flies at FIRE_V toward the new circle', () => {
  const w = kindled();
  fly(w, 1);
  w.ship.x = CX + 800;
  const [x, y] = [w.course.fire.x, w.course.fire.y];
  stepFire(w, TICK);
  assert.ok(Math.hypot(w.course.fire.x - x, w.course.fire.y - y) <= FIRE_V * TICK + 1e-6);
});

test('the ring stops bullets (not lasers) and cuts craft, sparing a hostile dragon head and an elder part; it never touches the ship', () => {
  const w = kindled();
  const f = w.course.fire;
  const [x, y] = [f.x, f.y];
  const b = bullet(w, x, y);
  const laser = bullet(w, x, y, 'laser');
  const grunt = alien(w, { x, y });
  const head = alien(w, { x, y, path: 'dragon', i: 0 });
  const body = alien(w, { x, y, path: 'dragon', i: 3 });
  const elder = alien(w, { x, y, path: 'dragon', i: 4, elder: true });
  const lives = w.ship.lives;
  stepFire(w, TICK);
  assert.deepEqual([b.life > 0, laser.life > 0], [false, true]);
  assert.deepEqual([grunt.hp, head.hp, body.hp, elder.hp], [0, 3, 0, 3]);
  assert.equal(w.ship.lives, lives);
  assert.equal(ofType(drain(w), 'brushCut').length, 2);
});

test('the ring washes the ground and kindles ash, freed, while its own bird flies', () => {
  const w = kindled();
  drain(w);
  const stone = gnd(w, 'stone', w.course.fire.x + 5, w.course.fire.y, 1);
  const heap = gnd(w, 'ash', w.course.fire.x + 6, w.course.fire.y, 1);
  stepFire(w, TICK);
  assert.equal(stone.hp, 0);
  assert.equal(heap.hp, 0);
  assert.deepEqual(ofType(drain(w), 'kindle').map((e) => e.freed), [true]);
});

test('the cut comes before the wash within a step: a ring that cuts and washes does both on one tick', () => {
  const w = kindled();
  const { x, y } = w.course.fire;
  const order = [];
  const g = gnd(w, 'stone', x, y, 1);
  const a = alien(w, { x, y });
  w.events.length = 0;
  stepFire(w, TICK);
  const types = w.events.map((e) => e.type);
  order.push(types.indexOf('brushCut'), types.indexOf('runBurst'));
  assert.ok(order[0] >= 0 && order[1] >= 0 && order[0] < order[1]);
  assert.deepEqual([a.hp, g.hp], [0, 0]);
});

test('after FIRE_SECS the ring goes out and the bird climbs off the top and is gone', () => {
  const w = kindled();
  fly(w, FIRE_SECS + 0.1);
  assert.ok(w.course.fire && w.course.fire.trail.length === 0);
  const b = bullet(w, w.course.fire.x, w.course.fire.y);
  stepFire(w, TICK);
  assert.ok(b.life > 0, 'a spent ring stops nothing');
  fly(w, 5);
  assert.equal(w.course.fire, null);
});

test('a dragon ally and a firebird fly at once; the firebird is hashed while it flies', () => {
  const w = kindled();
  const h = stateHash(w);
  w.course.ally = { t: 0, parts: [{ x: 10, y: 10 }], path: [{ x: 10, y: 10 }], wake: [{ x: 10, y: 10 }] };
  stepAlly(w, TICK);
  stepFire(w, TICK);
  assert.ok(w.course.ally && w.course.fire);
  assert.notEqual(stateHash(w), h);
  const plain = lassoWorld(LIGHT);
  const base = stateHash(plain);
  plain.course.fire = null;
  assert.equal(stateHash(plain), base);
});
