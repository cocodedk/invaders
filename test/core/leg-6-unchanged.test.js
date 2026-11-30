import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint } from './fingerprint-kit.js';
import { flyCourse } from './course-clear-kit.js';
import { levelById } from '../../src/core/levels.js';
import { stateHash } from '../../src/core/state-hash.js';

// World 22's Leg 7 (the Last Page: the Thirty-Feather Bird and what the course gains for it) adds to the course core behind its own level's
// data: none of it may touch Leg 6 (`w22-6`). These are Leg 6 as it played on commit c2756c9, the last before any of that core changed, pinned two ways,
// as in leg-5-unchanged.test.js:
//   - the autopilot's fingerprint for up to 60 s (its pilot is mortal), and
//   - the clear kit's flight: when it clears, its tick, its score and the state hash.
// They are data measured from play and have no script: to re-take them, run fingerprint('w22-6') and flyCourse(levelById('w22-6')) and write
// down what comes out. Re-take them only on purpose: if a change to the course core moves them, it leaked into Leg 6.
const LEG_6_FINGERPRINT = {fold: -1467975063, end: '3600:3060:bfd7acffc3eeb7e3', pickup: 2, power: 4, kill: 14, shipHit: 3, fire: 419};
const LEG_6_CLEAR = {state: 'cleared', tick: 7491, score: 65420, hash: '7491:65420:cef09c3c03495f4b'};

test('w22-6 plays out exactly as it did before Leg 7, flown by the autopilot', () => {
  assert.deepEqual(fingerprint('w22-6'), LEG_6_FINGERPRINT);
});

test('w22-6 clears exactly as it did before Leg 7, flown by the clear kit: the same tick, score and state', () => {
  const { world } = flyCourse(levelById('w22-6'));
  assert.deepEqual({ state: world.state, tick: world.tick, score: world.score, hash: stateHash(world) }, LEG_6_CLEAR);
});
