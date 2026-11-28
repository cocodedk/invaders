import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint } from './fingerprint-kit.js';
import { flyCourse } from './course-clear-kit.js';
import { levelById } from '../../src/core/levels.js';
import { stateHash } from '../../src/core/state-hash.js';

// World 22's Leg 6 (the Kiln Downs: your light, the Cinder Phoenixes, the ember, kiln stacks, the elder phoenix hold) adds to the course core
// behind its own level's data, the 'light' ability, the 'phoenix' path, the 'ash' and 'stack' kinds, a segment's coal and a hold's elder: none of
// it may touch Leg 5 (`w22-5`). These are Leg 5 as it played on commit ba644ef, the last before any of that core changed, pinned two ways,
// as in leg-4-unchanged.test.js:
//   - the autopilot's fingerprint for up to 60 s (its pilot is mortal), and
//   - the clear kit's flight: when it clears, its tick, its score and the state hash.
// They are data measured from play and have no script: to re-take them, run fingerprint('w22-5') and flyCourse(levelById('w22-5')) and write
// down what comes out. Re-take them only on purpose: if a change to the course core moves them, it leaked into Leg 5.
const LEG_5_FINGERPRINT = {fold: -402615402, end: '3600:11930:b084216298ed4ea4', pickup: 3, power: 6, kill: 26, shipHit: 3, fire: 406};
const LEG_5_CLEAR = {state: 'cleared', tick: 7616, score: 76740, hash: '7616:76740:c61a0fba5a8a7e01'};

test('w22-5 plays out exactly as it did before Leg 6, flown by the autopilot', () => {
  assert.deepEqual(fingerprint('w22-5'), LEG_5_FINGERPRINT);
});

test('w22-5 clears exactly as it did before Leg 6, flown by the clear kit: the same tick, score and state', () => {
  const { world } = flyCourse(levelById('w22-5'));
  assert.deepEqual({ state: world.state, tick: world.tick, score: world.score, hash: stateHash(world) }, LEG_5_CLEAR);
});
