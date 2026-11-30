import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paintStrip, STRIP_SPAN, data } from './course-land-kit.js';
import { levelById } from '../../src/core/levels.js';
import { recorder, sink } from './dom-kit.js';
import { landOf, landAt, landShares } from '../../src/ui/course-lands.js';
import { paintPage, RULE_GAP, SLANTS } from '../../src/ui/course-land-page.js';
import { GUIDE_INK } from '../../src/ui/course-land-end.js';
import { LAND_VALLEY, LAND_WOOD, LAND_PAGE } from '../../src/core/levels-8-kit.js';
import { PAL, pencil } from '../../src/ui/wander-kit.js';

// A land for each stretch (course-lands.js landAt) and the Last Page's land (course-land-page.js): blank parchment with faint construction lines.
const LANDS = [[0, LAND_VALLEY], [2 * STRIP_SPAN, LAND_WOOD], [4 * STRIP_SPAN, LAND_PAGE]];
const course = { ...data, land: LAND_VALLEY, lands: LANDS };
const SEED = 7;

// the fill the strip's first fillRect was made under
function firstFill(c, painted, k) {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (o, key) => (key in o ? o[key] : () => { calls.push({ op: key, fill: o.fillStyle }); return sink; }),
    set: (o, key, v) => ((o[key] = v), true),
  });
  paintStrip(ctx, painted, k, SEED, c);
  return calls.find((x) => x.op === 'fillRect').fill;
}

test('landShares: each land has its share of the rows by the rule of landAt, and a one-land course is all its land', () => {
  const c = { land: 'a', lands: [[0, 'b'], [100, 'c']] };
  assert.deepEqual([...landShares(c, 50, 150)], [['b', 0.5], ['c', 0.5]]);
  assert.deepEqual([...landShares(c, -40, 60)], [['a', 0.4], ['b', 0.6]]);
  assert.deepEqual([...landShares(c, 100, 200)], [['c', 1]]);
  assert.deepEqual([...landShares({ land: 'a' }, 0, 1080)], [['a', 1]]);
});

test('landAt picks the last entry at or below the row, else the course land', () => {
  assert.equal(landAt(course, 0), LAND_VALLEY);
  assert.equal(landAt(course, 2 * STRIP_SPAN - 1), LAND_VALLEY);
  assert.equal(landAt(course, 2 * STRIP_SPAN), LAND_WOOD);
  assert.equal(landAt(course, 4 * STRIP_SPAN), LAND_PAGE);
  assert.equal(landAt(course, 99 * STRIP_SPAN), LAND_PAGE);
  assert.equal(landAt({ land: LAND_WOOD, lands: [[STRIP_SPAN, LAND_PAGE]] }, 0), LAND_WOOD);
  assert.equal(landOf(LAND_VALLEY).fill, PAL.paint);
});

test('each strip is painted with the fill of its own land', () => {
  assert.equal(firstFill(course, true, 0), landOf(LAND_VALLEY).fill);
  assert.equal(firstFill(course, true, 2), landOf(LAND_WOOD).fill);
  assert.equal(firstFill(course, true, 3), landOf(LAND_WOOD).fill);
  assert.equal(firstFill(course, true, 4), PAL.parchment);
  assert.equal(firstFill(course, true, 4), landOf(LAND_PAGE).fill);
});

test('a course without lands paints every strip with its own land', () => {
  const plain = { ...data, lands: undefined, land: LAND_PAGE };
  for (const k of [0, 2, 5]) assert.equal(firstFill(plain, true, k), PAL.parchment);
});

test('the page paints only parchment ruling: lines in the guides\' ink, no scenery', () => {
  const { ctx, calls } = recorder();
  paintPage(ctx, true, 3, SEED);
  assert.equal(ctx.strokeStyle, pencil(GUIDE_INK));
  assert.deepEqual([...new Set(calls.map((c) => c[0]))].toSorted(), ['beginPath', 'lineTo', 'moveTo', 'stroke']);
  assert.equal(calls.filter((c) => c[0] === 'stroke').length, 1);
  const rules = Math.floor(STRIP_SPAN / RULE_GAP) + 1;
  assert.equal(calls.filter((c) => c[0] === 'lineTo').length, rules + 2 + SLANTS);
  const again = recorder();
  paintPage(again.ctx, false, 3, SEED);
  assert.deepEqual(again.calls.map((c) => [...c]), calls.map((c) => [...c]), 'pencil and colour bake the same');
});

test('every strip of Leg 7 bakes in pencil and in colour, on whichever land it lies', () => {
  const leg = levelById('w22-7');
  const strips = Math.ceil(leg.course.length / STRIP_SPAN);
  for (let k = 0; k <= strips; k++) for (const painted of [false, true]) paintStrip(recorder().ctx, painted, k, leg.seed, leg.course);
});
