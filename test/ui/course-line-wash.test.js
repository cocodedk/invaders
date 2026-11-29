import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rgba } from '../../src/ui/sprites.js';
import { LINE_WIDTH } from '../../src/ui/course-line-view.js';
import { LINE_SEGS } from '../../src/core/course-line.js';
import { inked, inkOf, alphaOf, drawn } from './course-line-kit.js';

// Your brush (Leg 4): a wet segment (course.line's w, s since it turned wet, under WET_SECS) is washed over its ink in watercolour, fading back to ink; a bead rides the newest.
const { RUN_COLOURS, WET_STEPS, WET_EDGE, BEAD_R, BEAD_COLOUR } = await import('../../src/ui/course-line-view.js');
const { WET_SECS } = await import('../../src/core/course-run.js');
const { PAL } = await import('../../src/ui/wander-kit.js');
const washed = (ws) => { // a straight line, one segment for each w (undefined: dry); n counts its place in the run
  const w = inked(0);
  w.course.abilities.push('brush');
  w.course.line = ws.map((v, i) => ({ x1: 100 + i * 10, y1: 500, x2: 110 + i * 10, y2: 500, t: 0.1, ...(v === undefined ? {} : { w: v, n: i + 1 }) }));
  return w;
};
const washOf = (r) => r.strokes.filter(({ style }) => RUN_COLOURS.some((c) => style.startsWith(rgba(c, '').slice(0, -1))));

test('the brush washes in Leg 4\'s heather purple and gorse yellow (PAL)', () => {
  assert.deepEqual(RUN_COLOURS, [PAL.heather, PAL.gorse]);
});

test('a wet segment is washed in watercolour over its ink, its alpha fading to nothing over WET_SECS; dry ink has no wash', () => {
  assert.ok(RUN_COLOURS.length > 0 && WET_STEPS > 1);
  assert.equal(washOf(drawn(washed([undefined, undefined]))).length, 0, 'dry ink: no wash');
  assert.equal(washOf(drawn(washed([WET_SECS, WET_SECS + 1]))).length, 0, 'ink dry again: no wash');
  const [fresh, old] = [washOf(drawn(washed([0]))), washOf(drawn(washed([0.9 * WET_SECS])))];
  assert.equal(fresh.length, 1);
  assert.equal(old.length, 1);
  assert.ok(alphaOf(fresh[0].style) > alphaOf(old[0].style) && alphaOf(old[0].style) > 0, 'fainter as it dries');
  assert.ok(Math.abs(alphaOf(fresh[0].style) - (1 - 0.5 / WET_STEPS)) < 1e-9);
  assert.equal(fresh[0].width, LINE_WIDTH + WET_EDGE);
  const r = drawn(washed([0]));
  assert.equal(inkOf(r).length, 1, 'the graphite is drawn as before');
  assert.ok(fresh[0].from > inkOf(r)[0].from, 'the wash lies over the ink');
});

test('the wash costs a few paths: one for each colour and alpha step, however many segments are wet', () => {
  const many = washed(Array.from({ length: LINE_SEGS }, (_, i) => (i * WET_SECS) / LINE_SEGS));
  const r = drawn(many);
  assert.ok(washOf(r).length <= RUN_COLOURS.length * WET_STEPS);
  assert.ok(washOf(r).length > 1);
  assert.ok(!('shadowBlur' in r.ctx) && !r.calls.some(([k]) => /^create/.test(k)));
});

test('a bright bead sits on the newest wet segment only, and none without wet ink', () => {
  const beads = (r) => r.calls.filter(([k]) => k === 'arc');
  const bead = beads(drawn(washed([undefined, 1.5, 0.2, 1])));
  assert.equal(bead.length, 1);
  assert.deepEqual(bead[0].slice(1, 4), [125, 500, BEAD_R], 'on the segment that turned wet last (w 0.2), at its middle');
  assert.equal(beads(drawn(washed([undefined, WET_SECS]))).length, 0);
  assert.ok(BEAD_COLOUR);
});

test('without the brush nothing is washed (Legs 1 to 3 draw as before)', () => {
  const w = washed([0]);
  w.course.abilities.pop();
  w.course.line.forEach((s) => delete s.w);
  assert.equal(washOf(drawn(w)).length, 0);
});
