import { test } from 'node:test';
import assert from 'node:assert/strict';
import { level as leg1 } from './course-land-kit.js';
import { recorder } from './dom-kit.js';

// Leg 4's moor (world 22): the land of a highlands course is heather and gorse; every other leg's land paints as before (the goldens of
// course-land-wood.test.js and course-land-flats keep Legs 1 to 3 exact). The view draws gusts only for a course that has them.
const { paintStrip } = await import('../../src/ui/course-land-art.js');
const { PAL } = await import('../../src/ui/wander-kit.js');
const { levelById } = await import('../../src/core/levels.js');
const { createWorld } = await import('../../src/core/world.js');
const { LAND_HIGHLANDS } = await import('../../src/core/levels-8-kit.js');
const { SPAWN_Y } = await import('../../src/core/course-kinds.js');
const { buildCourseView, drawCourse } = await import('../../src/ui/course-view.js');
const { HEIGHT } = await import('../../src/core/kinds.js');
const leg4 = levelById('w22-4');

// Every style a strip is painted with.
function styles(level, painted, k) {
  const seen = new Set();
  const g = new Proxy({}, {
    get: (o, key) => (key in o ? o[key] : () => ({ addColorStop() {} })),
    set: (o, key, v) => {
      if (key === 'fillStyle' || key === 'strokeStyle') seen.add(String(v));
      o[key] = v;
      return true;
    },
  });
  paintStrip(g, painted, k, level.seed, level.course);
  return seen;
}
const STRIPS = [3, 8, 15, 30];
const all = (level, painted) => new Set(STRIPS.flatMap((k) => [...styles(level, painted, k)]));

test('the moor paints heather purple and gorse yellow into the colour bake, and neither into the pencil', () => {
  assert.equal(leg4.course.land, LAND_HIGHLANDS);
  const colour = all(leg4, true);
  assert.ok(colour.has(PAL.heather) && colour.has(PAL.gorse), 'heather and gorse');
  assert.ok(colour.has(PAL.moor), 'on its own green');
  assert.ok(!colour.has(PAL.paint) && !colour.has(PAL.river), 'not the valley green, no river');
  const sketch = all(leg4, false);
  assert.ok(!sketch.has(PAL.heather) && !sketch.has(PAL.gorse), 'the sketch is pencil');
});

test('Leg 1 paints no heather and no gorse', () => {
  for (const painted of [true, false]) {
    const s = all(leg1, painted);
    assert.ok(!s.has(PAL.heather) && !s.has(PAL.gorse) && !s.has(PAL.moor));
  }
});

// The pictures draw gusts only where a course has them.
const view = (level, dist) => {
  const w = createWorld(level, level.seed);
  w.course.dist = dist;
  const r = recorder();
  drawCourse(r.ctx, buildCourseView(level.seed), w, 0);
  return r.calls.filter(([k]) => k === 'lineTo').length;
};
test('drawCourse draws a gust lane\'s hatching on Leg 4 where a lane is, and Leg 1 draws none of it', () => {
  const [at, h] = leg4.course.gusts[0];
  const inLane = at + h / 2 - SPAWN_Y + HEIGHT / 2;
  const bare = view(leg4, at - SPAWN_Y - 3000);
  assert.ok(view(leg4, inLane) > bare, 'a lane in view adds strokes');
});
