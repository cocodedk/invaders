import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOURNEY } from '../../src/core/levels-8.js';
import { LEVELS, WORLDS, levelById, reelName } from '../../src/core/levels.js';
import { difficulty } from '../../src/core/difficulty.js';
import { INTRO, HEIGHT, WIDTH } from '../../src/core/kinds.js';
import { hpFor, END_RUN, RESPAWN_SAFE, SPAWN_Y, BAND_MIN } from '../../src/core/course-kinds.js';
import { stopAt, GATE_DY_MAX } from '../../src/core/course-hold.js';
import { CRANE_L } from '../../src/core/course-crane.js';
import { LAND_HARBOUR } from '../../src/core/levels-8-kit.js';
import { parOf } from '../../src/core/pars.js';
import { unfair } from './course-fair-kit.js';
import { dragons, fresh, cranes, DRAGON_STAY, CRANE_STAY } from './course-fair-harbour.js';
import { LONE_GAP, RING_R } from './course-fair-flats.js';
import { flyCourse, CLEAR_PARS } from './course-clear-kit.js';
import { FAIR_COURSE } from './course-kit.js';

// World 22's Leg 5 (the Harbour of Bells), proven on its own as levels-8-highlands.test.js proves Leg 4: its shape (the four first abilities, two
// lanterns, the first granting the voice, dragons, cranes, an end hold with an elder), the data rules (the three of course-fair-harbour.js, each
// shown to catch what it names), and a clear. The data is read through LEVELS.
const WORLD = WORLDS.length;
const leg = levelById('w22-5');
const four = levelById('w22-4');
const kinds = (kind) => leg.course.spawns.filter((e) => e.kind === kind);
const dragonEntries = (spawns) => spawns.filter((e) => e.kind === 'air' && e.path === 'dragon');
const hold = () => leg.course.spawns.at(-1);
const withSpawns = (spawns, extra = {}) => ({ ...FAIR_COURSE, spawns, ...extra });
const GATE = { x: 960, dy: 0, hp: 1 };
const DRAGON = (at) => ({ kind: 'air', at, role: 'u', path: 'dragon', x: 960, pattern: 'heavy' });
const CRANE = (at, x = 80, side = -1) => ({ kind: 'crane', at, x, side, hp: 1 });
const HOLD = (at, flights = []) => ({ kind: 'hold', at, period: 5, flights, targets: [GATE] });
const lamp = (at, grants) => ({ kind: 'checkpoint', at, x: 960, grants });
const near = (at) => ({ kind: 'turret', at, x: 500, hp: 1 });
const byAt = (list) => list.sort((a, b) => a.at - b.at);

test('levels-8.js has at least five legs and the fifth is w22-5: a course named Leg 5, free flight, after Leg 4, with its own seed', () => {
  assert.ok(JOURNEY[0].length >= 5);
  assert.equal(leg.world, WORLD);
  assert.equal(leg.index, 5);
  assert.equal(leg.course, JOURNEY[0][4].course);
  assert.equal(leg.free, true);
  assert.ok(!('waves' in leg) && !('boss' in leg));
  assert.equal(reelName(leg), 'Leg 5');
  assert.equal(LEVELS[LEVELS.indexOf(four) + 1], leg, 'it follows Leg 4');
  assert.ok(parOf(leg) > 0);
  assert.ok(LEVELS.filter((l) => l !== leg).every((l) => l.seed !== leg.seed), 'its seed is its own');
});

test('Leg 5 starts with the seed, the line, the lasso and the brush, its first lantern grants the voice and the second nothing, on the Harbour, and it ends on its hold with an elder', () => {
  assert.deepEqual(leg.course.starts, ['seed', 'line', 'lasso', 'brush']);
  assert.equal(leg.course.land, LAND_HARBOUR);
  assert.equal(kinds('checkpoint').length, 2);
  assert.equal(kinds('checkpoint')[0].grants, 'voice');
  assert.equal(kinds('checkpoint')[1].grants, null);
  assert.equal(hold(), kinds('hold').at(-1));
  assert.equal(hold().elder, true);
  assert.equal(leg.course.length, stopAt(hold()) + END_RUN);
});

test('Leg 5 is about two minutes at the scroll speed of Leg 4, and its difficulty is above Leg 4\'s', () => {
  assert.ok(leg.course.speed >= four.course.speed);
  const [secs, secs4] = [leg.course.length / leg.course.speed, four.course.length / four.course.speed];
  assert.ok(Math.abs(secs - secs4) <= 30, `${secs.toFixed(0)} s of scroll`);
  assert.ok(difficulty(WORLD, 5) > difficulty(WORLD, 4));
  assert.equal(leg.d, difficulty(WORLD, 5));
});

test('Leg 5 breaks no data rule', () => {
  assert.deepEqual(unfair(leg), []);
});

test('Leg 5 has dragons, one before the voice is granted, cranes on both quays, a Flock, a Train and Smudges, and no dragon, train or flock in its hold\'s flights', () => {
  const list = dragonEntries(leg.course.spawns);
  assert.ok(list.length >= 6);
  assert.ok(list[0].at < kinds('checkpoint')[0].at, 'one dragon before lantern 1');
  assert.ok(list.some((d) => d.at > kinds('checkpoint')[0].at), 'and dragons after it');
  assert.ok(new Set(kinds('crane').map((c) => c.side)).size === 2 && kinds('crane').length >= 4);
  const flights = hold().flights;
  assert.ok(flights.length > 0 && flights.every((f) => !['dragon', 'train', 'flock'].includes(f.path)));
  assert.ok(leg.course.spawns.some((e) => e.path === 'flock') && leg.course.spawns.some((e) => e.path === 'train') && leg.course.spawns.some((e) => e.path === 'hang'));
  assert.ok(leg.course.gusts.length > 0);
});

test('the Bell Mole is three belfries as tough as BREAK_SECS says, on the screen when the scroll stops, with no three inside one loop', () => {
  const { targets } = hold();
  assert.equal(targets.length, 3);
  assert.ok(targets.every((t) => t.hp === hpFor('gate') && t.dy >= 0 && t.dy <= GATE_DY_MAX));
  const [a, b, c] = targets.map((t) => ({ x: t.x, y: -t.dy }));
  assert.ok(Math.hypot(a.x - c.x, a.y - c.y) / 2 > RING_R, 'the widest pair is wider than the loop a full line closes');
  assert.ok(b.x > a.x && c.x > b.x);
});

test('a dragon still on the screen when a hold starts, or a dragon in its flights, is caught by the dragon rule, and one that has left is not', () => {
  const stop = stopAt({ at: 10000 });
  const gone = stop - FAIR_COURSE.speed * DRAGON_STAY;
  assert.equal(dragons(withSpawns([DRAGON(stop - 100), HOLD(10000)])).length, 1);
  assert.deepEqual(dragons(withSpawns([DRAGON(gone - 1), HOLD(10000)])), []);
  assert.equal(dragons(withSpawns([HOLD(10000, [{ t: 1, role: 'u', path: 'dragon', x: 960, pattern: 'heavy' }])])).length, 1);
  assert.deepEqual(dragons(withSpawns([DRAGON(100)])), [], 'a course without a hold has nothing to check');
});

test('the first dragon and the first after the lantern that grants the voice come alone: a spawn within LONE_GAP of one is caught by the fresh rule, a lantern is not, a Flock after the second is not', () => {
  assert.deepEqual(fresh(leg.course), []);
  assert.deepEqual(fresh(four.course), [], 'a leg without dragons has nothing to check');
  const base = [DRAGON(3000), lamp(6000, 'voice'), DRAGON(9000)];
  assert.deepEqual(fresh(withSpawns(base)), []);
  assert.match(fresh(withSpawns(byAt([...base, near(3000 + LONE_GAP - 1)])))[0], /^fresh: /);
  assert.match(fresh(withSpawns(byAt([...base, near(9000 - LONE_GAP + 1)])))[0], /^fresh: /);
  assert.deepEqual(fresh(withSpawns(byAt([...base, near(9000 + LONE_GAP)]))), []);
  const flock = { kind: 'air', at: 9300, role: 'g', path: 'flock', x: 1500, pattern: 'aimed' };
  assert.deepEqual(fresh(withSpawns(byAt([...base, flock]))), [], 'the second may have a Flock');
  assert.equal(fresh(withSpawns(byAt([...base, { ...flock, at: 3300 }]))).length, 1, 'the first may not');
});

test('a crane in rock, on no quay, in a hold\'s view, or leaving under BAND_MIN open is caught by the crane rule, and a clear one is not', () => {
  const walls = (left, right) => ({ walls: [[0, left, right]] });
  const open = (spawns) => withSpawns(spawns, walls(0, WIDTH));
  assert.deepEqual(cranes(open([CRANE(5000), CRANE(5000, 1840, 1)])), []);
  assert.equal(cranes(open([CRANE(5000, 80, 0)])).length, 1);
  assert.equal(cranes(open([CRANE(5000, 10)])).length, 1, 'its disc is in the wall');
  const stop = stopAt({ at: 20000 });
  assert.equal(cranes(open([CRANE(stop - CRANE_STAY + 1), HOLD(20000)])).length, 1);
  assert.deepEqual(cranes(open([CRANE(stop - CRANE_STAY), HOLD(20000)])), []);
  const tight = 1840 - CRANE_L - BAND_MIN; // how far the left wall may close in before the crane on the right (at x 1840) leaves less than BAND_MIN
  assert.deepEqual(cranes(withSpawns([CRANE(5000, 1840, 1)], walls(tight, WIDTH))), []);
  assert.equal(cranes(withSpawns([CRANE(5000, 1840, 1)], walls(tight + 1, WIDTH)))[0].startsWith('crane: under'), true);
  assert.ok(CRANE_STAY > HEIGHT - SPAWN_Y && RESPAWN_SAFE > 0);
});

test('Leg 5 can be cleared: a steered, unhittable flight reaches the end of its hold within its pars, the elder dragon by the gun', () => {
  const { world, held } = flyCourse(leg);
  assert.equal(world.state, 'cleared');
  assert.ok(held, 'the scroll stopped at the hold');
  assert.ok(world.t - INTRO <= CLEAR_PARS * parOf(leg), `cleared at ${world.t.toFixed(1)} s`);
});

// A swallowed entry once slipped through; re-take this number from `levelById('w22-5').course.spawns.length` when the course data is changed on purpose.
test('Leg 5 keeps every spawn it was authored with', () => {
  assert.equal(leg.course.spawns.length, 88); // 85, the crossing kite after the first lantern and the turret at 16550 (the guns and more drops, 2026-12-01), the turret at 4700 (eight kites, 2026-12-02)
});
