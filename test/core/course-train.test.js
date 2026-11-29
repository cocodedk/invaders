import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALIEN_R, HEIGHT } from '../../src/core/kinds.js';
import { WET_SECS, WET_SLACK } from '../../src/core/course-run.js';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { TRAIN_N, TRAIN_GAP, TRAIN_HP, TRAIN_AMP, TRAIN_W, TRAIN_VY } from '../../src/core/course-train.js';
import { LASSO_INK } from '../../src/core/course-lasso.js';
import { enclosingDiameter } from './circle-kit.js';
import { PATH_NAMES, pathPos } from '../../src/core/course-air.js';
import { hurtAlien } from '../../src/core/aliens.js';
import { train } from '../../src/core/levels-8-kit.js';
import { TICK, step, seconds, ofType } from './world-kit.js';
import { launched, col } from './course-kit.js';

const X = col(0.5);
const ENTRY = { kind: 'air', at: 0, role: 'u', path: 'train', x: X, pattern: 'aimed' };
const LEAVE_SECS = 16; // s: by then the whole string has flown off the bottom
const kites = (w) => w.aliens.filter((a) => a.path === 'train' && a.hp > 0);
const flown = (secs = 0, o = {}) => {
  const w = launched([ENTRY], { fireMult: 1e6, starts: ['line', 'lasso', 'brush'], ...o });
  w.ship.invuln = Infinity;
  w.ship.cooldown = Infinity;
  seconds(w, secs);
  return w;
};
// A rope as wide as the screen, just wet, laid so the head's disc touches it next tick: the whole string files through it inside WET_SECS.
const rope = (w) => {
  assert.ok(WET_SECS >= (TRAIN_N - 1) * TRAIN_GAP + WET_SLACK, 'the ink stays wet until the string has filed through, with a little to spare');
  const y = w.aliens[0].y + ALIEN_R + TRAIN_VY * TICK;
  w.course.line.push({ x1: 0, y1: y, x2: 1900, y2: y, t: 0, w: 0, n: 1 });
};
const head = (t) => ({ x: X + TRAIN_AMP * Math.sin(TRAIN_W * t), y: SPAWN_Y + TRAIN_VY * t });

test('the kit entry is a train path an aimed gunner flies, and the data check knows the name', () => {
  assert.deepEqual(train(7, X), { kind: 'air', at: 7, role: 'u', path: 'train', x: X, pattern: 'aimed' });
  assert.ok(PATH_NAMES.includes('train'));
});

test('one entry spawns TRAIN_N kites with their own ids, a group id and a place on the string', () => {
  const w = flown();
  assert.equal(w.aliens.length, TRAIN_N);
  assert.equal(new Set(w.aliens.map((a) => a.id)).size, TRAIN_N);
  assert.deepEqual([...new Set(w.aliens.map((a) => a.group))], [w.aliens[0].id]);
  assert.deepEqual(w.aliens.map((a) => a.i), Array.from({ length: TRAIN_N }, (_, i) => i));
  assert.ok(w.aliens.every((a) => a.flock === undefined));
});

test('kite i is where the head was i * TRAIN_GAP s before', () => {
  const w = flown(3);
  const [h, ...body] = w.aliens;
  for (const a of body) {
    const was = pathPos('train', h.t - a.i * TRAIN_GAP, X);
    assert.ok(Math.hypot(a.x - was.x, a.y - was.y) < 1e-6, `kite ${a.i}`);
  }
  const was = head(h.t);
  assert.ok(Math.hypot(h.x - was.x, h.y - was.y) < 1e-6);
});

test('the head fires aimed, the body never', () => {
  const w = flown(0.2);
  const fired = [];
  const head0 = w.aliens.find((a) => a.i === 0);
  for (let i = 0; i < 60 * 6; i++) {
    step(w);
    fired.push(...ofType(w.events, 'fire').filter((e) => e.side === 'enemy'));
    w.events.length = 0;
  }
  assert.ok(fired.length > 0, 'the head stings');
  assert.ok(fired.every((e) => e.id === head0.id));
});

test('the head has its role hp, the body TRAIN_HP', () => {
  const w = flown();
  const [h, ...body] = w.aliens;
  assert.ok(h.hp > 0);
  assert.ok(body.every((a) => a.hp === TRAIN_HP && a.maxHp === TRAIN_HP));
});

test('killing kites draws no rng and only the last one dies drops, where it died', () => {
  const w = flown(4);
  const rng = JSON.stringify(w.rng);
  const all = kites(w);
  for (const a of all.slice(0, -1)) hurtAlien(w, a, a.hp);
  step(w);
  assert.equal(w.pickups.length, 0);
  assert.equal(JSON.stringify(w.rng), rng, 'no draw for any kill');
  const last = kites(w)[0];
  hurtAlien(w, last, last.hp);
  step(w);
  assert.equal(w.pickups.length, 1);
});

test('a train that leaves the screen with kites alive drops nothing', () => {
  const w = flown();
  hurtAlien(w, kites(w)[0], 99);
  seconds(w, LEAVE_SECS);
  assert.equal(kites(w).length, 0);
  assert.equal(w.pickups.length, 0);
});

test('a wet rope across its path cuts the kites one after another as they fly through, with one drop', () => {
  const w = flown(2, { fireMult: 0 });
  rope(w);
  const rng = JSON.stringify(w.rng);
  seconds(w, WET_SECS + 1);
  assert.deepEqual(w.pickups.map((p) => p.kind), ['kites'], 'the one drop is the train\'s trophy');
  const cuts = ofType(w.events, 'brushCut');
  assert.equal(cuts.length, TRAIN_N);
  assert.equal(kites(w).length, 0);
  assert.equal(w.pickups.length, 1);
  assert.equal(JSON.stringify(w.rng), rng, 'a trophy draws no rng');
});

test('the cut comes kite by kite, not all at once', () => {
  const w = flown(2, { fireMult: 0 });
  rope(w);
  let n = 0;
  const counts = new Set();
  for (let i = 0; i < 60 * 3; i++) {
    step(w);
    n += ofType(w.events, 'brushCut').length;
    w.events.length = 0;
    counts.add(n);
  }
  assert.ok(counts.size > 3, 'several ticks saw a new cut');
});

const LOOP_DIAMETER = LASSO_INK / Math.PI; // px: the widest circle a full lasso's ink can close
test('the ink stays wet WET_SLACK s longer than the string takes to file through, and WET_SLACK is a real margin', () => {
  assert.equal(WET_SLACK, 0.4);
  assert.ok(WET_SECS >= (TRAIN_N - 1) * TRAIN_GAP + WET_SLACK);
});

test('once every kite is on the screen, no loop of a full lasso can hold the whole train', () => {
  let seen = 0;
  for (const x0 of [col(0.2), col(0.35), col(0.5), col(0.65), col(0.8)]) {
    for (let t = 0; t < 20; t += 0.01) {
      const pts = Array.from({ length: TRAIN_N }, (_, i) => { const p = pathPos('train', t - i * TRAIN_GAP, x0); return [p.x, p.y]; });
      if (!pts.every(([, y]) => y >= 0 && y <= HEIGHT)) continue;
      seen++;
      assert.ok(enclosingDiameter(pts) > LOOP_DIAMETER, `x0 ${x0}, t ${t}: ${enclosingDiameter(pts)} px`);
    }
  }
  assert.ok(seen > 100, 'the train is wholly on the screen a good while');
});
