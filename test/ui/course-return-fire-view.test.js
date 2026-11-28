import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recorder, LOOKS } from './aliens-bath-kit.js';

// The firebirds the player kindled come back when the last hold has broken: each circles overhead in colour through the flood and the run-out (view only).
const R = await import('../../src/ui/course-return-fire-view.js');
const P = await import('../../src/ui/course-sprites-phoenix.js');
const F = await import('../../src/ui/course-fire-view.js');
const { drawAliens } = await import('../../src/ui/aliens/index.js');
const { WIDTH } = await import('../../src/core/kinds.js');
const w22 = LOOKS[21];

const BODY = F.firebirdSprites().body(P.CREST_STEPS - 1);
const level = { course: { spawns: [{ kind: 'hold' }] } };
const world = (kindled, broken) => ({
  aliens: [], wrecks: [], saucer: null, level, ground: [],
  course: { ally: null, kindled, next: broken ? 1 : 0, ground: broken ? [] : [{ kind: 'gate', holdId: 0, hp: 5 }] },
});
const draw = (w, t = 0) => { const r = recorder(); drawAliens(r.ctx, w, w22, t); return r.calls.filter(([k]) => k === 'drawImage'); };
const PER_BIRD = 5; // two tail plumes, two wings, a body

test('each kindled firebird returns once the last hold has broken, up to the cap', () => {
  for (const n of [1, 2, 3]) assert.equal(draw(world(n, true)).length, n * PER_BIRD, `${n} firebirds`);
  assert.equal(draw(world(R.RETURN_FIRE_MAX + 5, true)).length, R.RETURN_FIRE_MAX * PER_BIRD);
});

test('they are in colour: the body is the firebird\'s tinted sprite, not the phoenix\'s grey', () => {
  const imgs = draw(world(2, true)).map(([, img]) => img);
  assert.equal(imgs.filter((i) => i === BODY).length, 2);
});

test('nothing returns before the hold breaks, or when none was kindled', () => {
  assert.equal(draw(world(2, false)).length, 0);
  assert.equal(draw(world(0, true)).length, 0);
});

test('Legs 1 to 5 (no course.kindled) draw nothing extra', () => {
  const w = world(0, true);
  delete w.course.kindled;
  assert.equal(draw(w).length, 0);
});

test('the circle keeps each bird overhead, on screen, moving with time, and spreads the birds apart', () => {
  const a = R.returnFirebird(0, 2, 0);
  const b = R.returnFirebird(0, 2, 1);
  for (const p of [a, b]) assert.ok(p.x > 0 && p.x < WIDTH && p.y > 0 && p.y < R.RETURN_FIRE_Y + R.RETURN_FIRE_RY + 1);
  assert.notEqual(a.x, b.x);
  const c = R.returnFirebird(1, 2, 0);
  assert.ok(Math.hypot(a.x - c.x, a.y - c.y) > 100);
});

test('a bird heads along the circle: its heading turns as it flies round', () => {
  assert.notEqual(R.returnFirebird(0, 1, 0).heading, R.returnFirebird(0, 1, 1).heading);
});
