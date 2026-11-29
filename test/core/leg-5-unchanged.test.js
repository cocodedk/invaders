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
// Re-taken on purpose for the pacing design (2026-11-29): Leg 5's data gained stones at its start and lanterns and in its bare ground, ground targets' gaps
// filled and two flights in its empty sky (harmless, shootable stones and two air craft that fill the quiet and bare stretches), so the fold, the end state, the
// score and the hash moved (before: kill 26, shipHit 3; after: kill 38, shipHit 2; the clear tick moved from 7616 to 7400). Re-taken again the same day, when the final review's rule (no live air craft in view) added three turrets (before: kill 38,
// shipHit 2; after: kill 38, shipHit 2; the clear tick is back at 7616).
const LEG_5_FINGERPRINT = {fold: -1816828912, end: '3600:39350:7b6a13b4c80c678f', pickup: 5, power: 5, kill: 38, shipHit: 2, fire: 465};
const LEG_5_CLEAR = {state: 'cleared', tick: 7616, score: 73600, hash: '7616:73600:d1825c36df745483'};

test('w22-5 plays out exactly as it did before Leg 6, flown by the autopilot', () => {
  assert.deepEqual(fingerprint('w22-5'), LEG_5_FINGERPRINT);
});

test('w22-5 clears exactly as it did before Leg 6, flown by the clear kit: the same tick, score and state', () => {
  const { world } = flyCourse(levelById('w22-5'));
  assert.deepEqual({ state: world.state, tick: world.tick, score: world.score, hash: stateHash(world) }, LEG_5_CLEAR);
});
