import { test } from 'node:test';
import assert from 'node:assert/strict';
import { made, recorder, fileRules, colours } from './aliens-bath-kit.js';

// Leg 6's Kiln Downs drawn (world 22): a warm indigo night as one cached vignette sprite under every threat with a few firefly motes; a stack draws from plumeOf with
// its glowing mouth and the plume's dotted reach; the Great Kiln's mouths are the hold's gates; the land has firefly gold and kiln rose; Legs 1 to 5 draw as before.
const { drawObjects } = await import('../../src/ui/course-objects.js');
const { drawCourse, buildCourseView } = await import('../../src/ui/course-view.js');
const K = await import('../../src/ui/course-sprites-kilns.js');
const S = await import('../../src/ui/course-sprites.js');
const { paintStrip } = await import('../../src/ui/course-land-art.js');
const { PAL } = await import('../../src/ui/wander-kit.js');
const { plumeOf, PLUME_WARN, PLUME_R, STACK_PERIOD } = await import('../../src/core/course-stack.js');
const { createWorld } = await import('../../src/core/world.js');
const { levelById } = await import('../../src/core/levels.js');
const { GROUND_R } = await import('../../src/core/course-ground.js');
const leg6 = levelById('w22-6');

const sceneOf = (level, ground, held = null, dist = 230) => {
  const world = createWorld(level, level.seed);
  Object.assign(world.course, { ground, held, lit: 0, dist });
  return world;
};
const stack = (hp = 5, y = 500) => ({ id: 1, kind: 'stack', at: 0, x: 900, y, hp, w: 90, h: 180 });
const draw = (world, t = 0) => {
  const r = recorder();
  drawObjects(r.ctx, world, t);
  return r.calls;
};
const images = (calls) => calls.filter(([k]) => k === 'drawImage').map(([, img]) => img);
const speed = leg6.course.speed;
// a scroll at which the plume of the stack is in a state: glowing (half warned) or lit
const warnDist = (PLUME_WARN * speed) / 2;
const litDist = PLUME_WARN * speed + 1;

test('a stack draws its brick box, and a broken one its grey ruin with no plume', () => {
  const w = sceneOf(leg6, [stack()], null, litDist);
  const seen = images(draw(w));
  assert.ok(seen.includes(K.stackSprite(90, 180)) && made.includes(K.stackSprite(90, 180)));
  const ruin = images(draw(sceneOf(leg6, [stack(0)], null, litDist)));
  assert.ok(ruin.includes(K.stackSprite(90, 180, false)) && !ruin.includes(K.reachSprite()));
});

test('the stack\'s mouth glows as plumeOf warns, a lit plume flares, and the dotted reach shows for both', () => {
  const sprites = (dist) => {
    const w = sceneOf(leg6, [stack()], null, dist);
    return { plume: plumeOf(w.course, w.course.ground[0], speed), calls: draw(w) };
  };
  const q = sprites(STACK_PERIOD / 2);
  assert.deepEqual([q.plume.glow, q.plume.lit, q.plume.r], [0, false, 0]);
  assert.ok(!images(q.calls).includes(K.reachSprite()));
  const warn = sprites(warnDist);
  assert.ok(warn.plume.glow > 0 && !warn.plume.lit && images(warn.calls).includes(K.reachSprite()));
  const lit = sprites(litDist);
  assert.ok(lit.plume.lit && images(lit.calls).includes(K.reachSprite()));
  const glows = (c) => c.filter(([k]) => k === 'drawImage').length;
  assert.ok(glows(lit.calls) > glows(q.calls) && glows(warn.calls) > glows(q.calls), 'the glow is drawn only when plumeOf says');
  assert.equal(K.reachSprite().width, 2 * (PLUME_R + 4), 'the ring is PLUME_R wide, as the plume is tested');
});

test('the Great Kiln\'s mouths are the hold\'s gates on Leg 6, awake while it stands; Leg 5 and Leg 4 gates are unchanged', () => {
  const gates = (held) => [{ id: 1, kind: 'gate', at: 0, x: 900, y: 400, hp: 5, holdId: held }];
  const wake = images(draw(sceneOf(leg6, gates(7), { holdId: 7 })));
  const sleep = images(draw(sceneOf(leg6, gates(7), { holdId: 8 })));
  assert.ok(wake.includes(K.kilnMouthSprite(true)) && sleep.includes(K.kilnMouthSprite(false)));
  assert.notEqual(K.kilnMouthSprite(true), K.kilnMouthSprite(false));
  assert.ok(images(draw(sceneOf(levelById('w22-4'), gates(7), { holdId: 7 }))).includes(S.gateSprite(true)));
  assert.ok(!images(draw(sceneOf(levelById('w22-5'), gates(7), { holdId: 7 }))).includes(K.kilnMouthSprite(true)));
});

test('a mouth lies inside GROUND_R, as a round object must', () => {
  for (const sprite of [K.kilnMouthSprite(true), K.kilnMouthSprite(false)]) {
    assert.deepEqual([sprite.width, sprite.height], [S.ROUND_HALF * 2, S.ROUND_HALF * 2]);
    const b = sprite.T.bounds;
    for (const reach of [S.ROUND_HALF - b.x0, S.ROUND_HALF - b.y0]) assert.ok(reach <= GROUND_R, `reach ${reach}`);
  }
});

const course = (level) => {
  const world = createWorld(level, level.seed);
  const r = recorder();
  drawCourse(r.ctx, buildCourseView(level.seed), world, 0);
  return images(r.calls);
};

test('Leg 6 draws the night as one cached vignette sprite, once, under the threats; the other legs draw none', () => {
  const seen = course(leg6);
  const night = K.nightSprite();
  assert.ok(made.includes(night));
  assert.equal(seen.filter((i) => i === night).length, 1);
  const glowOf = seen.filter((i) => i !== night);
  assert.ok(glowOf.length >= K.FIREFLIES, 'and the fireflies');
  for (const id of ['w22-1', 'w22-2', 'w22-3', 'w22-4', 'w22-5']) assert.ok(!course(levelById(id)).includes(night), id);
});

test('the night is a warm indigo (blue over red over green) with a gold cast and a glow under the glider, only on Leg 6', () => {
  const shown = colours((mk) => K.paintNight(mk()));
  assert.ok(shown.length >= 2, 'a wash at the centre and at the edges');
  for (const c of shown) {
    const [r, gr, b] = /rgba\((\d+),(\d+),(\d+)/.exec(c).slice(1).map(Number);
    assert.ok(b > r && r > gr, c);
    assert.ok(b - gr >= K.NIGHT_MIN_CHROMA, `${c} is a colour, not a grey`);
  }
  assert.ok(K.NIGHT_ALPHA > K.NIGHT_CENTRE && K.NIGHT_CENTRE >= K.NIGHT_MIN_WASH, 'darker at the edges, the centre still washed');
  assert.ok(K.NIGHT_ALPHA <= K.NIGHT_MAX_WASH, 'never gloomy');
  const glowAt = (level) => {
    const w = createWorld(level, level.seed);
    const r = recorder();
    K.drawNight(r.ctx, w.course, 0, w.ship);
    return r.calls.filter(([k, , x, y]) => k === 'drawImage' && Math.abs(x + K.GLIDER_GLOW_R - w.ship.x) < 1e-6 && Math.abs(y + K.GLIDER_GLOW_R - w.ship.y) < 1e-6).length;
  };
  assert.equal(glowAt(leg6), 1, 'one soft glow under the glider');
});

test('the night fades with the share of the screen that is kilns: a whole share draws at the alpha it found, less is scaled and restored', () => {
  const w = createWorld(leg6, leg6.seed);
  const alphas = (share) => {
    const r = recorder();
    const seen = [];
    r.ctx.globalAlpha = 1;
    const plain = r.ctx.drawImage;
    r.ctx.drawImage = function (...a) { if (a[1] === 0 && a[2] === 0) seen.push(this.globalAlpha); return plain.apply(this, a); };
    K.drawNight(r.ctx, w.course, 0, w.ship, share);
    return { seen, after: r.ctx.globalAlpha };
  };
  assert.deepEqual(alphas(1), { seen: [1], after: 1 });
  assert.deepEqual(alphas(0.25), { seen: [0.25], after: 1 });
});

test('the fireflies are a pure function of the scroll and the time, K.FIREFLIES of them, on the screen, and they blink and drift', () => {
  const a = K.fireflies(100, 1);
  assert.equal(a.length, K.FIREFLIES);
  assert.deepEqual(a, K.fireflies(100, 1));
  assert.notDeepEqual(a, K.fireflies(100, 2));
  assert.notDeepEqual(a, K.fireflies(900, 1));
  for (const [, , alpha] of a) assert.ok(alpha >= 0 && alpha <= 1);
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

test('the downs paint firefly gold and kiln rose into the colour bake, and none of it into the pencil', () => {
  const colour = all(leg6, true);
  assert.ok(colour.has(PAL.downs) && colour.has(PAL.fireflyGold) && colour.has(PAL.kilnRose));
  assert.ok(!colour.has(PAL.water) && !colour.has(PAL.paint));
  const sketch = all(leg6, false);
  assert.ok(!sketch.has(PAL.fireflyGold) && !sketch.has(PAL.kilnRose) && !sketch.has(PAL.downs));
});

test('Legs 1 to 5 paint no firefly gold, kiln rose or downs green', () => {
  for (const id of ['w22-1', 'w22-2', 'w22-3', 'w22-4', 'w22-5']) {
    for (const painted of [true, false]) {
      const s = all(levelById(id), painted);
      assert.ok(!s.has(PAL.fireflyGold) && !s.has(PAL.kilnRose) && !s.has(PAL.downs), id);
    }
  }
});

test('the new art files are under 200 lines, with no shadow blur, dice or clock', () => {
  fileRules(assert, ['course-sprites-kilns.js', 'course-land-kilns.js', 'course-objects.js', 'course-land-art.js', 'course-view.js']);
});
