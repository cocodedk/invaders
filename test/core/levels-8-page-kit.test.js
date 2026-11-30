import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WIDTH } from '../../src/core/kinds.js';
import { unfair } from './course-fair-kit.js';
import { page, landRows, flyovers } from './course-fair-page.js';
import { STRIP_SPAN } from '../../src/ui/course-land-valley.js';
import { courseLevel, hold, legLength, FAIR_COURSE } from './course-kit.js';
import * as kit from '../../src/core/levels-8-page-kit.js';
import { train } from '../../src/core/levels-8-kit.js';

// Leg 7's set-pieces (levels-8-page-kit.js) and the rules it keeps and relaxes (course-fair-page.js).

const ABILITIES = ['seed', 'line', 'lasso', 'brush', 'voice', 'light']; // Leg 7 begins with every ability
const MIDWAY = 2000; // open land past the start's quiet stretch
const FAR = 12000; // px of scroll from a piece to the hold: far enough for every creature of a piece to be gone when the hold stops
const PIECES = {
  smudgePair: () => kit.smudgePair(MIDWAY),
  hedgeRun: () => kit.hedgeRun(MIDWAY),
  flockRow: () => kit.flockRow(MIDWAY, 600, 1300),
  trainRun: () => kit.trainRun(MIDWAY, 700, 1200),
  gustRun: () => kit.gustRun(MIDWAY),
  craneQuay: () => kit.craneQuay(MIDWAY),
  dragonAt: () => kit.dragonAt(MIDWAY),
  stackRow: () => kit.stackRow(MIDWAY),
  phoenixAt: () => kit.phoenixAt(MIDWAY),
  turretPair: () => kit.turretPair(MIDWAY),
};
// The fair course's speed and gated hold, with the piece alone in open land (its own gorge and entries would sit within a piece's reach).
const courseWith = (entries) => {
  const end = hold({ ...FAIR_COURSE.spawns.at(-1), at: MIDWAY + FAR });
  return courseLevel({ speed: FAIR_COURSE.speed, starts: ABILITIES, walls: [[0, 0, WIDTH]], spawns: [...entries, end], length: legLength(end) });
};
const flightsOf = () => [
  { t: 1, role: 'a', path: 'phoenix', x: 600, pattern: 'rain' }, { t: 2, role: 'u', path: 'dragon', x: 900, pattern: 'heavy' },
  { t: 3, role: 'g', path: 'flock', x: 1200, pattern: 'aimed' }, { t: 4, role: 'u', path: 'train', x: 700, pattern: 'aimed' },
];
const holdWith = (o) => {
  const data = structuredClone(FAIR_COURSE);
  Object.assign(data.spawns.at(-1), o);
  return courseLevel(data);
};
const rulesOf = (level) => [...new Set(unfair(level).map((v) => v.split(':')[0]))].toSorted();

test('the kit has the ten set-pieces, and each placed alone in open land with the fair hold far ahead breaks no rule', () => {
  assert.equal(Object.keys(PIECES).length, 10);
  for (const [name, make] of Object.entries(PIECES)) {
    const entries = make();
    assert.ok(entries.length > 0 && entries.every((e) => e.at >= MIDWAY), name);
    assert.deepEqual(unfair(courseWith(entries)), [], name);
  }
});

test('a bird hold whose flights are a phoenix, a dragon, a flock and a train breaks no rule, with no gate', () => {
  assert.deepEqual(unfair(holdWith({ elder: 'bird', targets: [], flights: flightsOf() })), []);
});

test('the same flights on a gated hold still fail, and a gated hold with no targets still fails target', () => {
  assert.deepEqual(rulesOf(holdWith({ flights: flightsOf() })), ['dragon', 'flock', 'phoenix', 'train']);
  assert.deepEqual(rulesOf(holdWith({ elder: true, targets: [], flights: [] })), ['target']);
  assert.deepEqual(rulesOf(holdWith({ targets: [] })), ['target']);
});

test('a course has at most one bird hold, and it is its last entry (course.felled is one flag)', () => {
  const bird = { elder: 'bird', targets: [], flights: flightsOf() };
  const data = structuredClone(FAIR_COURSE);
  const last = Object.assign(data.spawns.at(-1), bird);
  assert.ok(!rulesOf(courseLevel(data)).includes('bird'));
  data.spawns.splice(-1, 0, { ...structuredClone(last), at: last.at - 3000 });
  assert.ok(rulesOf(courseLevel(data)).includes('bird'), 'two bird holds');
  const lone = structuredClone(FAIR_COURSE);
  lone.spawns.push({ ...structuredClone(lone.spawns.at(-1)), at: lone.spawns.at(-1).at + 3000 });
  Object.assign(lone.spawns.at(-2), bird);
  assert.ok(rulesOf(courseLevel(lone)).includes('bird'), 'a bird hold with an entry after it');
});

test('lands: a boundary off a multiple of STRIP_SPAN fails, one on it passes', () => {
  assert.deepEqual(landRows({ lands: [[0, 'a'], [2 * STRIP_SPAN, 'b']] }), []);
  assert.equal(landRows({ lands: [[0, 'a'], [STRIP_SPAN + 1, 'b']] }).length, 1);
  assert.deepEqual(landRows({}), []);
});

test('flyover: it must come before its stretch\'s first new creature, within its own stretch', () => {
  const lands = [[0, 'a'], [3000, 'b']];
  const spawns = [train(1000, 700), train(3500, 700)];
  assert.deepEqual(flyovers({ lands, spawns, flyovers: [[900, 0, WIDTH], [3400, 0, WIDTH]] }), []);
  assert.equal(flyovers({ lands, spawns, flyovers: [[1200, 0, WIDTH]] }).length, 1);
  assert.equal(flyovers({ lands, spawns, flyovers: [[3600, 0, WIDTH]] }).length, 1);
  assert.deepEqual(flyovers({ lands, spawns: [], flyovers: [[10, 0, WIDTH]] }), [], 'a stretch with no creature has nothing to be late for');
  assert.deepEqual(page({ ...FAIR_COURSE }), []);
});
