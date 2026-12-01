import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint } from './fingerprint-kit.js';
import { flyCourse } from './course-clear-kit.js';
import { levelById } from '../../src/core/levels.js';
import { stateHash } from '../../src/core/state-hash.js';

// World 22's Leg 3 (the Mirror Flats: the lasso, the Flock, mirror shards) adds to the course core behind its own level's data
// and the 'lasso' ability: none of it may touch Leg 2 (`w22-2`). These are Leg 2 as it played on commit 640ffcb, the last before
// any of that core changed, pinned two ways, as in leg-1-unchanged.test.js:
//   - the autopilot's fingerprint for up to 60 s (its pilot is mortal), and
//   - the clear kit's flight: when it clears, its tick, its score and the state hash.
// They are data measured from play and have no script: to re-take them, import fingerprint (fingerprint-kit.js) and flyCourse
// (course-clear-kit.js), run fingerprint('w22-2') and flyCourse(levelById('w22-2')), and write down what comes out (the state, the
// tick, the score and stateHash(world)). Re-take them only on purpose: if a change to the course core moves them, it leaked into Leg 2.
// Re-taken on purpose for the pacing design (2026-11-29): Leg 2's data gained stones at its start and lanterns (harmless, shootable ground
// objects that fill the quiet stretches), so the fold, the end state, the score, the clear tick and the hash moved (kill 20 and shipHit 5 did not).
// Re-taken again on purpose (2026-11-29, task 0b): the ground wakes green wherever an enemy dies, one more mark in course.marks per kill, and the marks count is in the state hash (only the fold, the end state and the hash moved; the tick, score and every count did not).
// Re-taken again on purpose (2026-11-29, arsenal task 1): world 22 gained four drops (sound wave, flame, missiles, stealth), so the drop list changed length and every rng pick moved; the flights differ in what they catch (kill 16, shipHit 8; the clear tick is 7991).
// Re-taken again on purpose (2026-11-29, arsenal task 3): the sound wave now fires its arc when the flight catches it, so both flights differ (autopilot: kill 16 to 18, shipHit 8 to 7, one more power caught; clear kit: the score moved, the tick did not).
// Re-taken again on purpose (2026-11-29, arsenal task 4): the flame thrower now burns when the flight catches it and fires no bolt meanwhile, so the autopilot's first 60 s differ (fire 389 to 372; the clear kit's flight did not move).
// Re-taken again on purpose (2026-11-29, the arsenal's final review): the state hash now covers the arsenal on the ship (lock, meter, stealth, super, decoy), so every hash moved, and the pacing gate now counts the calm through each lantern's window, so Leg 2 gained a turret in view at its second lantern.
// Re-taken again on purpose (2026-11-29, trophies task 1): a defeated Smudge, Flock, Kite Train, dragon, phoenix and the first piece of a hedge now drop a trophy instead of a random pickup (no rng draw), so the drops, and with them every flight, moved; Leg 2 also gained four flights beside its lanterns so the pacing gate still passes.
// Re-taken again on purpose (2026-11-29, trophies task 2): the curtain and the thorns now act when the flight catches them (bullets they break pay the cut score, thorns hurt what they touch), so the values they changed moved (the counts of kills, hits and fire hardly did).
// Re-taken again on purpose (2026-11-29, trophies task 9): the state hash now covers course.hedgesPaid, and Leg 2's hedges pay, so the fold, the end state and the hash moved (no count, tick or score did).
// Re-taken again on purpose (2026-12-01, the four guns): world 22's drop list gained chain lightning, ricochet, the boomerang and the drones, each GUN_WEIGHT times, so every rng pick of a drop moved, and the flights catch and fire different guns (Legs 4 and 5 also each gained a crossing kite near their first lantern, for the pacing gate). Re-taken once more the same day: the boomerang and the thorns and motes trophies were cut, world 22's kills drop COURSE_DROP times as often and its hedges and Flocks drop a random pickup, so the drops and the runs moved; for the pacing gate Legs 3 and 4 gained crossing kites and Legs 1, 2, 5 and 6 turrets.
// Re-taken once more (2026-12-01, the owner: "the lightning is not really different"): the chain lightning forks from anything it hits to up to four enemies, air craft and turrets, so the flights that catch it kill more and sooner (Leg 2's crossing kite came 50 px earlier for the pacing gate).
// Re-taken once more (2026-12-01, the owner: "now the fire must become devastating"): the flame reaches twice as far and twice as wide, burns three times as hot and leaves what it touched burning AFTERBURN_SECS, so the flights that catch it kill more and sooner.
const LEG_2_FINGERPRINT = {fold: 1770371481, end: '3600:21950:54845fee69a911c0', pickup: 12, power: 9, kill: 28, shipHit: 4, fire: 402};
const LEG_2_CLEAR = {state: 'cleared', tick: 7821, score: 139300, hash: '7821:139300:cf89decde3137f1c'};

test('w22-2 plays out exactly as it did before Leg 3, flown by the autopilot', () => {
  assert.deepEqual(fingerprint('w22-2'), LEG_2_FINGERPRINT);
});

test('w22-2 clears exactly as it did before Leg 3, flown by the clear kit: the same tick, score and state', () => {
  const { world } = flyCourse(levelById('w22-2'));
  assert.deepEqual({ state: world.state, tick: world.tick, score: world.score, hash: stateHash(world) }, LEG_2_CLEAR);
});
