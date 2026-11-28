import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALIEN_R, WIDTH } from '../../src/core/kinds.js';
import { SHIP_R, SHIP_SPEED, FREE_ZONE } from '../../src/core/ship.js';
import { LASSO_INK } from '../../src/core/course-lasso.js';
import { PATH_NAMES, pathPos } from '../../src/core/course-air.js';
import {
  DRAGON_N, DRAGON_GAP, DRAGON_LOCK, COIL_R, COIL_V, COIL_SECS, COIL_LOOP_MARGIN, DRAGON_GAP_MIN, DRAGON_SCALE_HP, DRAGON_HEAD_HP, dragonPos,
} from '../../src/core/course-dragon.js';
import { dragon } from '../../src/core/levels-8-kit.js';
import { TICK, step, seconds, ofType } from './world-kit.js';
import { X, flown, parts, dist } from './course-dragon-kit.js';

const LOOP_SLACK = 1.5; // the head must stay in a loop's reach this many times longer than the loop takes at the keys' top speed

test('the kit entry is a dragon path a heavy-breathing gunner flies, and the data check knows the name', () => {
  assert.deepEqual(dragon(7, X), { kind: 'air', at: 7, role: 'u', path: 'dragon', x: X, pattern: 'heavy' });
  assert.ok(PATH_NAMES.includes('dragon'));
  assert.equal(DRAGON_N, 14);
});

test('one entry spawns DRAGON_N parts with their own ids, one group id and a place from the head', () => {
  const w = flown();
  assert.equal(w.aliens.length, DRAGON_N);
  assert.equal(new Set(w.aliens.map((a) => a.id)).size, DRAGON_N);
  assert.deepEqual([...new Set(w.aliens.map((a) => a.group))], [w.aliens[0].id]);
  assert.deepEqual(w.aliens.map((a) => a.i), Array.from({ length: DRAGON_N }, (_, i) => i));
  const [h, ...body] = w.aliens;
  assert.equal(h.hp, DRAGON_HEAD_HP);
  assert.ok(body.every((a) => a.hp === DRAGON_SCALE_HP && a.maxHp === DRAGON_SCALE_HP));
});

test('part i is where the head was i * DRAGON_GAP s before, before and after the lock', () => {
  for (const secs of [0.5, 2, 5]) {
    const w = flown(secs);
    const [h, ...body] = w.aliens;
    for (const a of body) {
      const was = pathPos('dragon', h.t - a.i * DRAGON_GAP, X, h.aim);
      assert.ok(dist(a, was) < 1e-6, `part ${a.i} at ${secs} s`);
    }
  }
});

test('the aim is the ship at DRAGON_LOCK, said once as a coilLock, and the whole group shares it', () => {
  const w = flown();
  Object.assign(w.ship, { x: 700, y: 600 });
  const locks = [];
  for (let i = 0; i < 60 * (DRAGON_LOCK + 1); i++) {
    step(w);
    locks.push(...ofType(w.events, 'coilLock'));
    w.events.length = 0;
  }
  assert.deepEqual(locks.map(({ x, y, r }) => ({ x, y, r })), [{ x: 700, y: 600, r: COIL_R }]);
  assert.ok(parts(w).every((a) => a.aim.x === 700 && a.aim.y === 600));
});

test('a ship near an edge has the coil clamped so it lies in the free zone', () => {
  for (const [sx, sy, cx, cy] of [
    [50, 1030, FREE_ZONE.x0 + COIL_R, FREE_ZONE.y1 - COIL_R],
    [1900, 160, FREE_ZONE.x1 - COIL_R, FREE_ZONE.y0 + COIL_R],
  ]) {
    const w = flown();
    Object.assign(w.ship, { x: sx, y: sy });
    seconds(w, DRAGON_LOCK + 0.5);
    assert.deepEqual(w.aliens[0].aim, { x: cx, y: cy });
  }
});

test('the head circles the aim once at COIL_R, then leaves', () => {
  const aim = { x: 700, y: 600 };
  const on = [];
  let travelled = 0;
  let last = null;
  for (let t = DRAGON_LOCK; t < 25; t += 0.002) {
    const p = dragonPos(t, X, aim);
    if (Math.abs(dist(p, aim) - COIL_R) > 1e-6) continue;
    on.push(t);
    const a = Math.atan2(p.y - aim.y, p.x - aim.x);
    if (last !== null) travelled += Math.abs(((a - last + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
    last = a;
  }
  assert.ok(Math.abs(on.at(-1) - on[0] - COIL_SECS) < 0.01, 'a full turn takes COIL_SECS');
  assert.ok(Math.abs(travelled - 2 * Math.PI) < 0.05, `one turn, ${travelled} rad`);
  assert.ok(dist(dragonPos(on.at(-1) + 3, X, aim), aim) > COIL_R * 2, 'then it leaves');
  const far = dragonPos(25, X, aim);
  assert.ok(far.x < -100 || far.x > WIDTH + 100, 'out past a side edge');
});

test('the path is one piece: no tick moves a part more than the fastest leg of the flight', () => {
  const aim = { x: 1500, y: 800 };
  let p = dragonPos(0, X, aim);
  for (let t = TICK; t < 20; t += TICK) {
    const q = dragonPos(t, X, aim);
    assert.ok(dist(p, q) < 500 * TICK, `jump at ${t}`);
    p = q;
  }
});

test('the ring never closes: the head and tail are DRAGON_GAP_MIN apart, and a glider can fly out of the middle', () => {
  assert.ok(DRAGON_GAP_MIN > 2 * (SHIP_R + ALIEN_R), 'wider than the ship and a part disc');
  assert.ok(2 * Math.PI * COIL_R - (DRAGON_N - 1) * COIL_V * DRAGON_GAP >= DRAGON_GAP_MIN);
  const aim = { x: 960, y: 600 };
  let seen = 0;
  for (let t = 0; t < 12; t += 0.01) {
    const all = Array.from({ length: DRAGON_N }, (_, i) => dragonPos(t - i * DRAGON_GAP, X, aim));
    if (!all.every((p) => Math.abs(dist(p, aim) - COIL_R) < 1e-6)) continue;
    seen++;
    assert.ok(dist(all[0], all.at(-1)) >= DRAGON_GAP_MIN, `head to tail at ${t}`);
    const a = (Math.atan2(all[0].y - aim.y, all[0].x - aim.x) + Math.atan2(all.at(-1).y - aim.y, all.at(-1).x - aim.x)) / 2;
    const mid = [a, a + Math.PI].map((r) => ({ x: aim.x + COIL_R * Math.cos(r), y: aim.y + COIL_R * Math.sin(r) }));
    const open = mid.find((m) => all.every((p) => dist(p, m) > dist(m, aim) * 0.5));
    assert.ok(open, 'the middle of the gap is open');
    for (let k = 0; k <= 20; k++) {
      const q = { x: aim.x + ((open.x - aim.x) * k) / 20, y: aim.y + ((open.y - aim.y) * k) / 20 };
      assert.ok(all.every((p) => dist(p, q) >= ALIEN_R + SHIP_R), `the way out is blocked at ${t}`);
    }
  }
  assert.ok(seen > 50, 'a stretch with the whole body on the ring');
});

test('a loop of radius COIL_R plus a margin fits the ink, and the head stays in it longer than the loop takes at top speed', () => {
  const r = COIL_R + COIL_LOOP_MARGIN;
  assert.ok(2 * Math.PI * r <= LASSO_INK);
  assert.ok(COIL_SECS >= (LOOP_SLACK * 2 * Math.PI * r) / SHIP_SPEED, `${COIL_SECS} s`);
});

test('the exit runs straight out of the coil: never across the ring, never nearer the centre than the circle', async () => {
  const { dragonPos, coilTimes, COIL_R: R, EXIT_V: V } = await import('../../src/core/course-dragon.js');
  for (const [x0, aim] of [[900, { x: 960, y: 700 }], [1300, { x: 400, y: 500 }], [200, { x: 1700, y: 860 }]]) {
    const { t2 } = coilTimes(x0, aim);
    let last = R;
    for (let k = 1; k <= 40; k++) {
      const p = dragonPos(t2 + k * 0.1, x0, aim);
      const d = Math.hypot(p.x - aim.x, p.y - aim.y);
      assert.ok(d > last - 1e-6 && p.y <= aim.y + 1e-6, 'it moves away from the centre and never below it');
      last = d;
    }
    assert.ok(Math.abs(last - R - 40 * 0.1 * V) < 1e-6);
  }
});
