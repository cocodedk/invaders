import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recorder, LOOKS } from './aliens-bath-kit.js';

// The Thirty-Feather Bird's wings and feathers (world 22, Leg 7): the thirty feathers are its flight feathers, a kind of Hush in turn, falling to bare
// quills as the body loses hp; each wing is one wing from the shoulder to its outermost living part; the drawn span ends within ALIEN_R of the outer disc.
const S = await import('../../src/ui/course-sprites-bird.js');
const V = await import('../../src/ui/course-bird-view.js');
const B = await import('../../src/core/course-bird.js');
const { ALIEN_R } = await import('../../src/core/kinds.js');
const { drawAliens } = await import('../../src/ui/aliens/index.js');
const w22 = LOOKS[21];

const bird = (hp = B.BIRD_HP, cool = B.BIRD_FAN_COOL) => B.birdParts(1).map((p, i) => ({ id: 50 + i, role: 'armored', path: 'bird', group: 50, i, ...p,
  hp: i === 0 ? hp : B.BIRD_PART_HP, maxHp: i === 0 ? B.BIRD_HP : B.BIRD_PART_HP, t: 1, elder: true, ...(i === 0 ? { cool } : {}) }));
const at = (aliens) => ({ aliens, wrecks: [], saucer: null, level: {}, course: {} });
const draw = (world, t = 0) => {
  const r = recorder();
  drawAliens(r.ctx, world, w22, t);
  return r.calls;
};
const images = (calls) => calls.filter(([k]) => k === 'drawImage').map(([, img]) => img);
const FEATHER_IMGS = new Set(S.FEATHER_KINDS.map(S.featherSprite));
const feathers = (calls) => images(calls).filter((img) => FEATHER_IMGS.has(img));
const quills = (calls) => images(calls).filter((img) => img === S.quillSprite());
const slotsOn = (part) => V.SLOTS.filter(([p]) => p === part).length;
const KS = Array.from({ length: S.WING_PARTS }, (_, k) => k + 1);
const STRETCHES = KS.flatMap((k) => Array.from({ length: S.WING_STEPS }, (_, s) => S.stretchSprite(k, s)));
const TORN = KS.slice(0, -1).map(S.tornSprite);
// How far the drawn bird reaches across from its body, painted content only (each sprite's own painted bounds, carried through the transforms).
function span(paint, cx) {
  let m = [1, 0, 0, 1, 0, 0];
  const stack = [];
  let reach = 0;
  const ctx = {
    globalAlpha: 1,
    save: () => stack.push(m.slice()),
    restore: () => { m = stack.pop(); },
    translate: (x, y) => { m = [m[0], m[1], m[2], m[3], m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; },
    scale: (x, y) => { m = [m[0] * x, m[1] * x, m[2] * y, m[3] * y, m[4], m[5]]; },
    rotate: (a) => { const [c, s] = [Math.cos(a), Math.sin(a)]; m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, m[2] * c - m[0] * s, m[3] * c - m[1] * s, m[4], m[5]]; },
    drawImage: (img, dx, dy) => {
      const b = img.T.bounds;
      if (!Number.isFinite(b.x0)) return; // the eyes' glow: a gradient, with no painted bounds, and over the head, not the wings
      for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]]) reach = Math.max(reach, Math.abs(m[0] * (x + dx) + m[2] * (y + dy) + m[4] - cx));
    },
  };
  paint(ctx);
  return reach;
}

test('the thirty feathers are its flight feathers: feathersLeft(hp) of them, a kind of Hush in turn, the rest bare quills', () => {
  assert.equal(V.SLOTS.length, B.FEATHERS);
  assert.ok([1, -1].every((side) => KS.every((k) => slotsOn(V.wingPart(side, k)) > 0)), 'along every stretch of both wings');
  const full = feathers(draw(at(bird())));
  assert.deepEqual(full, V.SLOTS.map((_, j) => S.featherSprite(S.FEATHER_KINDS[j % S.FEATHER_KINDS.length])), 'kite, scale, ember, mote, slate in turn');
  const each = B.BIRD_HP / B.FEATHERS;
  for (const hp of [B.BIRD_HP, B.BIRD_HP - each, B.BIRD_HP - each - 1, B.BIRD_HP / 2, each, 1]) {
    const calls = draw(at(bird(hp)));
    assert.deepEqual([feathers(calls).length, quills(calls).length], [B.feathersLeft(hp), B.FEATHERS - B.feathersLeft(hp)], `hp ${hp}: plucked, a quill for each lost`);
  }
});

test('each wing is one wing from the shoulder to its outermost living part: a broken middle part is a torn stretch of quills, a broken tip ends it', () => {
  const [inner, mid, tip] = KS.map((k) => V.wingPart(1, k));
  const torn = bird();
  torn[inner].hp = 0;
  let calls = draw(at(torn));
  assert.ok(images(calls).includes(S.tornSprite(1)), 'the stretch by the shoulder torn, not gone');
  assert.equal(images(calls).filter((c) => STRETCHES.includes(c)).length, B.BIRD_WINGS - 1, 'the rest of the wing on');
  assert.deepEqual([feathers(calls).length, quills(calls).length], [B.FEATHERS - slotsOn(inner), slotsOn(inner)], 'its feathers bare quills');
  const short = bird();
  short[tip].hp = 0;
  calls = draw(at(short));
  assert.deepEqual([images(calls).filter((c) => STRETCHES.includes(c) || TORN.includes(c)).length, feathers(calls).length], [B.BIRD_WINGS - 1, B.FEATHERS - slotsOn(tip)], 'the wing ends at the middle part');
  const stump = bird();
  stump[mid].hp = 0;
  stump[tip].hp = 0;
  stump[B.BIRD_N - 1].hp = 0;
  calls = draw(at(stump));
  assert.equal(feathers(calls).length + quills(calls).length, B.FEATHERS - slotsOn(mid) - slotsOn(tip) - slotsOn(B.BIRD_N - 1), 'nothing past a wing\'s end or on a broken tail');
  assert.ok(!images(calls).includes(S.tailSprite()));
});

test('the drawn wingspan reaches the outermost disc and ends within ALIEN_R of it', () => {
  const parts = bird();
  const outer = Math.max(...parts.map((a) => Math.abs(a.x - parts[0].x)));
  assert.equal(outer, S.WING_PARTS * B.BIRD_WING_DX);
  for (const t of [0, 0.7, 1.4]) {
    for (const cool of [B.BIRD_FAN_COOL, 0]) {
      const reach = span((ctx) => V.drawBird(ctx, bird(B.BIRD_HP, cool), t), parts[0].x);
      assert.ok(reach > outer && reach <= outer + ALIEN_R, `t ${t}, cool ${cool}: ${reach}`);
    }
  }
});

test('a lost feather falls away and fades over FALL_SECS', () => {
  const parts = bird();
  draw(at(parts), 1);
  parts[0].hp -= B.BIRD_HP / B.FEATHERS;
  assert.equal(feathers(draw(at(parts), 1.01)).length, B.FEATHERS, 'the lost one is still seen, falling');
  assert.equal(feathers(draw(at(parts), 1.01 + V.FALL_SECS)).length, B.FEATHERS - 1, 'and is gone');
});

