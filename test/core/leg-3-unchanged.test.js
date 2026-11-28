import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint } from './fingerprint-kit.js';
import { flyCourse } from './course-clear-kit.js';
import { levelById } from '../../src/core/levels.js';
import { stateHash } from '../../src/core/state-hash.js';

// World 22's Leg 4 (the Kite Highlands: your brush, the Kite Train, gust lanes) adds to the course core behind its own level's data,
// the 'brush' ability, the 'train' path and a course's gusts: none of it may touch Leg 3 (`w22-3`). These are Leg 3 as it played on commit bae9a47, the last before
// any of that core changed, pinned two ways, as in leg-1-unchanged.test.js:
//   - the autopilot's fingerprint for up to 60 s (its pilot is mortal), and
//   - the clear kit's flight: when it clears, its tick, its score and the state hash.
// They are data measured from play and have no script: to re-take them, import fingerprint (fingerprint-kit.js) and flyCourse
// (course-clear-kit.js), run fingerprint('w22-3') and flyCourse(levelById('w22-3')), and write down what comes out (the state, the
// tick, the score and stateHash(world)). Re-take them only on purpose: if a change to the course core moves them, it leaked into Leg 3.
const LEG_3_FINGERPRINT = {fold: -1030073816, end: '3600:51440:d4fd5a5f6c20b7f8', pickup: 9, power: 10, kill: 66, shipHit: 1, fire: 323};
const LEG_3_CLEAR = {state: 'cleared', tick: 7841, score: 144620, hash: '7841:144620:33620e6a56c2c520'};

test('w22-3 plays out exactly as it did before Leg 4, flown by the autopilot', () => {
  assert.deepEqual(fingerprint('w22-3'), LEG_3_FINGERPRINT);
});

test('w22-3 clears exactly as it did before Leg 4, flown by the clear kit: the same tick, score and state', () => {
  const { world } = flyCourse(levelById('w22-3'));
  assert.deepEqual({ state: world.state, tick: world.tick, score: world.score, hash: stateHash(world) }, LEG_3_CLEAR);
});
