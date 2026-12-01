import { ON_LINE } from './course-lively-kit.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOURNEY } from '../../src/core/levels-8.js';
import { LEVELS, WORLDS, levelById, reelName } from '../../src/core/levels.js';
import { difficulty } from '../../src/core/difficulty.js';
import { INTRO, WIDTH } from '../../src/core/kinds.js';
import { hpFor, END_RUN, STACK } from '../../src/core/course-kinds.js';
import { stopAt, GATE_DY_MAX, ELDER_PHOENIX_DY_MAX } from '../../src/core/course-hold.js';
import { STACK_W, STACK_H, PLUME_R } from '../../src/core/course-stack.js';
import { LIGHT } from '../../src/core/course-kindle.js';
import { LAND_KILNS } from '../../src/core/levels-8-kit.js';
import { parOf } from '../../src/core/pars.js';
import { unfair } from './course-fair-kit.js';
import { phoenixes, bird, stacks, PHOENIX_STAY } from './course-fair-kilns.js';
import { LONE_GAP, RING_R } from './course-fair-flats.js';
import { flyCourse, CLEAR_PARS } from './course-clear-kit.js';
import { FAIR_COURSE } from './course-kit.js';

// World 22's Leg 6 (the Kiln Downs), proven on its own as levels-8-harbour.test.js proves Leg 5: its shape (five first abilities, two lanterns, the
// first granting the light, phoenixes, stacks, an end hold with an elder phoenix), the data rules (the three of course-fair-kilns.js, each shown to
// catch what it names), and a clear. The data is read through LEVELS.
const WORLD = WORLDS.length;
const leg = levelById('w22-6');
const five = levelById('w22-5');
const kinds = (kind) => leg.course.spawns.filter((e) => e.kind === kind);
const birdEntries = (spawns) => spawns.filter((e) => e.kind === 'air' && e.path === 'phoenix');
const hold = () => leg.course.spawns.at(-1);
const withSpawns = (spawns, extra = {}) => ({ ...FAIR_COURSE, spawns, ...extra });
const GATE = { x: 960, dy: 0, hp: 1 };
const BIRD = (at) => ({ kind: 'air', at, role: 'a', path: 'phoenix', x: 960, pattern: 'rain' });
const STACKED = (at, x) => ({ kind: STACK, at, x, w: STACK_W, h: STACK_H });
const HOLD = (at, flights = []) => ({ kind: 'hold', at, period: 5, flights, targets: [GATE] });
const lamp = (at, grants) => ({ kind: 'checkpoint', at, x: 960, grants });
const near = (at) => ({ kind: 'turret', at, x: 500, hp: 1 });
const byAt = (list) => list.sort((a, b) => a.at - b.at);

test('levels-8.js has six legs and the sixth is w22-6: a course named Leg 6, free flight, after Leg 5, with its own seed', () => {
  assert.ok(JOURNEY[0].length >= 6);
  assert.equal(leg.world, WORLD);
  assert.equal(leg.index, 6);
  assert.equal(leg.course, JOURNEY[0][5].course);
  assert.equal(leg.free, true);
  assert.ok(!('waves' in leg) && !('boss' in leg));
  assert.equal(reelName(leg), 'Leg 6');
  assert.equal(LEVELS[LEVELS.indexOf(five) + 1], leg, 'it follows Leg 5');
  assert.ok(parOf(leg) > 0);
  assert.ok(LEVELS.filter((l) => l !== leg).every((l) => l.seed !== leg.seed), 'its seed is its own');
});

test('Leg 6 starts with the five abilities, its first lantern grants the light and the second nothing, on the Kilns, and it ends on its hold with an elder phoenix', () => {
  assert.deepEqual(leg.course.starts, ['seed', 'line', 'lasso', 'brush', 'voice']);
  assert.equal(leg.course.land, LAND_KILNS);
  assert.equal(kinds('checkpoint').length, 2);
  assert.equal(kinds('checkpoint')[0].grants, LIGHT);
  assert.equal(kinds('checkpoint')[1].grants, null);
  assert.equal(hold(), kinds('hold').at(-1));
  assert.equal(hold().elder, 'phoenix');
  assert.equal(leg.course.length, stopAt(hold()) + END_RUN);
});

test('Leg 6 is about two minutes at the scroll speed of Leg 5, and its difficulty is above Leg 5\'s', () => {
  assert.ok(leg.course.speed >= five.course.speed);
  const [secs, secs5] = [leg.course.length / leg.course.speed, five.course.length / five.course.speed];
  assert.ok(Math.abs(secs - secs5) <= 30, `${secs.toFixed(0)} s of scroll`);
  assert.ok(difficulty(WORLD, 6) > difficulty(WORLD, 5));
  assert.equal(leg.d, difficulty(WORLD, 6));
});

test('Leg 6 breaks no data rule', () => {
  assert.deepEqual(unfair(leg), []);
});

test('Leg 6 has phoenixes, one before the light is granted and more after it, stacks, a dragon, and no phoenix in its hold\'s flights', () => {
  const list = birdEntries(leg.course.spawns);
  assert.ok(list.length >= 6);
  assert.ok(list[0].at < kinds('checkpoint')[0].at, 'one phoenix before lantern 1');
  assert.ok(list.some((d) => d.at > kinds('checkpoint')[0].at), 'and phoenixes after it');
  assert.ok(list.some((d, i) => i > 0 && d.at - list[i - 1].at < LONE_GAP), 'two come at once');
  assert.ok(kinds(STACK).length >= 6);
  assert.ok(leg.course.spawns.some((e) => e.path === 'dragon'));
  const flights = hold().flights;
  assert.ok(flights.length > 0 && flights.every((f) => f.path !== 'phoenix'));
});

test('the Great Kiln is three fire-mouths as tough as BREAK_SECS says, the elder\'s orbit on the screen, with no three inside one loop', () => {
  const { targets } = hold();
  assert.equal(targets.length, 3);
  assert.ok(targets.every((t) => t.hp === hpFor('gate') && t.dy >= 0 && t.dy <= GATE_DY_MAX));
  assert.ok(targets.reduce((s, t) => s + t.dy, 0) / targets.length <= ELDER_PHOENIX_DY_MAX, 'the elder\'s highest part stays on the screen');
  const [a, b, c] = targets.map((t) => ({ x: t.x, y: -t.dy }));
  assert.ok(Math.hypot(a.x - c.x, a.y - c.y) / 2 > RING_R, 'the widest pair is wider than the loop a full line closes');
  assert.ok(b.x > a.x && c.x > b.x);
});

test('a phoenix still on the screen when a hold starts, or in its flights, is caught by the phoenix rule, and one that has left is not', () => {
  const stop = stopAt({ at: 10000 });
  const gone = stop - FAIR_COURSE.speed * PHOENIX_STAY;
  assert.equal(phoenixes(withSpawns([BIRD(stop - 100), HOLD(10000)])).length, 1);
  assert.deepEqual(phoenixes(withSpawns([BIRD(gone - 1), HOLD(10000)])), []);
  assert.equal(phoenixes(withSpawns([HOLD(10000, [{ t: 1, role: 'a', path: 'phoenix', x: 960, pattern: 'rain' }])])).length, 1);
  assert.deepEqual(phoenixes(withSpawns([BIRD(100)])), [], 'a course without a hold has nothing to check');
});

test('the first phoenix and the first after the lantern that grants the light come alone: a spawn within LONE_GAP of one is caught by the bird rule, a lantern is not', () => {
  assert.deepEqual(bird(leg.course), []);
  assert.deepEqual(bird(five.course), [], 'a leg without phoenixes has nothing to check');
  const base = [BIRD(3000), lamp(6000, LIGHT), BIRD(9000)];
  assert.deepEqual(bird(withSpawns(base)), []);
  assert.match(bird(withSpawns(byAt([...base, near(3000 + LONE_GAP - 1)])))[0], /^bird: /);
  assert.match(bird(withSpawns(byAt([...base, near(9000 - LONE_GAP + 1)])))[0], /^bird: /);
  assert.deepEqual(bird(withSpawns(byAt([...base, near(9000 + LONE_GAP)]))), []);
  assert.deepEqual(bird(withSpawns(byAt([...base, { kind: 'stone', at: 3000 + 50, x: 960 }]))), [], 'a stone is harmless: it may stand in the window');
  assert.deepEqual(bird(withSpawns(byAt([...base, BIRD(9000 + LONE_GAP), BIRD(9000 + LONE_GAP + 1)]))), [], 'the third and later may come together');
});

test('no phoenix or stack comes up in a lantern\'s quiet stretch: the quiet rule catches both', () => {
  const rules = (spawns) => unfair({ ...leg, course: withSpawns(spawns, { length: 20000 }) }).filter((v) => v.startsWith('quiet'));
  assert.deepEqual(rules([lamp(5000, null)]), []);
  assert.equal(rules([lamp(5000, null), BIRD(5000 + ON_LINE + 100)]).length, 1);
  assert.equal(rules([lamp(5000, null), STACKED(5000 + ON_LINE + 100, 960)]).length, 1);
});

test('stacks leave BAND_MIN open, and a plume never spans the band: a row of stacks whose plumes close it is caught, which their boxes alone would not', () => {
  assert.ok(2 * PLUME_R < 300 && PLUME_R > STACK_W / 2);
  const walls = { walls: [[0, 0, WIDTH]] };
  const row = (xs) => withSpawns(xs.map((x) => STACKED(5000, x)), walls);
  assert.deepEqual(stacks(row([300, 960, 1600])), []);
  const shut = [400, 800, 1200, 1600];
  assert.equal(stacks(row(shut))[0].startsWith('stack: under'), true);
  assert.deepEqual(stacks(withSpawns(shut.map((x) => STACKED(5000, x)).map((g) => ({ ...g, kind: 'pillar', w: STACK_W, h: STACK_H })), walls)), [], 'boxes alone leave the way');
});

test('Leg 6 can be cleared: a steered, unhittable flight reaches the end of its hold within its pars', () => {
  const { world, held } = flyCourse(leg);
  assert.equal(world.state, 'cleared');
  assert.ok(held, 'the scroll stopped at the hold');
  assert.ok(world.t - INTRO <= CLEAR_PARS * parOf(leg), `cleared at ${world.t.toFixed(1)} s`);
});

// A swallowed entry once slipped through; re-take this number from `levelById('w22-6').course.spawns.length` when the course data is changed on purpose.
test('Leg 6 keeps every spawn it was authored with', () => {
  assert.equal(leg.course.spawns.length, 85); // 84, and the turret at 6950 before the first lantern (the doubled drops, 2026-12-01)
});
