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
// Re-taken again on purpose (2026-12-01, the four guns): world 22's drop list gained chain lightning, ricochet, the boomerang and the drones, each GUN_WEIGHT times, so every rng pick of a drop moved, and the flights catch and fire different guns (Legs 4 and 5 also each gained a crossing kite near their first lantern, for the pacing gate). Re-taken once more the same day: the boomerang and the thorns and motes trophies were cut, world 22's kills drop COURSE_DROP times as often and its hedges and Flocks drop a random pickup, so the drops and the runs moved; for the pacing gate Legs 3 and 4 gained crossing kites and Legs 1, 2, 5 and 6 turrets.
// Re-taken once more (2026-12-01, the owner: "the lightning is not really different"): the chain lightning forks from anything it hits to up to four enemies, air craft and turrets, so the flights that catch it kill more and sooner (Leg 2's crossing kite came 50 px earlier for the pacing gate).
const LEG_6_FINGERPRINT = {fold: -1540826213, end: '3600:4520:964c28492fa8f2a7', pickup: 4, power: 3, kill: 11, shipHit: 4, fire: 418};
const LEG_6_CLEAR = {state: 'cleared', tick: 7483, score: 78960, hash: '7483:78960:5e450d671d7a729c'};

test('w22-6 plays out exactly as it did before Leg 7, flown by the autopilot', () => {
  assert.deepEqual(fingerprint('w22-6'), LEG_6_FINGERPRINT);
});

test('w22-6 clears exactly as it did before Leg 7, flown by the clear kit: the same tick, score and state', () => {
  const { world } = flyCourse(levelById('w22-6'));
  assert.deepEqual({ state: world.state, tick: world.tick, score: world.score, hash: stateHash(world) }, LEG_6_CLEAR);
});
