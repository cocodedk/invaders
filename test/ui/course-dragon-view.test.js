import { test } from 'node:test';
import assert from 'node:assert/strict';
import { made, recorder, tracker, LOOKS } from './aliens-bath-kit.js';
import { flown, parts } from '../core/course-dragon-kit.js';

// Leg 5's dragons drawn (world 22): a horned, whiskered head bigger than its disc, scaled body parts with spine fins, two clawed parts and a fan tail,
// all cached sprites and all grey paper; whiskers and fins lag the motion, the jaw opens before a breath, a hit recoils, no part strays far from where
// the core puts it, and the coil's pencil circle shows from the lock until the coil is flown.
const S = await import('../../src/ui/course-sprites-dragon.js');
const V = await import('../../src/ui/course-dragon-view.js');
const D = await import('../../src/core/course-dragon.js');
const { LIFE_MAX_PX } = await import('../../src/ui/bosses/life.js');
const { drawAliens } = await import('../../src/ui/aliens/index.js');
const { roleSprites } = await import('../../src/ui/aliens/bake.js');
const { ALIEN_R, MID_X } = await import('../../src/core/kinds.js');
const w22 = LOOKS[21];

const draw = (world, t = 0) => {
  const r = recorder();
  drawAliens(r.ctx, world, w22, t);
  return r.calls;
};
const images = (calls) => calls.filter(([k]) => k === 'drawImage').map(([, img]) => img);
const part = (i, over = {}) => ({ id: 10 + i, role: 'gunner', path: 'dragon', group: 10, i, x: 600, y: 400, hp: 3, maxHp: 3, t: 0.4, x0: 600, aim: null, ...over });
const boundsOf = (paint) => {
  const b = tracker();
  paint(b.ctx);
  return b.bounds;
};

test('the head is a cached sprite bigger than its disc, in four jaw frames, and the body parts are cached too', () => {
  assert.equal(S.JAW_STEPS, 4);
  const frames = Array.from({ length: S.JAW_STEPS }, (_, k) => S.headSprite(k));
  assert.equal(new Set(frames).size, S.JAW_STEPS, 'one canvas a frame');
  assert.equal(S.headSprite(2), frames[2], 'baked once');
  assert.ok(frames.every((c) => made.includes(c)));
  for (const k of ['scale', 'claw', 'tail']) assert.equal(S.bodySprite(k), S.bodySprite(k));
  assert.equal(new Set([S.bodySprite('scale'), S.bodySprite('claw'), S.bodySprite('tail'), ...frames]).size, 7);
  for (let k = 0; k < S.JAW_STEPS; k++) {
    const b = boundsOf((g) => S.paintHead(g, k));
    assert.ok(b.x1 > ALIEN_R && b.y1 > ALIEN_R && -b.y0 > ALIEN_R, 'it reaches past the disc that hurts');
    assert.ok(Math.max(b.x1, b.y1, -b.x0, -b.y0) <= S.DRAGON_SIZE / 2, 'and fits its canvas');
  }
  for (const k of ['scale', 'claw', 'tail']) {
    const b = boundsOf((g) => S.paintBody(g, k));
    assert.ok(Math.max(b.x1, b.y1, -b.x0, -b.y0) <= S.DRAGON_SIZE / 2, k);
  }
});

test('the head has horns and whiskers, the parts scales, two have claws and the last a fan: the kinds', () => {
  const kinds = Array.from({ length: D.DRAGON_N }, (_, i) => S.partKind(part(i)));
  assert.equal(kinds[0], 'head');
  assert.equal(kinds.at(-1), 'tail');
  assert.equal(kinds.filter((k) => k === 'claw').length, 2);
  assert.equal(kinds.filter((k) => k === 'scale').length, D.DRAGON_N - 4);
  assert.equal(S.partKind(part(D.ELDER_N - 1, { elder: true })), 'tail', 'the elder is longer, its tail is its last');
  const calls = draw({ aliens: [part(0)], wrecks: [], saucer: null, level: {}, course: {} });
  assert.ok(images(calls).includes(S.headSprite(0)));
  assert.ok(!images(calls).some((img) => roleSprites(w22, 'gunner').body.includes(img)), 'not drawn as the gunner');
  assert.ok(calls.filter(([k]) => k === 'quadraticCurveTo').length >= 4, 'two whiskers a side');
});

const world = (i) => ({ aliens: [part(i)], wrecks: [], saucer: null, level: {}, course: {} });
test('a body part draws its scale sprite and spine fins on both sides; the tail draws no fins', () => {
  const fins = (i) => draw({ aliens: [part(i)], wrecks: [], saucer: null, level: {}, course: {} }).filter(([k]) => k === 'fill').length;
  assert.ok(images(draw(world(1))).includes(S.bodySprite('scale')));
  assert.ok(images(draw(world(3))).includes(S.bodySprite('claw')));
  assert.ok(images(draw(world(D.DRAGON_N - 1))).includes(S.bodySprite('tail')));
  assert.ok(fins(1) >= 2 && fins(D.DRAGON_N - 1) === 0);
});

test('whiskers and fins lag the motion: straight on a straight fall, trailing the turn on the coil', () => {
  const straight = V.dragonPose(part(1, { t: 0.3 }), 0);
  assert.equal(straight.lag, 0);
  const aim = { x: 900, y: 500 };
  const { t1 } = D.coilTimes(500, aim);
  for (const x0 of [500, 1400]) {
    const dir = x0 < MID_X ? 1 : -1;
    const a = part(1, { x0, aim, t: D.coilTimes(x0, aim).t1 + 0.5, ...D.dragonPos(D.coilTimes(x0, aim).t1 + 0.5, x0, aim) });
    const lag = V.dragonPose(a, 0).lag;
    assert.ok(Math.abs(lag - -dir * Math.min(V.LAG_MAX, D.COIL_W * V.LAG_GAIN)) < 1e-6, `${x0}: ${lag}`);
  }
  assert.ok(t1 > D.DRAGON_LOCK);
});

test('the jaw opens through BREATH_WIND and is shut the rest of the time', () => {
  const jaw = (cool) => V.dragonPose(part(0, { cool }), 0).jaw;
  assert.equal(jaw(D.BREATH_COOL), 0);
  assert.equal(jaw(D.BREATH_WIND), 0);
  assert.ok(Math.abs(jaw(D.BREATH_WIND / 2) - 0.5) < 1e-9);
  assert.equal(jaw(0), 1);
  assert.equal(V.dragonPose(part(3), 0).jaw, 0, 'only the head has a jaw');
  const open = (cool) => draw({ aliens: [part(0, { cool })], wrecks: [], saucer: null, level: {}, course: {} });
  assert.ok(images(open(0)).includes(S.headSprite(S.JAW_STEPS - 1)));
  assert.ok(images(open(D.BREATH_COOL)).includes(S.headSprite(0)));
});

test('a hit kicks the head back along its way and it settles; nothing is drawn past LIFE_MAX_PX from the core place', () => {
  const head = part(0, { hp: 20, maxHp: 20, x0: 600 });
  const at = (t) => V.dragonPose(head, t);
  const calm = at(5);
  head.hp -= 1;
  const kicked = at(5.01);
  const back = Math.hypot(kicked.x - head.x, kicked.y - head.y);
  assert.ok(back > Math.hypot(calm.x - head.x, calm.y - head.y) + V.RECOIL_PX / 2, 'it is thrown back');
  const settled = at(5 + 10 * V.RECOIL_SECS);
  assert.ok(Math.hypot(settled.x - head.x, settled.y - head.y) <= V.SWAY_PX + 1e-6, 'and rests');
  assert.ok(V.SWAY_PX + V.RECOIL_PX <= LIFE_MAX_PX);
  let worst = 0;
  for (let t = 6; t < 40; t += 0.013) {
    if (Math.round(t * 77) % 11 === 0) head.hp -= 1;
    const p = at(t);
    worst = Math.max(worst, Math.hypot(p.x - head.x, p.y - head.y));
  }
  assert.ok(worst <= LIFE_MAX_PX, String(worst));
});

test('the coil circle is drawn at the lock and gone when the coil is flown', () => {
  const circles = (w, t = 0) => draw(w, t).filter(([k, , , r]) => k === 'arc' && r === D.COIL_R);
  assert.equal(circles(flown(0)).length, 0, 'before the lock');
  const w = flown(D.DRAGON_LOCK + 0.1);
  const head = parts(w).find((a) => a.i === 0);
  const [c] = circles(w);
  assert.ok(c && c[1] === head.aim.x && c[2] === head.aim.y);
  const mid = flown(D.DRAGON_LOCK + 2 + D.COIL_SECS / 2);
  assert.equal(circles(mid).length, 1, 'while it runs');
  const { t2 } = D.coilTimes(head.x0, head.aim);
  const end = flown(t2 + (D.DRAGON_N - 1) * D.DRAGON_GAP + 0.3);
  assert.equal(circles(end).length, 0, 'once the last part has flown it');
});
