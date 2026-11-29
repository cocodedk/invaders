import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHIP_SPEED } from '../../src/core/ship.js';
import { stateHash } from '../../src/core/state-hash.js';
import { LASSO_RECHARGE } from '../../src/core/course-lasso.js';
import { LINE_STEP } from '../../src/core/course-kinds.js';
import { EMBER_V, EMBER_SAFE, SINGE_R, SINGE_COOL, EMBER_STEP_SECS, catchInk, stepEmber } from '../../src/core/course-ember.js';
import { TICK, step, ofType, input } from './world-kit.js';
import { lineWorld, hline, put, Y } from './course-line-kit.js';

const X0 = 100;
const segX = (k) => X0 + k * LINE_STEP; // where segment k of a stroke from X0 starts
// A quiet course world holding line and lasso (the room for a long stroke), a stroke of `segs` segments along the row, and the ship left at its pen.
const inked = (segs = 40) => {
  const w = lineWorld(['line', 'lasso']);
  hline(w, X0, segs);
  w.ship.invuln = Infinity;
  return w;
};
// A phoenix's body (or another part), as the course holds it, standing at (x, y).
const bird = (w, x, y = Y, o = {}) => {
  const a = { id: w.nextId++, path: 'phoenix', i: 0, hp: 5, x, y, ...o };
  w.aliens.push(a);
  return a;
};
const run = (w, secs) => {
  const events = [];
  for (let i = 0; i < Math.round(secs / TICK); i++) {
    stepEmber(w, TICK);
    events.push(...w.events.splice(0));
  }
  return events;
};
const coals = (w) => w.course.line.filter((s) => s.c !== undefined);

test('the constants keep the coal slower than the glider', () => {
  assert.ok(EMBER_V <= SHIP_SPEED / 2, 'the coal is at most half the keys\' top speed');
  assert.ok(EMBER_SAFE > SINGE_R, 'the safe stretch round the pen is wider than a singe');
  assert.equal(EMBER_STEP_SECS, LINE_STEP / EMBER_V);
});

test('a phoenix body within SINGE_R of dry ink catches it: the older ink is gone and the coal sits on the new oldest segment', () => {
  const w = inked();
  const k = 10;
  const target = w.course.line[k];
  bird(w, segX(k) + LINE_STEP / 2, Y - SINGE_R + 1);
  stepEmber(w, TICK);
  const { line } = w.course;
  assert.equal(line.length, 40 - k);
  assert.equal(line[0], target);
  assert.deepEqual(coals(w), [target]);
  const [e, ...more] = ofType(w.events, 'singe');
  assert.equal(more.length, 0);
  assert.deepEqual([e.x, e.y], [segX(k) + LINE_STEP / 2, Y]);
});

test('a bird out of reach, a wing, a body out of view and a body whose bird is not a phoenix catch nothing', () => {
  const w = inked();
  bird(w, segX(10), Y - SINGE_R - 5);
  bird(w, segX(10), Y, { i: 1 });
  bird(w, segX(10), Y, { path: 'swoop' });
  bird(w, segX(10), -200);
  bird(w, segX(10), Y, { hp: 0 });
  stepEmber(w, TICK);
  assert.equal(w.course.line.length, 40);
  assert.equal(ofType(w.events, 'singe').length, 0);
});

test('a bird catches once per SINGE_COOL: a second stretch of ink it reaches waits for the rest', () => {
  const w = inked(60);
  const a = bird(w, segX(5));
  stepEmber(w, TICK);
  w.events.length = 0;
  assert.equal(a.singe, SINGE_COOL);
  a.x = segX(50); // ink that is dry and far from the pen, but the bird is resting
  const early = run(w, SINGE_COOL - 3 * TICK);
  assert.equal(ofType(early, 'singe').length, 0);
  assert.equal(coals(w).length, 1);
  const late = run(w, 6 * TICK);
  assert.equal(ofType(late, 'singe').length, 1);
  assert.ok(w.course.line[0].x1 >= segX(50) - LINE_STEP * 2, 'the ink older than the second catch is gone');
});

test('wet ink and ink within EMBER_SAFE of the pen do not catch', () => {
  const w = inked();
  const { line, pen } = w.course;
  line.slice(5, 16).forEach((s) => Object.assign(s, { w: 0, n: 1 }));
  bird(w, segX(10));
  stepEmber(w, TICK);
  assert.equal(line.length, 40, 'wet ink is not lit');
  const near = bird(w, pen.x - EMBER_SAFE / 2, Y);
  stepEmber(w, TICK);
  assert.equal(line.length, 40, 'ink at the pen is safe');
  assert.equal(near.singe, undefined);
});

test('every LINE_STEP / EMBER_V the coal eats the oldest segment and moves toward the pen', () => {
  const w = inked(20);
  const { line } = w.course;
  const second = line[1];
  line[0].c = 0;
  stepEmber(w, EMBER_STEP_SECS - TICK);
  assert.equal(line.length, 20, 'not yet');
  stepEmber(w, TICK);
  assert.equal(line.length, 19);
  assert.equal(line[0], second);
  assert.deepEqual(coals(w), [second]);
  stepEmber(w, 3 * EMBER_STEP_SECS);
  assert.equal(line.length, 16, 'three more in three steps');
  assert.equal(coals(w).length, 1);
});

test('the coal goes out at a break in the chain, and at a wet segment', () => {
  const w = inked(20);
  const { line } = w.course;
  line.splice(4, 1); // a bite
  line[0].c = 0;
  const events = run(w, 10 * EMBER_STEP_SECS);
  assert.equal(ofType(events, 'emberOut').length, 1);
  assert.equal(coals(w).length, 0);
  assert.equal(line.length, 15, 'four eaten and the one it went out on');
  const v = inked(20);
  Object.assign(v.course.line[6], { w: 0, n: 1 });
  v.course.line[0].c = 0;
  const [out, ...more] = ofType(run(v, 10 * EMBER_STEP_SECS), 'emberOut');
  assert.equal(more.length, 0);
  assert.ok(out);
  assert.equal(coals(v).length, 0);
  assert.equal(v.course.line.length, 14);
});

test('a coal that reaches the pen burns all the ink, rests the lasso and costs no life', () => {
  const w = inked(20);
  const { lives } = w.ship;
  w.course.line[0].c = 0;
  const events = run(w, 21 * EMBER_STEP_SECS);
  const pen = ofType(events, 'emberPen');
  assert.equal(pen.length, 1);
  assert.equal(w.course.line.length, 0);
  assert.equal(w.course.lassoCool, LASSO_RECHARGE);
  assert.equal(w.ship.lives, lives);
  assert.equal(w.ship.alive, true);
  assert.equal(ofType(events, 'emberOut').length, 0);
});

test('a glider that flies on at its top key speed outruns the coal', () => {
  const w = inked(1);
  w.course.line.length = 0;
  put(w, X0);
  w.course.pen = { x: X0, y: Y };
  w.ship.cooldown = Infinity;
  const right = input({ dx: 1 });
  step(w, 5, right); // a few segments of ink
  w.course.line[0].c = 0;
  const burned = [];
  for (let i = 0; i < 120; i++) {
    step(w, 1, right);
    burned.push(...ofType(w.events.splice(0), 'emberPen'));
    assert.ok(w.course.line.length > 0, `tick ${i}: the line is still there`);
  }
  assert.equal(burned.length, 0);
  assert.ok(w.course.line.some((s) => s.c !== undefined), 'the coal is still on the line');
});

test('the world steps the coal after the line is drawn, and the hash tells a coal apart', () => {
  const w = inked(30);
  const before = stateHash(w);
  w.course.line[0].c = 0;
  assert.notEqual(stateHash(w), before, 'a coal is in the hash');
  const withCoal = stateHash(w);
  step(w, 6);
  assert.ok(w.course.line.length < 30, 'the coal ate in the tick');
  assert.notEqual(stateHash(w), withCoal);
});

test('catchInk keeps what is at k and after, and refuses an index outside the line', () => {
  const w = inked(10);
  const { course } = w;
  assert.equal(catchInk(course, 10), false);
  assert.equal(catchInk(course, -1), false);
  assert.equal(course.line.length, 10);
  assert.equal(catchInk(course, 0), true);
  course.line[0].c = 0.03;
  assert.equal(catchInk(course, 0), true);
  assert.equal(course.line[0].c, 0.03, 'a coal already there keeps its age');
  assert.equal(catchInk(course, 4), true);
  assert.equal(course.line.length, 6);
  assert.equal(course.line[0].c, 0);
});
