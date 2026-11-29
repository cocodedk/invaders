import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALIEN_R } from '../../src/core/kinds.js';
import { hurtAlien, MAX_BULLETS } from '../../src/core/aliens.js';
import { WET_SECS } from '../../src/core/course-run.js';
import { DRAGON_N, DRAGON_GAP, BREATH_WIND, BREATH_N, BREATH_COOL } from '../../src/core/course-dragon.js';
import { TICK, step, seconds, ofType } from './world-kit.js';
import { circle, caught, CX, CY } from './course-lasso-kit.js';
import { flown, parts } from './course-dragon-kit.js';

test('only the head breathes: BREATH_N heavy shots BREATH_WIND s after it is in view, then every BREATH_COOL s', () => {
  const w = flown(0, { fireMult: 1e6 });
  let inView = null;
  const breaths = [];
  for (let i = 0; i < 60 * 12; i++) {
    step(w);
    const h = w.aliens[0];
    if (inView === null && h.y >= 0) inView = w.tick * TICK;
    for (const e of ofType(w.events, 'dragonBreath')) breaths.push({ at: w.tick * TICK, e, n: w.bullets.length });
    for (const e of ofType(w.events, 'fire')) if (e.side === 'enemy') assert.equal(e.id, h.id);
    w.events.length = 0;
  }
  assert.ok(breaths.length >= 2, 'the head breathes more than once while it coils');
  assert.ok(Math.abs(breaths[0].at - inView - BREATH_WIND) < 3 * TICK, `first at ${breaths[0].at}, in view ${inView}`);
  assert.ok(Math.abs(breaths[1].at - breaths[0].at - BREATH_COOL) < 2 * TICK);
  assert.deepEqual(Object.keys(breaths[0].e).toSorted(), ['tick', 'type', 'x', 'y']);
  assert.ok(w.bullets.every((b) => b.pattern === 'heavy'));
  assert.equal(breaths[0].n, BREATH_N);
});

test('a breath is lost while the field holds MAX_BULLETS', () => {
  const w = flown(0, { fireMult: 1e6 });
  for (let i = 0; i < 60 * 4; i++) {
    while (w.bullets.length < MAX_BULLETS) w.bullets.push({ pattern: 'aimed', x: 5, y: 5, vx: 0, vy: 0, r: 8, life: 9 });
    step(w);
    assert.ok(w.bullets.length <= MAX_BULLETS);
  }
});

test('the head at 0 folds every part, says dragonFold once and drops once; no part is scored', () => {
  const w = flown(2);
  const [h, ...body] = w.aliens;
  hurtAlien(w, body[3], body[3].hp);
  const score = w.score;
  w.events.length = 0;
  hurtAlien(w, h, h.hp);
  const scored = w.score;
  assert.ok(scored > score, 'the head scores');
  step(w);
  assert.equal(ofType(w.events, 'dragonFold').length, 1);
  assert.equal(parts(w).length, 0);
  assert.equal(w.aliens.length, 0);
  assert.equal(w.pickups.length, 1);
  assert.equal(w.score, scored, 'the folding body scores nothing');
});

test('a body part shot away leaves a gap and the dragon flies on; a dragon that leaves unhurt drops nothing', () => {
  const w = flown(2);
  hurtAlien(w, w.aliens[5], 99);
  step(w);
  assert.equal(parts(w).length, DRAGON_N - 1);
  assert.equal(ofType(w.events, 'dragonFold').length, 0);
  seconds(w, 30);
  assert.equal(parts(w).length, 0);
  assert.equal(w.pickups.length, 0);
});

test('a loop round a dragon catches no part', () => {
  const w = flown(1);
  w.course.line.length = 0;
  for (const a of w.aliens) Object.assign(a, { x: CX + a.i, y: CY });
  w.events.length = 0;
  circle(w);
  assert.equal(ofType(w.events, 'lasso').length, 1, 'the loop closed');
  assert.equal(caught(w, 'craft'), 0);
  assert.equal(parts(w).length, DRAGON_N);
});

test('wet ink cuts the body, never the head', () => {
  const w = flown(0.3);
  assert.ok(WET_SECS > (DRAGON_N - 1) * DRAGON_GAP, 'the ink outlasts the body passing through');
  const y = w.aliens[0].y + ALIEN_R + 300 * TICK;
  w.course.line.push({ x1: 0, y1: y, x2: 1900, y2: y, t: 0, w: 0, n: 1 });
  seconds(w, WET_SECS + 1);
  assert.equal(ofType(w.events, 'brushCut').length, DRAGON_N - 1);
  assert.equal(parts(w).filter((a) => a.i === 0).length, 1);
});

test('a dragon draws no rng until a part dies', () => {
  const w = flown(0, { fireMult: 1e6 });
  const rng = JSON.stringify(w.rng);
  seconds(w, 12);
  assert.equal(JSON.stringify(w.rng), rng);
});
