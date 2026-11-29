import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TICK } from '../../src/core/kinds.js';
import { GROUND_SCORE } from '../../src/core/course-ground.js';
import { KINDLE_SCORE } from '../../src/core/course-kindle.js';
import { washAt, stepRun, WET_SECS } from '../../src/core/course-run.js';
import { hurtGround } from '../../src/core/course-ground.js';
import { stateHash } from '../../src/core/state-hash.js';
import { drain, ofType } from './world-kit.js';
import { circle, lassoWorld, gnd, bullet, CX, CY } from './course-lasso-kit.js';

// Your light (world 22, Leg 6): with 'light', colour that reaches an ash heap kindles it instead of breaking it (course-kindle.js).
const LIGHT = ['line', 'lasso', 'brush', 'light'];
const HUGE = 1e6;
const heap = (w, x = CX, y = CY) => gnd(w, 'ash', x, y, 1);
const wet = (w, x, y) => w.course.line.push({ x1: x - 20, y1: y, x2: x + 20, y2: y, t: 0, w: 0, n: 1 });

test('without light a loop round a heap breaks it as any ground: its ground score, no kindle', () => {
  const w = lassoWorld(['line', 'lasso', 'brush']);
  const g = heap(w);
  const before = w.score;
  circle(w);
  const ev = drain(w);
  assert.deepEqual([g.hp, w.score - before, w.course.kindled], [0, GROUND_SCORE.ash, 0]);
  assert.equal(ofType(ev, 'kindle').length, 0);
  assert.equal(ofType(ev, 'groundKill').length, 1);
});

test('with light a loop round a heap kindles it: KINDLE_SCORE once, kindled + 1, no ground kill, the loop still catches the rest and spends one charge', () => {
  const w = lassoWorld(LIGHT);
  const g = heap(w);
  const b = bullet(w, CX, CY + 40);
  const stone = gnd(w, 'stone', CX + 30, CY, 1);
  const before = w.score;
  circle(w);
  const ev = drain(w);
  assert.equal(g.hp, 0);
  assert.equal(ofType(ev, 'kindle').length, 1);
  assert.deepEqual(ofType(ev, 'kindle').map((e) => [e.x, e.y, e.freed]), [[CX, CY, false]]);
  assert.equal(ofType(ev, 'groundKill').filter((e) => e.kind === 'ash').length, 0);
  assert.equal(w.score - before, KINDLE_SCORE + 2 * GROUND_SCORE.stone, 'the heap first at x1, then the stone at the combo\'s x2');
  assert.equal(w.course.kindled, 1);
  assert.deepEqual([b.life > 0, stone.hp], [false, 0]);
  assert.equal(ofType(ev, 'lasso').length, 1, 'one charge');
  assert.ok(w.course.lassoCool > 0);
});

test('with light wet ink or a dragon wash over a heap kindles it; out of reach nothing happens', () => {
  const w = lassoWorld(LIGHT);
  const g = heap(w, 900, 700);
  const far = heap(w, 100, 300);
  wet(w, 900, 700);
  const before = w.score;
  stepRun(w, TICK);
  assert.deepEqual([g.hp, far.hp, w.course.kindled, w.score - before], [0, 1, 1, KINDLE_SCORE]);
  assert.equal(ofType(drain(w), 'kindle').length, 1);
  const v = lassoWorld(LIGHT);
  const h = heap(v, 500, 500);
  washAt(v, { x: 500, y: 500 });
  assert.deepEqual([h.hp, v.course.kindled], [0, 1]);
});

test('without light wet ink breaks a heap as any ground', () => {
  const w = lassoWorld(['line', 'lasso', 'brush']);
  const g = heap(w, 900, 700);
  wet(w, 900, 700);
  stepRun(w, TICK);
  assert.deepEqual([g.hp, w.course.kindled], [0, 0]);
  assert.equal(ofType(drain(w), 'kindle').length, 0);
});

test('with light seeds and shots still just put a heap out: ground score, no kindle', () => {
  const w = lassoWorld(LIGHT);
  const g = heap(w);
  const before = w.score;
  hurtGround(w, g, HUGE);
  assert.deepEqual([w.score - before, w.course.kindled, ofType(drain(w), 'kindle').length], [GROUND_SCORE.ash, 0, 0]);
});

test('a heap is kindled once: a second wash over the same spot finds nothing', () => {
  const w = lassoWorld(LIGHT);
  heap(w, 900, 700);
  washAt(w, { x: 900, y: 700 });
  const score = w.score;
  washAt(w, { x: 900, y: 700 });
  assert.deepEqual([w.score, w.course.kindled, WET_SECS > 0], [score, 1, true]);
});

test('kindled is hashed only once it is above 0', () => {
  const w = lassoWorld(LIGHT);
  heap(w, 900, 700);
  washAt(w, { x: 900, y: 700 });
  w.course.ground.length = 0;
  const h = stateHash(w);
  w.course.kindled = 0;
  assert.notEqual(stateHash(w), h);
  const none = stateHash(w);
  w.course.kindled = 1;
  assert.equal(stateHash(w), h);
  assert.notEqual(none, h);
});
