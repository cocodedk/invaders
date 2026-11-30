import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOURNEY } from '../../src/core/levels-8.js';
import { LEVELS, levelById, reelName } from '../../src/core/levels.js';
import { difficulty } from '../../src/core/difficulty.js';
import { NOVA, NOVA_WEIGHT, POWERS_22 } from '../../src/core/kinds.js';
import { END_RUN, SHARD, CRANE, STACK, THORN } from '../../src/core/course-kinds.js';
import { stopAt } from '../../src/core/course-hold.js';
import { isBirdHold } from '../../src/core/course-bird.js';
import { FINALE_PRIZE, LAND_VALLEY, LAND_WOOD, LAND_FLATS, LAND_HIGHLANDS, LAND_HARBOUR, LAND_KILNS, LAND_PAGE } from '../../src/core/levels-8-kit.js';
import { unfair } from './course-fair-kit.js';
import { page } from './course-fair-page.js';
import { stoneless, bareGround } from './course-lively-kit.js';

// World 22's Leg 7 (the Last Page): about six minutes in six stretches, each opened by a flyover of the Thirty-Feather Bird, no lantern, ending on the bird's
// hold. Its fairness is every leg's rules (course-fair-kit.js) and its own (course-fair-page.js); its clear is leg-7-clear.test.js, and its pacing (the flights
// of pacing and hunt) course-lively.test.js, where w22-7 is in LIVELY.
const leg = levelById('w22-7');
const six = levelById('w22-6');
const { speed, length, spawns, flyovers, lands, gusts } = leg.course;
const hold = spawns.at(-1);
const MINUTES_6 = 360; // s: the leg's length, as the spec asks
const LENGTH_SLACK = 30; // s either way
const [SPEED_MIN, SPEED_MAX] = [250, 260]; // px/s: about 250, as the spec asks
const STRETCHES = 6;
// What each stretch brings back first: an air path or a ground kind, by stretch.
const NEW = [['turret', THORN], ['flock', SHARD], ['train'], ['dragon', CRANE], ['phoenix', STACK]];
const is = (e, name) => e.kind === name || (e.kind === 'air' && e.path === name);
const edges = [...flyovers.map(([at]) => at), hold.at]; // a stretch runs from its flyover to the next, the last to the hold
const inStretch = (i) => spawns.filter((e) => e !== hold && e.at >= edges[i] && e.at < edges[i + 1]);

test('levels-8.js has seven legs and the seventh is w22-7: a course named Leg 7, free flight, after Leg 6, with its own seed', () => {
  assert.equal(JOURNEY[0].length, 7);
  assert.equal(leg.course, JOURNEY[0][6].course);
  assert.equal(leg.free, true);
  assert.equal(reelName(leg), 'Leg 7');
  assert.equal(LEVELS[LEVELS.indexOf(six) + 1], leg, 'it follows Leg 6');
  assert.ok(LEVELS.filter((l) => l !== leg).every((l) => l.seed !== leg.seed), 'its seed is its own');
  assert.equal(LEVELS.length, 112);
});

test('Leg 7 starts with all six abilities, has no lantern, drops the nova and pays the finale prize', () => {
  assert.deepEqual(leg.course.starts, ['seed', 'line', 'lasso', 'brush', 'voice', 'light']);
  assert.ok(spawns.every((e) => e.kind !== 'checkpoint'));
  assert.deepEqual(leg.course.powers, [...POWERS_22, ...Array(NOVA_WEIGHT).fill(NOVA)]);
  assert.equal(leg.course.prize, FINALE_PRIZE);
});

test('Leg 7 is harder than Leg 6, scrolls faster, at about 250 px/s for about six minutes', () => {
  assert.ok(difficulty(22, 7) > difficulty(22, 6));
  assert.equal(leg.d, difficulty(22, 7));
  assert.ok(speed > six.course.speed && speed >= SPEED_MIN && speed <= SPEED_MAX, `${speed} px/s`);
  assert.ok(Math.abs(length / speed - MINUTES_6) <= LENGTH_SLACK, `${(length / speed).toFixed(0)} s of scroll`);
});

test('Leg 7 ends on the bird\'s hold: no gate, a Smudge, a Flock, a Kite Train, a dragon and a phoenix in turn', () => {
  assert.ok(isBirdHold(hold));
  assert.deepEqual(hold.targets, []);
  assert.equal(length, stopAt(hold) + END_RUN);
  assert.deepEqual(hold.flights.map((f) => f.path), ['hang', 'flock', 'train', 'dragon', 'phoenix']);
  assert.ok(hold.flights.every((f, i) => i === 0 || f.t > hold.flights[i - 1].t));
});

test('six stretches, each opened by a flyover, on the lands of the legs they bring back, the sixth and the hold on the Last Page', () => {
  assert.equal(flyovers.length, STRETCHES);
  assert.deepEqual(lands.map(([, id]) => id), [LAND_VALLEY, LAND_WOOD, LAND_FLATS, LAND_HIGHLANDS, LAND_HARBOUR, LAND_KILNS, LAND_PAGE]);
  assert.ok(lands.at(-1)[0] <= edges[STRETCHES - 1], 'the sixth stretch is on the page');
  assert.deepEqual(page(leg.course), []);
});

test('each stretch\'s Hush and ground come first after its flyover, and stretch 3 has gust lanes', () => {
  NEW.forEach((names, i) => {
    for (const name of names) {
      const first = spawns.find((e) => is(e, name));
      assert.ok(first && first.at >= edges[i] && first.at < edges[i + 1], `${name} first in stretch ${i + 1}`);
    }
  });
  assert.ok(gusts.some(([at]) => at >= edges[2] && at < edges[3]), 'a gust lane in stretch 3');
});

test('stretch 6, everything at once, holds the most spawns', () => {
  const counts = Array.from({ length: STRETCHES }, (_, i) => inStretch(i).length);
  assert.equal(Math.max(...counts), counts[STRETCHES - 1], counts.join(' '));
});

test('Leg 7 breaks no data rule and keeps the stones and the ground of the pacing rules', () => {
  assert.deepEqual(unfair(leg), []);
  assert.deepEqual(stoneless(leg), []);
  assert.deepEqual(bareGround(leg), []);
});

// A swallowed entry once slipped through; re-take this number from `levelById('w22-7').course.spawns.length` when the course data is changed on purpose.
test('Leg 7 keeps every spawn it was authored with', () => {
  assert.equal(spawns.length, 777);
});
