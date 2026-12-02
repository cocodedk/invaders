import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint } from './fingerprint-kit.js';
import { flyCourse } from './course-clear-kit.js';
import { levelById } from '../../src/core/levels.js';
import { stateHash } from '../../src/core/state-hash.js';

// World 22's Leg 5 (the Harbour of Bells: your voice, the Margin Dragons, bell cranes, the elder hold) adds to the course core behind its own
// level's data, the 'voice' ability, the 'dragon' path, the 'crane' kind and a hold's elder: none of it may touch Leg 4 (`w22-4`). These are
// Leg 4 as it played on commit 21cde7c, the last before any of that core changed, pinned two ways, as in leg-3-unchanged.test.js:
//   - the autopilot's fingerprint for up to 60 s (its pilot is mortal), and
//   - the clear kit's flight: when it clears, its tick, its score and the state hash.
// They are data measured from play and have no script: to re-take them, run fingerprint('w22-4') and flyCourse(levelById('w22-4')) and write
// down what comes out. Re-take them only on purpose: if a change to the course core moves them, it leaked into Leg 4.
// Re-taken on purpose for the pacing design (2026-11-29): Leg 4's data gained stones at its start and lanterns and in its bare ground (harmless, shootable
// ground objects that fill the quiet and bare stretches), so the fold, the end state, the score and the hash moved (before: kill 58, shipHit 0; after: kill 58,
// shipHit 0; the clear tick is the same, 7627). Re-taken again the same day, when the final review's rule (no live air craft in view) added one turret before its lantern.
// Re-taken again on purpose on the owner's word (2026-11-29): the lantern's calm was cut to the respawn's own window, so flights fill the freed rows (five flights; kill 58 to 63; the clear tick moved from 7627 to 7640).
// Re-taken again on purpose (2026-11-29, task 0b): the ground wakes green wherever an enemy dies, one more mark in course.marks per kill, and the marks count is in the state hash (only the fold, the end state and the hash moved; the tick, score and every count did not).
// Re-taken again on purpose (2026-11-29, arsenal task 1): world 22 gained four drops (sound wave, flame, missiles, stealth), so the drop list changed length and every rng pick moved; the flights differ in what they catch (kill 56, shipHit 1; the clear tick is 7654).
// Re-taken again on purpose (2026-11-29, arsenal task 1b): a power's clock now waits while nothing hostile is in view, so a caught power lasts longer in play; only the fold, the end state, the clear tick (7654 to 7645), the score and the hash moved (every count is the same).
// Re-taken again on purpose (2026-11-29, arsenal task 3): the sound wave now fires its arc when the flight catches it, so the autopilot's first 60 s differ (kill 56 to 66, pickup 5 to 9; the clear kit's flight did not move).
// Re-taken again on purpose (2026-11-29, arsenal task 4): the flame thrower now burns when the flight catches it and fires no bolt meanwhile, so both flights differ (autopilot: power 6 to 8, kill 66 to 53, shipHit 1 to 0, fire 354 to 405; clear kit: tick 7645 to 7640, score 168250 to 170120).
// Re-taken again on purpose (2026-11-29, the arsenal's final review): the state hash now covers the arsenal on the ship (lock, meter, stealth, super, decoy), so every hash moved, and the pacing gate now counts the calm through each lantern's window, so Leg 4 gained three turrets in view at its lanterns.
// Re-taken again on purpose (2026-11-29, trophies task 1): a defeated Smudge, Flock, Kite Train, dragon, phoenix and the first piece of a hedge now drop a trophy instead of a random pickup (no rng draw), so the drops, and with them every flight, moved.
// Re-taken again on purpose (2026-11-29, trophies task 2): the curtain and the thorns now act when the flight catches them (bullets they break pay the cut score, thorns hurt what they touch), so the values they changed moved (the counts of kills, hits and fire hardly did).
// Re-taken again on purpose (2026-11-29, trophies task 3): the Flock's motes and the Kite Train's kites now act when the flight catches them, so the fold, the end state, the kills and the shots moved (the clear kit catches none, so its clear did not).
// Re-taken again on purpose (2026-11-29, trophies task 8): flights for a fast shooter, one more swoop before the second lantern, so the clear kit's flight moved (tick 7627 to 7429, score 164800 to 208450); the autopilot's fold did not.
// Re-taken again on purpose (2026-11-29, trophies task 10): flights moved to half a screen after each new creature, the owner's halved alone time (Leg 4's data).
// Re-taken again on purpose (2026-12-01, the four guns): world 22's drop list gained chain lightning, ricochet, the boomerang and the drones, each GUN_WEIGHT times, so every rng pick of a drop moved, and the flights catch and fire different guns (Legs 4 and 5 also each gained a crossing kite near their first lantern, for the pacing gate). Re-taken once more the same day: the boomerang and the thorns and motes trophies were cut, world 22's kills drop COURSE_DROP times as often and its hedges and Flocks drop a random pickup, so the drops and the runs moved; for the pacing gate Legs 3 and 4 gained crossing kites and Legs 1, 2, 5 and 6 turrets.
// Re-taken once more (2026-12-01, the owner: "the lightning is not really different"): the chain lightning forks from anything it hits to up to four enemies, air craft and turrets, so the flights that catch it kill more and sooner (Leg 2's crossing kite came 50 px earlier for the pacing gate).
// Re-taken once more (2026-12-02, the owner: "the kite powerup must have 8 kites"): the Kite Train's trophy flies KITE_N 8 kites instead of 2, each firing with the glider, so the flights that catch it kill more and sooner (the clear kit catches none, so its clear did not move).
const LEG_4_FINGERPRINT = {fold: 1496264727, end: '3600:67350:907ad875109a910d', pickup: 11, power: 11, kill: 60, shipHit: 0, fire: 402};
const LEG_4_CLEAR = {state: 'cleared', tick: 7627, score: 200130, hash: '7627:200130:f1a479eb0c877548'};

test('w22-4 plays out exactly as it did before Leg 5, flown by the autopilot', () => {
  assert.deepEqual(fingerprint('w22-4'), LEG_4_FINGERPRINT);
});

test('w22-4 clears exactly as it did before Leg 5, flown by the clear kit: the same tick, score and state', () => {
  const { world } = flyCourse(levelById('w22-4'));
  assert.deepEqual({ state: world.state, tick: world.tick, score: world.score, hash: stateHash(world) }, LEG_4_CLEAR);
});
