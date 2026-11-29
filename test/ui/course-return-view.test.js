import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recorder, LOOKS } from './aliens-bath-kit.js';

// The dragons the player called come back when the last bell falls: each in colour, circling overhead through the flood and the run-out (view only).
const R = await import('../../src/ui/course-return-view.js');
const S = await import('../../src/ui/course-sprites-dragon.js');
const { drawAliens } = await import('../../src/ui/aliens/index.js');
const { DRAGON_N } = await import('../../src/core/course-dragon.js');
const { WIDTH } = await import('../../src/core/kinds.js');
const w22 = LOOKS[21];

const GREY = new Set([S.headSprite(0), ...['scale', 'claw', 'tail'].map(S.bodySprite)]);
const level = { course: { spawns: [{ kind: 'hold' }] } };
const world = (called, broken) => ({
  aliens: [], wrecks: [], saucer: null, level, ground: [],
  course: { ally: null, called, next: broken ? 1 : 0, ground: broken ? [] : [{ kind: 'gate', holdId: 0, hp: 5 }] },
});
const draw = (w, t = 0) => { const r = recorder(); drawAliens(r.ctx, w, w22, t); return r.calls.filter(([k]) => k === 'drawImage'); };
const coloured = (calls) => calls.filter(([, img]) => !GREY.has(img));

test('each called dragon returns once the last hold has broken: all its parts in colour, none grey', () => {
  for (const n of [1, 2, 3]) {
    const calls = draw(world(n, true));
    assert.equal(coloured(calls).length, n * DRAGON_N, `${n} dragons`);
    assert.equal(calls.length, n * DRAGON_N);
  }
});

test('nothing returns before the hold breaks, or when no dragon was called', () => {
  assert.equal(draw(world(2, false)).length, 0);
  assert.equal(draw(world(0, true)).length, 0);
});

test('Legs 1 to 4 (no course.called) draw nothing extra', () => {
  const w = world(0, true);
  delete w.course.called;
  assert.equal(draw(w).length, 0);
});

test('the circle keeps the dragon overhead, on screen, and moves with time', () => {
  const a = R.returnParts(0, 1, 0);
  const b = R.returnParts(0, 1, 1);
  assert.equal(a.length, DRAGON_N);
  for (const p of [...a, ...b]) assert.ok(p.x > 0 && p.x < WIDTH && p.y > 0 && p.y < R.RETURN_Y + R.RETURN_RY + 1);
  assert.notEqual(a[0].x, b[0].x);
});

test('the dragons are spread round the circle, so two never lie on one another', () => {
  const [a, b] = [R.returnParts(0, 2, 0.3), R.returnParts(1, 2, 0.3)];
  assert.ok(Math.hypot(a[0].x - b[0].x, a[0].y - b[0].y) > 100);
});

test('the body trails the head along the circle at one speed', () => {
  const p = R.returnParts(0, 1, 2);
  for (let i = 1; i < p.length; i++) assert.ok(Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y) > 5);
});

test('an ink ring is one solid stroke in its own colour, thinning and fading with its life, with no additive blend', async () => {
  const { drawInkRing } = await import('../../src/ui/loop-flash-view.js');
  const r = recorder();
  let widthAtStroke;
  const stroke = r.ctx.stroke;
  r.ctx.stroke = () => { widthAtStroke = [r.ctx.lineWidth, r.ctx.strokeStyle, r.ctx.globalAlpha, 'globalCompositeOperation' in r.ctx]; return stroke(); };
  drawInkRing(r.ctx, { x: 10, y: 20, r: 50, color: '#c8901f', width: 10, life: 0.25, max: 0.5 });
  assert.equal(r.calls.filter(([k]) => k === 'stroke').length, 1);
  assert.deepEqual(widthAtStroke, [5, '#c8901f', 0.5, false]);
});
