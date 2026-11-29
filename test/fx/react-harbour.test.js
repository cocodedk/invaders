import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFx } from '../../src/fx/fx.js';
import { applyEvent, REACTS } from '../../src/fx/react.js';
import { MAX_PARTICLES } from '../../src/fx/particles.js';
import { makeRng } from '../../src/core/rng.js';
import { GOLDS } from '../../src/fx/react-road.js';
import { CALL_RING, CALL_BURST, RIPPLE, FOLD, HARBOUR_COLOURS, PAPER_GREYS } from '../../src/fx/react-harbour.js';
import { ALLY_COLOURS } from '../../src/ui/course-ally-view.js';
import { PAL } from '../../src/ui/wander-kit.js';
import { sampleEvent as sample } from '../event-sample.js';
import { react, ofKind, run } from './fx-kit.js';

// Leg 5's dragon events as pencil and watercolour: the call rings (gold), a loop slipping off a dragon ripples (graphite), a folding dragon throws
// one shared burst of paper scraps. All solid, nothing additive on parchment.
const SQUARE = [800, 400, 1000, 400, 1000, 600, 800, 600]; // a loop, flat
const loop = (extra = {}) => ({ type: 'lasso', x: 900, y: 500, poly: SQUARE, shots: 0, craft: 0, ground: 0, pickups: 0, ...extra });
const part = (x, y, i, hp = 5) => ({ path: 'dragon', group: 1, i, x, y, hp });
const call = () => ({ type: 'dragonCall', x: 900, y: 500, poly: SQUARE });

test('the harbour colours are the ally view\'s', () => {
  assert.deepEqual(HARBOUR_COLOURS, ALLY_COLOURS);
  assert.ok(PAPER_GREYS.length >= 2);
});

test('the three events have reactions', () => {
  for (const t of ['dragonCall', 'dragonFold']) assert.ok(REACTS.includes(t));
});

test('a call rings the loop: gold rings from the head, and vermilion and gold colour bursts out', () => {
  const fx = react(call(), { level: { world: 22 } });
  assert.equal(fx.rings.length, CALL_RING.rings);
  for (const r of fx.rings) {
    assert.equal(r.kind, 'inkring');
    assert.ok(GOLDS.includes(r.color));
    assert.equal([r.x, r.y].join(), '900,500');
    assert.equal(r.maxR, CALL_RING.maxR);
  }
  assert.equal(fx.flashes.length, 0);
  assert.ok(fx.particles.length >= CALL_BURST.puffs);
  assert.ok(fx.particles.every((p) => !p.additive && HARBOUR_COLOURS.includes(p.color)));
  run(fx, CALL_RING.life + 0.1);
  assert.equal(fx.rings.length, 0, 'the rings fade');
});

test('a loop closed round a dragon that was not called ripples; one round nothing, or round a called dragon, does not', () => {
  const near = { aliens: [part(900, 500, 0), part(940, 500, 1)] };
  const fx = react(loop(), near);
  assert.ok(fx.rings.length === 1 && fx.rings[0].kind === 'inkring' && fx.rings[0].maxR === RIPPLE.maxR);
  assert.equal(fx.rings[0].color, RIPPLE.color);
  assert.equal(react(loop(), { aliens: [part(200, 200, 0)] }).rings.length, 0, 'a dragon outside the loop');
  assert.equal(react(loop(), { aliens: [part(900, 500, 0, 0)] }).rings.length, 0, 'a called dragon has left (hp 0)');
  assert.equal(react(loop(), { aliens: [{ path: 'line', x: 900, y: 500, hp: 3, i: 0 }] }).rings.length, 0, 'not a dragon');
  assert.equal(react(loop()).rings.length, 0, 'no world');
});

test('the ripple is at the body part the loop holds when the head is not in it', () => {
  const fx = react(loop(), { aliens: [part(100, 100, 0), part(950, 450, 3)] });
  assert.equal([fx.rings[0].x, fx.rings[0].y].join(), '950,450');
});

test('the lasso still flashes and sparkles as before', () => {
  const fx = react(loop(), { aliens: [part(900, 500, 0)] });
  assert.equal(fx.loops.length, 1);
  assert.ok(fx.particles.length > 0);
});

test('a fold throws one shared burst of paper scraps, not one per part', () => {
  const fx = react({ ...sample('dragonFold') });
  const pages = ofKind(fx, 'page');
  assert.equal(pages.length, FOLD.pages);
  assert.ok(pages.every((p) => PAPER_GREYS.includes(p.color)));
  assert.equal(fx.rings.length + fx.flashes.length, 0);
  assert.ok(fx.particles.every((p) => !p.additive));
});

test('a fold, many times over, stays under the particle cap', () => {
  const fx = createFx();
  const rng = makeRng(3);
  for (let i = 0; i < 50; i++) applyEvent(fx, { type: 'dragonFold', x: 900, y: 400 }, rng, {});
  assert.ok(fx.particles.length <= MAX_PARTICLES);
});

test('a thinned fx throws fewer scraps', () => {
  const fx = createFx();
  fx.density = 0.5;
  applyEvent(fx, { type: 'dragonFold', x: 900, y: 400 }, makeRng(1), {});
  assert.ok(ofKind(fx, 'page').length < FOLD.pages);
});

test('the palette keeps the harbour\'s lamp gold', () => {
  assert.equal(HARBOUR_COLOURS[1], PAL.gold);
});
