import { test } from 'node:test';
import assert from 'node:assert/strict';
import { made, recorder, tracker, LOOKS } from './aliens-bath-kit.js';

// Leg 4's plain art (world 22): a Kite Train's kites are box kites drawn by their own cached sprites inside the disc that hurts them, the string is
// drawn between the live kites of one train, and a gust lane is hatching streaming the way its wind blows. Everything else is drawn as before.
const H = await import('../../src/ui/course-sprites-highlands.js');
const G = await import('../../src/ui/course-gust-view.js');
const M = await import('../../src/ui/aliens/w22-flock.js');
const { craftRole } = await import('../../src/ui/aliens/w22.js');
const { smudgeRole } = await import('../../src/ui/aliens/w22-smudge.js');
const { roleSprites, warmAliens } = await import('../../src/ui/aliens/bake.js');
const { drawAliens } = await import('../../src/ui/aliens/index.js');
const { ALIEN_R, HEIGHT } = await import('../../src/core/kinds.js');
const { SPAWN_Y } = await import('../../src/core/course-kinds.js');
const w22 = LOOKS[21];

const kite = (id, i, over = {}) => ({ id, role: 'gunner', path: 'train', group: 1, i, x: 400 + 30 * i, y: 100 + 60 * i, hp: 2, maxHp: 2, ...over });
const scene = (aliens) => ({ aliens, wrecks: [], saucer: null, level: {}, course: {} });
const draw = (aliens) => {
  const r = recorder();
  drawAliens(r.ctx, scene(aliens), w22, 0);
  return r.calls;
};
const images = (calls) => calls.filter(([k]) => k === 'drawImage').map(([, img]) => img);

test('a train kite draws a box kite sprite, the head its own, cached; other craft keep their roles', () => {
  assert.equal(craftRole(kite(1, 0)), H.TRAIN_HEAD);
  assert.equal(craftRole(kite(2, 3)), H.TRAIN_BODY);
  assert.equal(craftRole({ role: 'grunt', path: 'flock' }), 'mote');
  for (const a of [{ role: 'grunt', path: 'swoop' }, { role: 'gunner', path: 'hang', t: 0, cool: 9 }, { role: 'carrier' }]) assert.equal(craftRole(a), smudgeRole(a));
  const [body, head] = [roleSprites(w22, H.TRAIN_BODY), roleSprites(w22, H.TRAIN_HEAD)];
  assert.equal(roleSprites(w22, H.TRAIN_BODY), body, 'baked once');
  assert.notEqual(body.body[0], head.body[0]);
  assert.ok(body.body.every((c) => made.includes(c)) && head.body.every((c) => made.includes(c)));
  assert.notEqual(body.body[0], roleSprites(w22, 'gunner').body[0]);
  assert.ok(images(draw([kite(1, 0)])).some((img) => head.body.includes(img)), 'the head draws the head');
  assert.ok(images(draw([kite(2, 1)])).some((img) => body.body.includes(img)), 'a body kite draws the box kite');
  assert.ok(!images(draw([kite(2, 1)])).some((img) => roleSprites(w22, 'gunner').body.includes(img)), 'and not the gunner');
  assert.ok(images(draw([{ ...kite(3, 0), path: 'swoop' }])).some((img) => roleSprites(w22, 'gunner').body.includes(img)), 'a kite off the string is as before');
});

test('both box kites lie inside the disc that hurts them, on both beats, and the roles are warmed with the world', () => {
  assert.ok(H.TRAIN_REACH <= ALIEN_R && H.TRAIN_SIZE / 2 >= H.TRAIN_REACH);
  for (const role of H.TRAIN_ROLES) {
    for (const f of [0, 1]) {
      const b = tracker();
      H.trainPainters[role](b.ctx, tracker().ctx, f, '#fff');
      const { x0, x1, y0, y1 } = b.bounds;
      assert.ok(Math.min(x0, y0) >= -H.TRAIN_REACH && Math.max(x1, y1) <= H.TRAIN_REACH, `${role} beat ${f}: ${x0}..${x1}, ${y0}..${y1}`);
    }
  }
  assert.deepEqual(H.TRAIN_ROLES, [H.TRAIN_BODY, H.TRAIN_HEAD]);
  warmAliens(w22);
  for (const role of H.TRAIN_ROLES) assert.equal(roleSprites(w22, role).size, H.TRAIN_SIZE);
});

test('the string runs through the live kites of one train, in their order, and not to the dead or another train', () => {
  const train = [kite(1, 0), kite(2, 1), kite(3, 2, { hp: 0 }), kite(4, 3)];
  const other = [kite(9, 0, { group: 9, x: 1500 }), kite(10, 1, { group: 9, x: 1500 })];
  const calls = draw([...train, ...other]);
  const [from, to] = [calls.filter(([k]) => k === 'moveTo'), calls.filter(([k]) => k === 'lineTo')];
  assert.deepEqual(from.map(([, x, y]) => [x, y]), [[train[0].x, train[0].y], [other[0].x, other[0].y]].map(([x, y]) => [x, y]), 'one string a train, from its first live kite');
  assert.deepEqual(to.map(([, x, y]) => [x, y]), [[train[1].x, train[1].y], [train[3].x, train[3].y], [other[1].x, other[1].y]]);
  assert.equal(calls.filter(([k]) => k === 'stroke').length, 1, 'all strings in one stroke');
  assert.deepEqual(draw([kite(1, 0), kite(2, 1, { hp: 0 })]).filter(([k]) => k === 'lineTo'), [], 'a lone live kite has no string');
  assert.deepEqual(draw([{ id: 1, role: 'grunt', path: 'swoop', x: 1, y: 1, hp: 1, maxHp: 1 }]).filter(([k]) => k === 'lineTo' || k === 'stroke'), [], 'no train, no string');
});

// The dashes a gust lane draws, as [x0, x1, y] each, from its moveTo and lineTo pairs.
const dashes = (calls) => {
  const out = [];
  for (let i = 0; i + 1 < calls.length; i += 2) out.push([calls[i][1], calls[i + 1][1], calls[i][2]]);
  return out;
};
const lane = (at, h, v) => ({ course: { dist: 5000 }, level: { course: { gusts: [[at, h, v]] } } });
const onScreen = (dist, h) => dist + SPAWN_Y - HEIGHT / 2 - h / 2; // the lane's `at` that puts it in the middle of the screen
const gust = (w, t) => {
  const r = recorder();
  G.drawGusts(r.ctx, w, t);
  return r.calls.filter(([k]) => k === 'moveTo' || k === 'lineTo');
};

test('a gust lane is hatching that streams the way its wind blows, rows fixed to the lane, inside the screen and the lane', () => {
  for (const v of [120, -120]) {
    const h = 600;
    const w = lane(onScreen(5000, h), h, v);
    const d = dashes(gust(w, 0));
    assert.ok(d.length > 20, 'a lane of hatching');
    for (const [x0, x1, y] of d) {
      assert.equal(Math.sign(x1 - x0), Math.sign(v), 'each dash points downwind');
      assert.ok(y >= HEIGHT / 2 - h / 2 - 1 && y <= HEIGHT / 2 + h / 2 + 1 && y >= 0 && y <= HEIGHT);
    }
    const later = dashes(gust(w, 0.25));
    assert.equal(later.length, d.length);
    const moved = (later[0][0] - d[0][0] + G.GUST_GAP * 4) % G.GUST_GAP;
    const want = (((v * G.GUST_STREAM * 0.25) % G.GUST_GAP) + G.GUST_GAP) % G.GUST_GAP;
    assert.ok(Math.abs(moved - want) < 1e-6, `streams ${moved} not ${want}`);
    assert.deepEqual(gust(w, 0).length, gust(w, 0).length);
    const ys = new Set(d.map(([, , y]) => y));
    const moreDist = { ...w, course: { dist: 5000 + 1 } };
    assert.ok([...new Set(dashes(gust(moreDist, 0)).map(([, , y]) => y))].every((y, i) => y === [...ys][i] + 1), 'rows ride down with the scroll');
  }
});

test('a lane off the screen, a course without gusts and a calm lane draw nothing', () => {
  assert.equal(gust(lane(onScreen(5000, 600) + 5000, 600, 100), 0).length, 0, 'above');
  assert.equal(gust(lane(onScreen(5000, 600) - 5000, 600, 100), 0).length, 0, 'below');
  assert.equal(gust({ course: { dist: 5000 }, level: { course: {} } }, 0).length, 0);
  assert.equal(gust(lane(onScreen(5000, 600), 600, 0), 0).length, 0, 'no wind, no hatching');
});
