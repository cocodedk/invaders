import { test } from 'node:test';
import assert from 'node:assert/strict';
import { made, recorder, fileRules } from './aliens-bath-kit.js';

// Leg 5's harbour drawn (world 22): a bell crane is its quay pad, its arm turned to where armOf says, its bell at the tip and the pencil arc of its sweep
// on the water; a broken crane's arm has dropped; the hold's belfries are the harbour's gates; the land is still water with buoys; Legs 1 to 4 draw as before.
const { drawObjects, OFFSCREEN } = await import('../../src/ui/course-objects.js');
const H = await import('../../src/ui/course-sprites-harbour.js');
const S = await import('../../src/ui/course-sprites.js');
const { paintStrip } = await import('../../src/ui/course-land-art.js');
const { PAL } = await import('../../src/ui/wander-kit.js');
const { armOf, CRANE_L } = await import('../../src/core/course-crane.js');
const { createWorld } = await import('../../src/core/world.js');
const { levelById } = await import('../../src/core/levels.js');
const { LAND_HARBOUR } = await import('../../src/core/levels-8-kit.js');
const { HEIGHT } = await import('../../src/core/kinds.js');
const { GROUND_R } = await import('../../src/core/course-ground.js');
const leg5 = levelById('w22-5');

const sceneOf = (level, ground, held = null) => {
  const world = createWorld(level, level.seed);
  Object.assign(world.course, { ground, held, lit: 0, dist: 230 });
  return world;
};
const crane = (side, hp = 6, y = 500) => ({ id: 1, kind: 'crane', at: 0, x: side > 0 ? 1840 : 80, y, hp, side, half: 0 });
const draw = (world, t = 0) => {
  const r = recorder();
  drawObjects(r.ctx, world, t);
  return r.calls;
};
const images = (calls) => calls.filter(([k]) => k === 'drawImage').map(([, img]) => img);

test('a crane draws its quay pad, its arm turned to where armOf puts it, its bell and the sweep\'s arc', () => {
  for (const side of [1, -1]) {
    const world = sceneOf(leg5, [crane(side)]);
    const g = world.course.ground[0];
    const a = armOf(world.course, g);
    const calls = draw(world);
    const seen = images(calls);
    for (const sprite of [H.craneBaseSprite(), H.craneArmSprite(), H.bellSprite(), H.sweepSprite()]) assert.ok(seen.includes(sprite) && made.includes(sprite));
    const [, angle] = calls.find(([k]) => k === 'rotate');
    assert.ok(Math.abs(angle - Math.atan2(a.y2 - a.y1, a.x2 - a.x1)) < 1e-9, 'the arm turns to armOf');
    assert.equal(H.craneArmSprite().width, CRANE_L, 'as long as the arm reaches');
    assert.equal(calls.some(([k, x]) => k === 'scale' && x === -1), side < 0, 'the sweep is mirrored for the quay on the left');
  }
});

test('the arm and its sweep come from one place: the arm moves with the scroll, the arc stays', () => {
  const [w1, w2] = [230, 330].map((dist) => { const w = sceneOf(leg5, [crane(1)]); w.course.dist = dist; return w; });
  const angle = (w) => draw(w).find(([k]) => k === 'rotate')[1];
  assert.notEqual(angle(w1), angle(w2));
  assert.equal(images(draw(w1)).includes(H.sweepSprite()), true);
});

test('a broken crane has dropped its arm: its pad and a stub, no bell and no arc', () => {
  const seen = images(draw(sceneOf(leg5, [crane(1, 0)])));
  assert.ok(seen.includes(H.craneBaseSprite()) && seen.includes(H.craneArmSprite()));
  assert.ok(!seen.includes(H.bellSprite()) && !seen.includes(H.sweepSprite()));
});

test('a crane is drawn while its arm can reach the screen, further than the 80 px a stone is', () => {
  const drawn = (y) => images(draw(sceneOf(leg5, [crane(1, 6, y)]))).length > 0;
  assert.ok(drawn(HEIGHT + OFFSCREEN + 1) && drawn(-OFFSCREEN - 1));
  assert.ok(!drawn(HEIGHT + OFFSCREEN + CRANE_L + 1) && !drawn(-OFFSCREEN - CRANE_L - 1));
});

test('the belfries are the hold\'s gates on the harbour, awake while the hold stands, and a stone gate on Leg 4', () => {
  const gates = (held) => [{ id: 1, kind: 'gate', at: 0, x: 900, y: 400, hp: 5, holdId: 7 }].map((g) => ({ ...g, holdId: held }));
  const wake = images(draw(sceneOf(leg5, gates(7), { holdId: 7 })));
  const sleep = images(draw(sceneOf(leg5, gates(7), { holdId: 8 })));
  assert.ok(wake.includes(H.belfrySprite(true)) && sleep.includes(H.belfrySprite(false)));
  assert.notEqual(H.belfrySprite(true), H.belfrySprite(false));
  const leg4 = levelById('w22-4');
  assert.ok(images(draw(sceneOf(leg4, gates(7), { holdId: 7 }))).includes(S.gateSprite(true)));
  assert.ok(!images(draw(sceneOf(leg4, gates(7), { holdId: 7 }))).includes(H.belfrySprite(true)));
});

test('a belfry, a pad and a bell lie inside GROUND_R, as a round object must', () => {
  for (const sprite of [H.belfrySprite(true), H.belfrySprite(false), H.craneBaseSprite()]) {
    assert.deepEqual([sprite.width, sprite.height], [S.ROUND_HALF * 2, S.ROUND_HALF * 2]);
    const b = sprite.T.bounds;
    for (const reach of [S.ROUND_HALF - b.x0, S.ROUND_HALF - b.y0]) assert.ok(reach <= GROUND_R, `reach ${reach}`);
  }
});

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
const all = (level, painted) => new Set([3, 8, 15, 30].flatMap((k) => [...styles(level, painted, k)]));

test('the harbour paints still water with vermilion and lamp gold buoys into the colour bake, and none of it into the pencil', () => {
  assert.equal(leg5.course.land, LAND_HARBOUR);
  const colour = all(leg5, true);
  assert.ok(colour.has(PAL.water) && colour.has(PAL.vermilion) && colour.has(PAL.lamp));
  assert.ok(!colour.has(PAL.paint) && !colour.has(PAL.river) && !colour.has(PAL.moor));
  const sketch = all(leg5, false);
  assert.ok(!sketch.has(PAL.vermilion) && !sketch.has(PAL.lamp) && !sketch.has(PAL.water));
});

test('Legs 1 to 4 paint no water and no vermilion', () => {
  for (const id of ['w22-1', 'w22-2', 'w22-3', 'w22-4']) {
    for (const painted of [true, false]) {
      const s = all(levelById(id), painted);
      assert.ok(!s.has(PAL.water) && !s.has(PAL.vermilion), id);
    }
  }
});

test('the new art files are under 200 lines, with no shadow blur, dice or clock', () => {
  fileRules(assert, ['course-sprites-harbour.js', 'course-land-harbour.js', 'course-objects.js', 'course-land-art.js']);
});
