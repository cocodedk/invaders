import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint } from './fingerprint-kit.js';
import { flyCourse } from './course-clear-kit.js';
import { levelById } from '../../src/core/levels.js';
import { stateHash } from '../../src/core/state-hash.js';

// World 22's Leg 2 (the Pencil Wood) adds to the course core (the line power, its wall, the new obstacle and Hush) behind its own
// level's data: none of it may touch Leg 1 (`w22-1`). These are Leg 1 as it played on commit 0281459, the last before any of that
// core changed, pinned two ways and held to the same rule as the fingerprints in worlds-unchanged.test.js:
//   - the autopilot's fingerprint for up to 60 s (the same kit as those, taken on the course: its pilot is mortal, and the run is
//     cut at the 60 s, about half way along the leg), and
//   - the clear kit's flight (the invulnerable, steered ship that clears the leg): when it clears, its tick, its score and the state hash.
// They are data measured from play and have no script, as the tables in worlds-unchanged.test.js have none: to re-take them,
// import fingerprint (fingerprint-kit.js) and flyCourse (course-clear-kit.js), run fingerprint('w22-1') and
// flyCourse(levelById('w22-1')), and write down what comes out (the tick, the score and stateHash(world) of its world). Re-take
// them only on purpose: if a change to the course core moves them, it leaked into Leg 1.
// Re-taken on purpose for the pacing design (2026-11-29): Leg 1's data gained stones at its start and lanterns (harmless, shootable ground
// objects that fill the quiet stretches), so the fold, the end state, the score and the hash moved (the tick, kill 13 and shipHit 6 did not).
// Re-taken again on purpose on the owner's word (2026-11-29): the lantern's calm was cut to the respawn's own window, so flights fill the freed rows (five flights; the autopilot's first 60 s and so the fingerprint did not move; the clear tick moved from 7111 to 7244).
// Re-taken again on purpose (2026-11-29, task 0b): the ground wakes green wherever an enemy dies, one more mark in course.marks per kill, and the marks count is in the state hash (only the fold, the end state and the hash moved; the tick, score and every count did not).
// Re-taken again on purpose (2026-11-29, arsenal task 1): world 22 gained four drops (sound wave, flame, missiles, stealth), so the drop list changed length and every rng pick moved; the flights differ in what they catch (kill 13, shipHit 6; the clear tick is 7244).
// Re-taken again on purpose (2026-11-29, arsenal task 3): the sound wave now fires its arc when the flight catches it, so the clear kit's flight clears sooner and scores more (clear tick 7244 to 7179; the autopilot's first 60 s did not move).
// Re-taken again on purpose (2026-11-29, arsenal task 4): the flame thrower now burns when the flight catches it and fires no bolt meanwhile, so the clear kit's flight differs (clear tick 7179 to 7250, score 72370 to 64570; the autopilot's first 60 s did not move).
// Re-taken again on purpose (2026-11-29, the arsenal's final review): the state hash now covers the arsenal on the ship (lock, meter, stealth, super, decoy), so every hash moved, and the pacing gate now counts the calm through each lantern's window, so Leg 1 gained a turret in view at its first lantern.
// Re-taken again on purpose (2026-12-01, the four guns): world 22's drop list gained chain lightning, ricochet, the boomerang and the drones, each GUN_WEIGHT times, so every rng pick of a drop moved, and the flights catch and fire different guns (Legs 4 and 5 also each gained a crossing kite near their first lantern, for the pacing gate). Re-taken once more the same day: the boomerang and the thorns and motes trophies were cut, world 22's kills drop COURSE_DROP times as often and its hedges and Flocks drop a random pickup, so the drops and the runs moved; for the pacing gate Legs 3 and 4 gained crossing kites and Legs 1, 2, 5 and 6 turrets.
// Re-taken once more (2026-12-01, the owner: "the lightning is not really different"): the chain lightning forks from anything it hits to up to four enemies, air craft and turrets, so the flights that catch it kill more and sooner (Leg 2's crossing kite came 50 px earlier for the pacing gate).
const LEG_1_FINGERPRINT = {fold: 1831280718, end: '3600:4350:7d3ccc35b7aa013a', pickup: 3, power: 4, kill: 18, shipHit: 4, fire: 438};
const LEG_1_CLEAR = {state: 'cleared', tick: 7028, score: 99170, hash: '7028:99170:e0a2c04308275b73'};

test('w22-1 plays out exactly as it did before Leg 2, flown by the autopilot', () => {
  assert.deepEqual(fingerprint('w22-1'), LEG_1_FINGERPRINT);
});

test('w22-1 clears exactly as it did before Leg 2, flown by the clear kit: the same tick, score and state', () => {
  const { world } = flyCourse(levelById('w22-1'));
  assert.deepEqual({ state: world.state, tick: world.tick, score: world.score, hash: stateHash(world) }, LEG_1_CLEAR);
});
