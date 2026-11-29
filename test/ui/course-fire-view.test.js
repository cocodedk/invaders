import { test } from 'node:test';
import assert from 'node:assert/strict';
import { made, recorder, tracker, fileRules, LOOKS } from './aliens-bath-kit.js';

// The ash, the coal and the firebird drawn (world 22, Leg 6): an ash heap is a small grey cone that glows and twitches while it stirs and lets a bird
// unfold upward out of it as it rises; the coal is a red ember on the line's oldest segment; course.fire is a gold and kiln-rose firebird in a ring of
// flame (the trail), climbing away in colour, ringless, when it is freed.
const F = await import('../../src/ui/course-fire-view.js');
const P = await import('../../src/ui/course-sprites-phoenix.js');
const { drawObjects } = await import('../../src/ui/course-objects.js');
const { drawAliens } = await import('../../src/ui/aliens/index.js');
const { REBIRTH_SECS, REBIRTH_WARN, ASH_FLOOR_Y } = await import('../../src/core/course-ash.js');
const { FIRE_SECS, TRAIL_N } = await import('../../src/core/course-firebird.js');
const { WING_DX } = await import('../../src/core/course-phoenix.js');
const { soft } = await import('../../src/ui/sprites.js');
const { PAL } = await import('../../src/ui/wander-kit.js');
const w22 = LOOKS[21];

const heap = (rise) => ({ kind: 'ash', x: 700, y: 500, hp: 3, rise });
const objects = (g, t = 0) => {
  const r = recorder();
  drawObjects(r.ctx, { course: { ground: [g], held: null, lit: 0 }, level: { course: {} } }, t);
  return r.calls;
};
const images = (calls) => calls.filter(([k]) => k === 'drawImage');
const kinds = (calls) => images(calls).map(([, img]) => img);
const shifts = (calls) => calls.filter(([k]) => k === 'translate').map(([, x, y]) => [x, y]);
const bounds = (paint) => {
  const b = tracker();
  paint(b.ctx);
  return b.bounds;
};
const line = (c) => ({ line: [{ x1: 400, y1: 600, x2: 416, y2: 600, t: 1, ...(c === undefined ? {} : { c }) }, { x1: 416, y1: 600, x2: 432, y2: 600, t: 0.5 }] });
const coal = (course, t = 0) => {
  const r = recorder();
  F.drawCoal(r.ctx, course, t);
  return r.calls;
};
const trail = (n) => Array.from({ length: n }, (_, k) => ({ x: 800 + 150 * Math.cos(k / 10), y: 500 + 150 * Math.sin(k / 10) }));
const fire = (over = {}) => ({ t: 1, x: 950, y: 500, a: 0, trail: trail(TRAIL_N), ...over });
const flown = (f, t = 0) => {
  const r = recorder();
  drawAliens(r.ctx, { aliens: [], wrecks: [], saucer: null, level: {}, course: { fire: f } }, w22, t);
  return r.calls;
};

test('a calm heap is one small grey cone, with no glow and no twitch', () => {
  const calls = objects(heap(REBIRTH_SECS));
  assert.deepEqual(kinds(calls), [F.ashSprite()], 'the cone and nothing else');
  assert.ok(F.ASH_SIZE <= 128, 'small');
  const b = bounds((g) => F.paintAsh(g));
  assert.ok(Math.max(b.x1, b.y1, -b.x0, -b.y0) <= F.ASH_SIZE / 2, 'fits its canvas');
  assert.deepEqual(images(objects(heap(REBIRTH_SECS), 0.3)).map((c) => c[2]), images(calls).map((c) => c[2]), 'nothing moves while it sleeps');
  const grey = made.find((c) => c === F.ashSprite()).fills;
  assert.ok(grey.includes(PAL.kite) || grey.includes(PAL.kiteShade), 'grey paper');
});

test('a stirring heap glows and twitches, more as the rise draws near', () => {
  const calm = objects(heap(REBIRTH_WARN + 0.5));
  const early = objects(heap(REBIRTH_WARN * 0.75), 0.2);
  const late = objects(heap(REBIRTH_WARN * 0.25), 0.2);
  assert.ok(images(early).length > images(calm).length, 'a glow joins the cone');
  const glowAlpha = (calls) => Math.max(...images(calls).filter(([, img]) => img !== F.ashSprite()).map((c) => c.alpha));
  assert.ok(glowAlpha(late) > glowAlpha(early), 'it glows more as it nears');
  const coneX = (calls) => images(calls).find(([, img]) => img === F.ashSprite())[2];
  assert.notEqual(coneX(objects(heap(REBIRTH_WARN * 0.5), 0.1)), coneX(objects(heap(REBIRTH_WARN * 0.5), 0.2)), 'it twitches with time');
  assert.ok(F.stirOf(heap(REBIRTH_WARN)) === 0 && F.stirOf(heap(0)) === 1);
});

test('a heap waiting on the floor smoulders: a faint glow while calm, stronger in the last REBIRTH_WARN s', () => {
  const floor = (rise) => ({ ...heap(rise), y: ASH_FLOOR_Y });
  const extra = (calls) => images(calls).filter(([, img]) => img !== F.ashSprite());
  assert.equal(extra(objects(heap(REBIRTH_SECS))).length, 0, 'a heap still falling is dark');
  const waiting = extra(objects(floor(REBIRTH_SECS)));
  assert.equal(waiting.length, 1, 'one cached glow sprite on the floor');
  const calmA = waiting[0].alpha;
  assert.ok(calmA > 0 && calmA < F.ASH_GLOW_ALPHA, 'faint: ' + calmA);
  assert.ok(extra(objects(floor(REBIRTH_WARN * 0.25), 0.2))[0].alpha > calmA, 'stronger as it stirs');
});

test('a rising heap lets a bird unfold upward out of it: it climbs, grows and opens its wings', () => {
  assert.equal(F.unfoldOf(heap(F.RISE_SECS)), 0);
  assert.ok(!kinds(objects(heap(F.RISE_SECS + 0.01))).includes(P.bodySprite(0)), 'no bird before the rise');
  const rising = (k) => objects(heap(F.RISE_SECS * (1 - k)));
  const rise = (calls) => Math.min(...shifts(calls).map(([, y]) => y));
  assert.ok(kinds(rising(0.3)).includes(P.bodySprite(0)), 'the bird is a phoenix body');
  assert.ok(rise(rising(0.9)) < rise(rising(0.3)) && rise(rising(0.3)) < 0, 'it climbs above the heap');
  assert.ok(kinds(rising(0.95)).some((i) => i === P.wingSprite(0) || i === P.wingSprite(P.WING_STEPS - 1)), 'wings open');
  assert.ok(images(rising(0.9)).find(([, i]) => i === P.bodySprite(0)).alpha > images(rising(0.3)).find(([, i]) => i === P.bodySprite(0)).alpha, 'it comes into being');
});

test('the coal is a red ember on the line\'s oldest segment, and only a segment with a coal has one', () => {
  assert.equal(images(coal(line())).length, 0, 'no coal, no ember');
  assert.equal(images(coal({ line: [] })).length, 0);
  const calls = coal(line(0.1));
  const red = images(calls).filter(([, img]) => img === soft(F.EMBER_RED));
  assert.ok(red.length >= 1, 'a red ember');
  const [, , x, y, w, h] = red[0];
  assert.deepEqual([x + w / 2, y + h / 2], [400, 600], 'on the oldest segment\'s old end, toward which the glider is not');
  const sizes = [0, 0.05, 0.11].map((t) => images(coal(line(0.1), t)).find(([, i]) => i === soft(F.EMBER_RED))[4]);
  assert.ok(new Set(sizes).size > 1, 'it flickers');
});

test('the coal is drawn with the line by the course', async () => {
  const { drawCourse, buildCourseView } = await import('../../src/ui/course-view.js');
  const { createWorld } = await import('../../src/core/world.js');
  const { levelById } = await import('../../src/core/levels.js');
  const level = levelById('w22-2');
  const world = createWorld(level, level.seed);
  world.course.line.push({ x1: 400, y1: 600, x2: 416, y2: 600, t: 1, c: 0.1 });
  const r = recorder();
  drawCourse(r.ctx, buildCourseView(1), world, 0);
  assert.ok(images(r.calls).some(([, img]) => img === soft(F.EMBER_RED)), 'the coal is on the course');
});

test('the firebird is gold and kiln-rose, ringed by its trail, and cached tints are baked once', () => {
  const calls = flown(fire());
  const bird = kinds(calls).filter((i) => made.includes(i) && i.fills.includes(PAL.gold) || i.fills?.includes(F.KILN_ROSE));
  const tints = made.flatMap((c) => c.fills);
  assert.ok(tints.includes(PAL.gold) && tints.includes(F.KILN_ROSE), 'gold and rose tints');
  assert.ok(bird.length >= 3, 'body, wings, plume');
  const ring = images(calls).filter(([, img]) => img === soft(F.KILN_ROSE));
  assert.ok(ring.length >= TRAIL_N / F.RING_STEP - 1 && ring.length <= TRAIL_N, 'a ring of fire from the trail');
  const near = trail(TRAIL_N)[0];
  assert.ok(ring.some(([, , x, y, w, h]) => Math.hypot(x + w / 2 - near.x, y + h / 2 - near.y) < 1), 'the flames sit on the trail');
  assert.deepEqual(kinds(flown(fire())), kinds(calls), 'a frozen frame is the same picture');
  assert.ok(images(flown(fire(), 0.2)).some(([, i]) => i !== undefined), 'drawn at another time');
  assert.equal(images(flown(null)).length, 0, 'nothing without a firebird');
});

test('a freed firebird climbs away in colour with no ring, wings up', () => {
  const calls = flown(fire({ t: FIRE_SECS + 0.2, trail: [], y: 300 }));
  assert.equal(images(calls).filter(([, img]) => img === soft(F.KILN_ROSE)).length, 0, 'the ring is out');
  assert.ok(images(calls).length >= 3, 'still the whole bird');
  assert.ok(kinds(calls).every((i) => !i.fills || !i.fills.length || i.fills.some((f) => [PAL.gold, F.KILN_ROSE].includes(f))), 'every part tinted');
  const turn = calls.find(([k]) => k === 'rotate');
  assert.ok(Math.abs(turn[1] + Math.PI / 2) < 1e-9, 'it faces up');
  assert.ok(WING_DX > 0 && kinds(calls).includes(F.firebirdSprites().wing(P.WING_STEPS - 1)), 'wings fully lifted');
});

test('the files keep the rules', () => fileRules(assert, ['course-fire-view.js']));
