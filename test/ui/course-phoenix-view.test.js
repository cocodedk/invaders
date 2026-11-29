import { test } from 'node:test';
import assert from 'node:assert/strict';
import { made, recorder, tracker, LOOKS, fileRules } from './aliens-bath-kit.js';
import { launched, col } from '../core/course-kit.js';
import { seconds } from '../core/world-kit.js';

// The Cinder Phoenixes drawn (world 22, Leg 6): a body with a hooked beak and a three-flame crest, two broad fingered wings, a three-plume tail, all
// cached sprites; the wings lift before a downbeat, the crest flares through STOOP_WARN, a hit makes it flinch, no part strays far from the core's
// place, and the stoop's pencil line shows from the lock until the dive.
const S = await import('../../src/ui/course-sprites-phoenix.js');
const V = await import('../../src/ui/course-phoenix-view.js');
const P = await import('../../src/core/course-phoenix.js');
const E = await import('../../src/core/course-elder-phoenix.js');
const { LIFE_MAX_PX } = await import('../../src/ui/bosses/life.js');
const { drawAliens } = await import('../../src/ui/aliens/index.js');
const { roleSprites } = await import('../../src/ui/aliens/bake.js');
const { ALIEN_R } = await import('../../src/core/kinds.js');
const w22 = LOOKS[21];

const draw = (world, t = 0) => {
  const r = recorder();
  drawAliens(r.ctx, world, w22, t);
  return r.calls;
};
const images = (calls) => calls.filter(([k]) => k === 'drawImage').map(([, img]) => img);
const part = (i, over = {}) => ({ id: 10 + i, role: 'armored', path: 'phoenix', group: 10, i, x: 600, y: 400, hp: 4, maxHp: 4, t: 0.4, x0: 600, aim: null, ...over });
const at = (parts) => ({ aliens: parts, wrecks: [], saucer: null, level: {}, course: {} });
const boundsOf = (paint) => {
  const b = tracker();
  paint(b.ctx);
  return b.bounds;
};
const ENTRY = { kind: 'air', at: 0, role: 'a', path: 'phoenix', x: col(0.5), pattern: 'rain' };
const flown = (secs) => {
  const w = launched([ENTRY], { starts: ['line'] });
  w.ship.invuln = Infinity;
  w.ship.cooldown = Infinity;
  seconds(w, secs);
  return w;
};
const lines = (calls, x, y) => calls.filter(([k, px, py], j) => k === 'lineTo' && px === x && py === y && calls[j - 1]?.[0] === 'moveTo');

test('the sprites are cached: the body in CREST_STEPS flares, the wing in WING_STEPS lifts, the plume once; every one fits its canvas', () => {
  const body = Array.from({ length: S.CREST_STEPS }, (_, k) => S.bodySprite(k));
  const wing = Array.from({ length: S.WING_STEPS }, (_, k) => S.wingSprite(k));
  assert.equal(new Set([...body, ...wing, S.plumeSprite()]).size, S.CREST_STEPS + S.WING_STEPS + 1, 'one canvas each');
  assert.equal(S.bodySprite(1), body[1], 'baked once');
  assert.equal(S.wingSprite(2), wing[2]);
  assert.ok([...body, ...wing, S.plumeSprite()].every((c) => made.includes(c)));
  const painters = [...body.keys()].map((k) => (g) => S.paintBody(g, k)).concat([...wing.keys()].map((k) => (g) => S.paintWing(g, k)), [S.paintPlume]);
  for (const p of painters) {
    const b = boundsOf(p);
    assert.ok(Math.max(b.x1, b.y1, -b.x0, -b.y0) <= S.PHOENIX_SIZE / 2, 'fits its canvas');
  }
});

test('the body has a hooked beak past its disc and a crest of three flames that grows when it flares', () => {
  assert.equal(S.CREST_FLAMES, 3);
  const calm = boundsOf((g) => S.paintBody(g, 0));
  const flared = boundsOf((g) => S.paintBody(g, S.CREST_STEPS - 1));
  assert.ok(calm.x1 >= Math.max(...S.BEAK.map(([x]) => x)) && calm.x1 > ALIEN_R, 'the beak reaches past the disc that hurts');
  assert.ok(S.BEAK.some(([, y]) => y > 0) && S.BEAK.some(([x]) => x > S.BEAK[0][0]), 'and hooks');
  assert.ok(-flared.x0 > -calm.x0 + 5, 'the crest streams further back flared');
  assert.ok(flared.y1 - flared.y0 > calm.y1 - calm.y0, 'and wider');
  const flames = recorder();
  S.paintBody(flames.ctx, 0);
  assert.equal(flames.calls.filter(([k]) => k === 'fill').length, S.BODY_FILLS, 'one fill a piece');
  const wing = boundsOf((g) => S.paintWing(g, 0));
  assert.ok(wing.y1 - wing.y0 > 2 * ALIEN_R && wing.x1 - wing.x0 > 2 * ALIEN_R, 'a wing is broad');
});

test('the parts: body, two wings, two tail plumes; the elder has four wings and two plumes', () => {
  assert.deepEqual(Array.from({ length: P.PHOENIX_N }, (_, i) => S.partKind(part(i))), ['body', 'wing', 'wing', 'plume', 'plume']);
  assert.deepEqual(Array.from({ length: E.ELDER_PHOENIX_N }, (_, i) => S.partKind(part(i, { elder: true }))), ['body', 'wing', 'wing', 'wing', 'wing', 'plume', 'plume']);
});

test('a phoenix draws its sprites at its parts, not the armored role; wings mirror, the elder draws too', () => {
  const all = Array.from({ length: P.PHOENIX_N }, (_, i) => part(i));
  const calls = draw(at(all));
  const imgs = images(calls);
  assert.ok(imgs.includes(S.bodySprite(0)));
  assert.equal(imgs.filter((c) => [...Array(S.WING_STEPS).keys()].some((k) => S.wingSprite(k) === c)).length, 2, 'two wings');
  assert.equal(imgs.filter((c) => c === S.plumeSprite()).length, 2, 'two plumes');
  assert.ok(!imgs.some((img) => roleSprites(w22, 'armored').body.includes(img)), 'not drawn as the armored role');
  const mirrored = calls.filter(([k, , y]) => k === 'scale' && y === -1).length;
  assert.equal(mirrored, 1, 'one wing is the other turned over');
  const elder = Array.from({ length: E.ELDER_PHOENIX_N }, (_, i) => part(i, { elder: true, orbit: { x: 900, y: 500 }, x0: 1380 }));
  const eimgs = images(draw(at(elder)));
  assert.equal(eimgs.filter((c) => [...Array(S.WING_STEPS).keys()].some((k) => S.wingSprite(k) === c)).length, 4);
  assert.ok(!eimgs.some((img) => roleSprites(w22, 'armored').body.includes(img)));
});

test('the wings lift through the rise of each stroke and drop at the downbeat; they stay up while it rears', () => {
  const a = part(1);
  const lift = (t) => V.phoenixPose(a, t).lift;
  const period = 1 / V.FLAP_RATE;
  const samples = Array.from({ length: 200 }, (_, k) => lift(0.4 + (k * period) / 200));
  const top = Math.max(...samples);
  assert.ok(top > 0.95 && Math.min(...samples) < 0.05, 'from flat to fully lifted');
  const k = samples.indexOf(top);
  assert.ok(samples.slice(0, k).every((v, j, s) => j === 0 || v >= s[j - 1] - 1e-9) || k < 5, 'it rises before the peak');
  assert.ok(samples[(k + 5) % 200] < top - 0.05 || samples[(k + 1) % 200] < top - 0.01, 'and falls at the downbeat');
  const rise = V.FLAP_LIFT_SHARE;
  assert.ok(rise > 0.5 && rise < 1, 'the lift is the slow part of a stroke');
  const warned = (t) => V.phoenixPose(part(1, { t, aim: { x: 700, y: 800 } }), 0).lift;
  assert.equal(warned(P.LOCK_T + 0.1), 1);
  assert.equal(warned(P.LOCK_T + P.STOOP_WARN - 0.01), 1);
  assert.equal(V.wingStep(0), 0);
  assert.equal(V.wingStep(1), S.WING_STEPS - 1);
  const shown = (t) => images(draw(at([part(1, { t, aim: { x: 700, y: 800 } })]))).find((c) => [...Array(S.WING_STEPS).keys()].some((k) => S.wingSprite(k) === c));
  assert.equal(shown(P.LOCK_T + 0.1), S.wingSprite(S.WING_STEPS - 1), 'drawn lifted');
});

test('the crest is calm before the lock, flares through STOOP_WARN to its widest and burns on through the dive', () => {
  const flare = (t) => V.phoenixPose(part(0, { t, aim: t >= P.LOCK_T ? { x: 700, y: 800 } : null }), 0).flare;
  assert.equal(flare(P.LOCK_T - 0.2), 0);
  const [a, b, c] = [flare(P.LOCK_T + 0.1), flare(P.LOCK_T + P.STOOP_WARN / 2), flare(P.LOCK_T + P.STOOP_WARN)];
  assert.ok(0 < a && a < b && b < c && c > 1 - 1e-9);
  const sprite = (t) => images(draw(at([part(0, { t, aim: t >= P.LOCK_T ? { x: 700, y: 800 } : null })])));
  assert.ok(sprite(P.LOCK_T - 0.2).includes(S.bodySprite(0)));
  assert.ok(sprite(P.LOCK_T + P.STOOP_WARN).includes(S.bodySprite(S.CREST_STEPS - 1)));
});

test('a hit makes it flinch back along its way and it settles; nothing is drawn past LIFE_MAX_PX from the core place', () => {
  const body = part(0, { hp: 40, maxHp: 40 });
  const pose = (t) => V.phoenixPose(body, t);
  const calm = pose(5);
  body.hp -= 1;
  const hit = pose(5.01);
  assert.ok(Math.hypot(hit.x - body.x, hit.y - body.y) > Math.hypot(calm.x - body.x, calm.y - body.y) + V.FLINCH_PX / 2, 'thrown back');
  const settled = pose(5 + 10 * V.FLINCH_SECS);
  assert.ok(Math.hypot(settled.x - body.x, settled.y - body.y) <= V.SWAY_PX + 1e-6, 'and rests');
  assert.ok(V.SWAY_PX + V.FLINCH_PX <= LIFE_MAX_PX);
  let worst = 0;
  for (let t = 6; t < 40; t += 0.013) {
    if (Math.round(t * 77) % 11 === 0) body.hp -= 1;
    const p = pose(t);
    worst = Math.max(worst, Math.hypot(p.x - body.x, p.y - body.y));
  }
  assert.ok(worst <= LIFE_MAX_PX, String(worst));
});

test('the stoop line is pencilled from the lock until the dive, from the bird to where it aims', () => {
  const before = flown(P.LOCK_T - 0.3);
  assert.equal(before.aliens.find((a) => a.i === 0).aim, null);
  const locked = flown(P.LOCK_T + 0.1);
  const body = locked.aliens.find((a) => a.i === 0);
  assert.ok(body.aim);
  assert.equal(lines(draw(before), body.aim.x, body.aim.y).length, 0, 'none before the lock');
  assert.equal(lines(draw(locked), body.aim.x, body.aim.y).length, 1, 'one from the lock');
  const warn = flown(P.LOCK_T + P.STOOP_WARN - 0.05);
  assert.equal(lines(draw(warn), warn.aliens.find((a) => a.i === 0).aim.x, warn.aliens.find((a) => a.i === 0).aim.y).length, 1, 'to the end of the warning');
  const dive = flown(P.LOCK_T + P.STOOP_WARN + 0.2);
  const d = dive.aliens.find((a) => a.i === 0);
  assert.equal(lines(draw(dive), d.aim.x, d.aim.y).length, 0, 'gone in the dive');
});

// The strokes of the tail: [fromX, fromY, toX, toY] of every moveTo followed at once by a lineTo.
const strokes = (calls) => calls.flatMap(([k, x, y], j) => (k === 'moveTo' && calls[j + 1]?.[0] === 'lineTo' ? [[x, y, calls[j + 1][1], calls[j + 1][2]]] : []));
const near = (s, p, q) => Math.hypot(s[0] - p.x, s[1] - p.y) < 1e-6 && Math.hypot(s[2] - q.x, s[3] - q.y) < 1e-6;

test('the tail is one streaming tail: a stroke from the body to the first plume and on to the second, under the parts, young and elder', () => {
  for (const [elder, n, first] of [[false, P.PHOENIX_N, 3], [true, E.ELDER_PHOENIX_N, 5]]) {
    const parts = Array.from({ length: n }, (_, i) => part(i, { elder, orbit: { x: 960, y: 400 }, y: 400 + 55 * i, x: 600 + 5 * i }));
    const calls = draw(at(parts));
    const pose = parts.map((a) => V.phoenixPose(a, 0));
    const seen = strokes(calls);
    assert.ok(seen.some((s) => near(s, pose[0], pose[first])), `body to plume 1 (elder ${elder})`);
    assert.ok(seen.some((s) => near(s, pose[first], pose[first + 1])), `plume 1 to plume 2 (elder ${elder})`);
    const at1 = calls.findIndex((c, j) => c[0] === 'moveTo' && Math.hypot(c[1] - pose[0].x, c[2] - pose[0].y) < 1e-6 && calls[j + 1]?.[0] === 'lineTo');
    const ours = new Set([S.plumeSprite(), S.bodySprite(0), S.wingSprite(0), S.wingSprite(1), S.wingSprite(2), S.wingSprite(S.WING_STEPS - 1)]);
    const firstImage = calls.findIndex(([k, img]) => k === 'drawImage' && ours.has(img));
    assert.ok(at1 >= 0 && at1 < firstImage, `drawn before the parts, so the plumes and the body sit on it: ${at1} ${firstImage}`);
  }
  assert.equal(strokes(draw(at([part(0)]))).length, 0, 'a lone body has no tail to draw');
  assert.ok(V.TAIL_RIBBON.widths[0] > V.TAIL_RIBBON.widths[1], 'it tapers');
});

test('the files keep the sprite rules', () => {
  fileRules(assert, ['course-sprites-phoenix.js', 'course-phoenix-view.js']);
});
