import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOURNEY } from '../../src/core/levels-8.js';
import { LEVELS, levelById, reelName } from '../../src/core/levels.js';
import { difficulty } from '../../src/core/difficulty.js';
import { unfair } from './course-fair-kit.js';
import { flyCourse } from './course-clear-kit.js';

// World 22's Leg 7 (the Last Page), registered with a placeholder course until its real data lands.
const leg = levelById('w22-7');
const six = levelById('w22-6');

test('levels-8.js has seven legs and the seventh is w22-7: a course named Leg 7, free flight, after Leg 6, with its own seed', () => {
  assert.equal(JOURNEY[0].length, 7);
  assert.equal(leg.course, JOURNEY[0][6].course);
  assert.equal(leg.free, true);
  assert.equal(reelName(leg), 'Leg 7');
  assert.equal(LEVELS[LEVELS.indexOf(six) + 1], leg, 'it follows Leg 6');
  assert.ok(LEVELS.filter((l) => l !== leg).every((l) => l.seed !== leg.seed), 'its seed is its own');
  assert.equal(LEVELS.length, 112);
});

test('Leg 7 starts with all six abilities and has no lantern', () => {
  assert.deepEqual(leg.course.starts, ['seed', 'line', 'lasso', 'brush', 'voice', 'light']);
  assert.ok(leg.course.spawns.every((e) => e.kind !== 'checkpoint'));
});

test('Leg 7 is harder than Leg 6 and scrolls faster', () => {
  assert.ok(difficulty(22, 7) > difficulty(22, 6));
  assert.equal(leg.d, difficulty(22, 7));
  assert.ok(leg.course.speed > six.course.speed);
});

test('Leg 7 breaks no data rule and can be cleared', () => {
  assert.deepEqual(unfair(leg), []);
  assert.equal(flyCourse(leg).world.state, 'cleared');
});
