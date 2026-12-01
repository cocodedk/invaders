import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOURNEY } from '../../src/core/levels-8.js';
import { LEVELS, WORLDS, levelById, reelName } from '../../src/core/levels.js';
import { difficulty } from '../../src/core/difficulty.js';
import { INTRO, HEIGHT } from '../../src/core/kinds.js';
import { hpFor, END_RUN, RESPAWN_SAFE, SPAWN_Y, LINE_STEP } from '../../src/core/course-kinds.js';
import { RESPAWN_Y } from '../../src/core/course-check.js';
import { stopAt, GATE_DY_MAX } from '../../src/core/course-hold.js';
import { GATE_ROPE_SHARE, CAIRN_STEP, CAIRN_GATES, cairnRow } from '../../src/core/levels-8-highlands.js';
import { GUST_V_MAX } from '../../src/core/course-gust.js';
import { TRAIN_N, TRAIN_VY } from '../../src/core/course-train.js';
import { RUN_R, RUN_DMG } from '../../src/core/course-run.js';
import { GROUND_R } from '../../src/core/course-ground.js';
import { LAND_HIGHLANDS } from '../../src/core/levels-8-kit.js';
import { parOf } from '../../src/core/pars.js';
import { unfair } from './course-fair-kit.js';
import { trains, alone, gusts, TRAIN_STAY } from './course-fair-highlands.js';
import { LONE_GAP } from './course-fair-flats.js';
import { flyCourse, CLEAR_PARS } from './course-clear-kit.js';
import { FAIR_COURSE } from './course-kit.js';

// World 22's Leg 4 (the Kite Highlands), proven on its own as levels-8-flats.test.js proves Leg 3: its shape (starts with the seed, the line and the
// lasso, two lanterns, the first granting the brush, trains, gust lanes, an end hold), the data rules (the three of course-fair-highlands.js included,
// each shown to catch what it names), the Cairn Line's gates against a rope, and a clear. The data is read through LEVELS.
const WORLD = WORLDS.length;
const leg = levelById('w22-4');
const three = levelById('w22-3');
const kinds = (kind) => leg.course.spawns.filter((e) => e.kind === kind);
const trainEntries = (spawns) => spawns.filter((e) => e.kind === 'air' && e.path === 'train');
const hold = () => leg.course.spawns.at(-1);
const withSpawns = (spawns, extra = {}) => ({ ...FAIR_COURSE, spawns, ...extra });
const GATE = { x: 960, dy: 0, hp: 1 };
const TRAIN = (at) => ({ kind: 'air', at, role: 'u', path: 'train', x: 960, pattern: 'aimed' });
const HOLD = (at, flights = []) => ({ kind: 'hold', at, period: 5, flights, targets: [GATE] });

test('levels-8.js has at least four legs and the fourth is w22-4: a course named Leg 4, free flight, after Leg 3, with its own seed', () => {
  assert.ok(JOURNEY[0].length >= 4);
  assert.equal(leg.world, WORLD);
  assert.equal(leg.index, 4);
  assert.equal(leg.course, JOURNEY[0][3].course);
  assert.equal(leg.free, true);
  assert.ok(!('waves' in leg) && !('boss' in leg));
  assert.equal(reelName(leg), 'Leg 4');
  assert.equal(LEVELS[LEVELS.indexOf(three) + 1], leg, 'it follows Leg 3');
  assert.ok(parOf(leg) > 0);
  assert.ok(LEVELS.filter((l) => l !== leg).every((l) => l.seed !== leg.seed), 'its seed is its own');
});

test('Leg 4 starts with the seed, the line and the lasso, its first lantern grants the brush and the second nothing, on the Highlands, and it ends on its hold', () => {
  assert.deepEqual(leg.course.starts, ['seed', 'line', 'lasso']);
  assert.equal(leg.course.land, LAND_HIGHLANDS);
  assert.equal(kinds('checkpoint').length, 2);
  assert.equal(kinds('checkpoint')[0].grants, 'brush');
  assert.equal(kinds('checkpoint')[1].grants, null);
  assert.equal(hold(), kinds('hold').at(-1));
  assert.equal(leg.course.length, stopAt(hold()) + END_RUN);
});

test('Leg 4 is about two minutes at a faster scroll than Leg 3, and its difficulty is above Leg 3\'s and at most 1', () => {
  assert.ok(leg.course.speed > three.course.speed);
  const [secs, secs3] = [leg.course.length / leg.course.speed, three.course.length / three.course.speed];
  assert.ok(Math.abs(secs - secs3) <= 30, `${secs.toFixed(0)} s of scroll`);
  assert.ok(difficulty(WORLD, 4) > difficulty(WORLD, 3) && difficulty(WORLD, 4) <= 1);
  assert.equal(leg.d, difficulty(WORLD, 4));
});

test('Leg 4 breaks no data rule', () => {
  assert.deepEqual(unfair(leg), []);
});

test('Leg 4 has trains, one before the brush is granted, gust lanes of both directions, and no train or flock in its hold\'s flights', () => {
  const [first] = trainEntries(leg.course.spawns);
  assert.ok(trainEntries(leg.course.spawns).length >= 5);
  assert.ok(first.at < kinds('checkpoint')[0].at, 'one train before lantern 1');
  assert.ok(leg.course.gusts.some(([, , v]) => v > 0) && leg.course.gusts.some(([, , v]) => v < 0));
  assert.ok(hold().flights.every((f) => f.path !== 'train' && f.path !== 'flock'));
  assert.ok(kinds('stone').length >= 6 && kinds('shard').length >= 6);
});

test('the Cairn Line is gates all as tough as BREAK_SECS says, within reach, and a straight rope along its row washes each once, for about GATE_ROPE_SHARE of its hp', () => {
  const { targets } = hold();
  assert.ok(targets.length >= 4 && targets.every((t) => t.hp === hpFor('gate') && t.dy >= 0 && t.dy <= GATE_DY_MAX));
  const [line, reach] = [targets.map((t) => ({ x: t.x, y: -t.dy })), RUN_R + GROUND_R];
  assert.ok(line.every((p, i) => i === 0 || p.x - line[i - 1].x === CAIRN_STEP));
  const [from, to] = [cairnRow(0), cairnRow(CAIRN_GATES - 1)]; // the rope runs along the row's line, cut into segments of LINE_STEP
  const slope = -(to.dy - from.dy) / (to.x - from.x);
  const dx = LINE_STEP / Math.hypot(1, slope);
  const rope = (phase) => line.map((p) => {
    const hit = Array.from({ length: 200 }, (_, k) => from.x - 100 * dx + phase + k * dx).map((x) => ({ x, y: -from.dy + slope * (x - from.x) }))
      .filter((q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 <= reach ** 2).length;
    return hit > 0 ? RUN_DMG / hpFor('gate') : 0; // a wash takes RUN_DMG once per WET_SECS, however many segments are in reach
  });
  for (const phase of [0, 4, 8, 12]) {
    const shares = rope(phase);
    assert.ok(shares.every((s) => s >= GATE_ROPE_SHARE * 0.75 && s <= GATE_ROPE_SHARE * 1.5), `phase ${phase}: ${shares}`);
  }
});

test('a train still on the screen when a hold starts, or a train in its flights, is caught by the train rule, and one that has left is not', () => {
  const stop = stopAt({ at: 10000 });
  const gone = stop - FAIR_COURSE.speed * TRAIN_STAY;
  assert.equal(trains(withSpawns([TRAIN(stop - 100), HOLD(10000)])).length, 1);
  assert.deepEqual(trains(withSpawns([TRAIN(gone - 1), HOLD(10000)])), []);
  assert.equal(trains(withSpawns([HOLD(10000, [{ t: 1, role: 'u', path: 'train', x: 960, pattern: 'aimed' }])])).length, 1);
  assert.ok(TRAIN_STAY > ((HEIGHT - 0) / TRAIN_VY) && TRAIN_N > 1);
});

test('the first train and the first after the brush come alone: a spawn within LONE_GAP of one is caught by the alone rule, a lantern is not', () => {
  assert.deepEqual(alone(leg.course), []);
  assert.deepEqual(alone(three.course), [], 'a leg without trains has nothing to check');
  const lamp = (at, grants) => ({ kind: 'checkpoint', at, x: 960, grants });
  const base = [TRAIN(3000), lamp(6000, 'brush'), TRAIN(9000)];
  assert.deepEqual(alone(withSpawns(base)), []);
  const near = (at) => ({ kind: 'turret', at, x: 500, hp: 1 });
  assert.match(alone(withSpawns([...base, near(3000 + LONE_GAP - 1)].sort((a, b) => a.at - b.at)))[0], /^alone: /);
  assert.match(alone(withSpawns([...base, near(9000 - LONE_GAP + 1)].sort((a, b) => a.at - b.at)))[0], /^alone: /);
  assert.deepEqual(alone(withSpawns([...base, near(9000 + LONE_GAP)].sort((a, b) => a.at - b.at))), []);
  const rock = (at) => ({ kind: 'stone', at, x: 500 });
  assert.deepEqual(alone(withSpawns([...base, rock(3000 + 1)].sort((a, b) => a.at - b.at))), [], 'a stone is harmless: it may stand in the window');
});

test('a gust lane over a hold\'s stop, in a lantern\'s quiet stretch, or faster than GUST_V_MAX is caught by the gust rule', () => {
  const lamp = { kind: 'checkpoint', at: 5000, x: 960, grants: null };
  const near = RESPAWN_Y - SPAWN_Y + FAIR_COURSE.speed * RESPAWN_SAFE; // the quiet stretch (at, at + near]
  const mk = (lanes) => withSpawns([lamp, HOLD(20000)], { gusts: lanes });
  assert.deepEqual(gusts(mk([[5000 + near, 800, 100], [8000, 800, -GUST_V_MAX]])), []);
  assert.equal(gusts(mk([[5000 + near - 1, 800, 100]])).length, 1);
  assert.equal(gusts(mk([[5000 - 800 + 1, 800, 100]])).length, 1);
  assert.deepEqual(gusts(mk([[5000 - 800, 800, 100]])), [], 'a lane that ends at the lantern is clear of its stretch');
  assert.equal(gusts(mk([[8000, 800, GUST_V_MAX + 1]])).length, 1);
  assert.equal(gusts(mk([[stopAt({ at: 20000 }) - 500, 800, 100]])).length, 1);
  assert.deepEqual(gusts(withSpawns([lamp])), [], 'a course without gusts has nothing to check');
});

test('Leg 4 can be cleared: a steered, unhittable flight reaches the end of its hold within its pars', () => {
  const { world, held } = flyCourse(leg);
  assert.equal(world.state, 'cleared');
  assert.ok(held, 'the scroll stopped at the hold');
  assert.ok(world.t - INTRO <= CLEAR_PARS * parOf(leg), `cleared at ${world.t.toFixed(1)} s`);
});

// A swallowed entry once slipped through; re-take this number from `levelById('w22-4').course.spawns.length` when the course data is changed on purpose.
test('Leg 4 keeps every spawn it was authored with', () => {
  assert.equal(leg.course.spawns.length, 141); // 139, and the crossing kites before the first lantern and at 10100 (the four guns and their doubled drops, 2026-12-01)
});
