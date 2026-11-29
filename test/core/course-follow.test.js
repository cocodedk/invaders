import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelById } from '../../src/core/levels.js';
import { LONE_GAP } from './course-fair-flats.js';
import { lonely, followGaps, FOLLOW_SLACK } from './course-lively-hunt.js';
import { LONE } from './course-fair-creature.js';
import { courseLevel, air } from './course-kit.js';

// The owner's halved alone time (2026-11-29): the first flight after each lone creature comes LONE_GAP to LONE_GAP + FOLLOW_SLACK rows after it.

test('after each lone creature of Legs 3-6, the next flight comes half a screen later, no sooner and not much later', () => {
  let total = 0;
  for (const id of Object.keys(LONE)) {
    total += lonely(levelById(id)).length;
    assert.deepEqual(followGaps(levelById(id)), [], id);
  }
  assert.equal(total, 8);
});

test('followGaps names a flight that comes too late, too soon, or never', () => {
  const spec = { path: 'hang', first: 1, grant: null };
  const lvl = (ats) => courseLevel({ speed: 100, length: 9000, starts: [], walls: [], spawns: [air({ at: 300, x: 40, path: 'hang', pattern: 'aimed' }), ...ats.map((at) => air({ at, x: 40, path: 'other', pattern: 'aimed' }))] });
  assert.equal(followGaps(lvl([]), spec).length, 1, 'never');
  assert.equal(followGaps(lvl([300 + LONE_GAP - 1]), spec).length, 1, 'too soon');
  assert.equal(followGaps(lvl([300 + LONE_GAP + FOLLOW_SLACK + 1]), spec).length, 1, 'too late');
  assert.deepEqual(followGaps(lvl([300 + LONE_GAP]), spec), []);
  assert.deepEqual(followGaps(lvl([300 + LONE_GAP + FOLLOW_SLACK]), spec), []);
});
