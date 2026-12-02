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
// Re-taken again on purpose on the owner's word (2026-11-29): the lantern's calm was cut to the respawn's own window, so flights fill the freed rows (three flights; kill 38 to 41; the clear tick stayed 7616).
// Re-taken again on purpose (2026-11-29, task 0b): the ground wakes green wherever an enemy dies, one more mark in course.marks per kill, and the marks count is in the state hash (only the fold, the end state and the hash moved; the tick, score and every count did not).
// Re-taken again on purpose (2026-11-29, arsenal task 1): world 22 gained four drops (sound wave, flame, missiles, stealth), so the drop list changed length and every rng pick moved; the flights differ in what they catch, and two spawns moved so the flight still shows an air craft or turret every 3 s (the 1300 swoop to 1500, the first dragon 5400 to 5360) (kill 42, shipHit 3; the clear tick is 7616).
// Re-taken again on purpose (2026-11-29, the arsenal's final review): the state hash now covers the arsenal on the ship (lock, meter, stealth, super, decoy), so every hash moved, and the pacing gate now counts the calm through each lantern's window, so Leg 5's first dragon came up 80 rows sooner.
// Re-taken again on purpose (2026-11-29, trophies task 1): a defeated Smudge, Flock, Kite Train, dragon, phoenix and the first piece of a hedge now drop a trophy instead of a random pickup (no rng draw), so the drops, and with them every flight, moved.
// Re-taken again on purpose (2026-11-29, trophies task 2): the curtain and the thorns now act when the flight catches them (bullets they break pay the cut score, thorns hurt what they touch), so the values they changed moved (the counts of kills, hits and fire hardly did).
// Re-taken again on purpose (2026-11-29, trophies task 3): the motes and the kites now act when the flight catches them, and Leg 5 gained one flight (an air craft at row 5950 after the first dragon, for the hunter's pacing), so the fold, the end state, the kills, the clear tick, the score and the hash moved.
// Re-taken again on purpose (2026-11-29, trophies task 4): the dragon's coil now breaks bullets and bites when the flight catches it, so the fold, the end state and the counts of pickups, kills, hits and shots moved; in the clear kit's flight its bites and breaks moved the score and the hash, not the clear tick.
// (Task 9's hedges in the hash moved nothing here: Leg 5 has no hedge.)
// Re-taken again on purpose (2026-12-01, the four guns): world 22's drop list gained chain lightning, ricochet, the boomerang and the drones, each GUN_WEIGHT times, so every rng pick of a drop moved, and the flights catch and fire different guns (Legs 4 and 5 also each gained a crossing kite near their first lantern, for the pacing gate). Re-taken once more the same day: the boomerang and the thorns and motes trophies were cut, world 22's kills drop COURSE_DROP times as often and its hedges and Flocks drop a random pickup, so the drops and the runs moved; for the pacing gate Legs 3 and 4 gained crossing kites and Legs 1, 2, 5 and 6 turrets.
// Re-taken once more (2026-12-01, the owner: "the lightning is not really different"): the chain lightning forks from anything it hits to up to four enemies, air craft and turrets, so the flights that catch it kill more and sooner (Leg 2's crossing kite came 50 px earlier for the pacing gate).
// Re-taken once more (2026-12-01, the owner: "now the fire must become devastating"): the flame reaches twice as far and twice as wide, burns three times as hot and leaves what it touched burning AFTERBURN_SECS, so the flights that catch it kill more and sooner.
// Re-taken once more (2026-12-02, the owner: "the kite powerup must have 8 kites"): the Kite Train's trophy flies KITE_N 8 kites instead of 2, each firing with the glider, so the flights that catch it kill more and sooner; for the pacing gate Leg 5 gained a turret at 4700, between the first bell crane and the first dragon.
const LEG_5_FINGERPRINT = {fold: -2063454277, end: '3600:28330:697b88f63206f6c1', pickup: 10, power: 8, kill: 35, shipHit: 2, fire: 423};
const LEG_5_CLEAR = {state: 'cleared', tick: 7391, score: 148830, hash: '7391:148830:bc05c77db1b05677'};

test('w22-5 plays out exactly as it did before Leg 6, flown by the autopilot', () => {
  assert.deepEqual(fingerprint('w22-5'), LEG_5_FINGERPRINT);
});

test('w22-5 clears exactly as it did before Leg 6, flown by the clear kit: the same tick, score and state', () => {
  const { world } = flyCourse(levelById('w22-5'));
  assert.deepEqual({ state: world.state, tick: world.tick, score: world.score, hash: stateHash(world) }, LEG_5_CLEAR);
});
