import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFx } from '../../src/fx/fx.js';
import { applyEvent, REACTS } from '../../src/fx/react.js';
import { MAX_PARTICLES } from '../../src/fx/particles.js';
import { makeRng } from '../../src/core/rng.js';
import { GOLDS } from '../../src/fx/react-road.js';
import { KINDLE, FIREFLIES, FOLD_ASH, ASH_GREYS, STEAM, KILN_ROSES } from '../../src/fx/react-kilns.js';
import { KILN_ROSE } from '../../src/ui/course-fire-view.js';
import { sampleEvent as sample } from '../event-sample.js';
import { react, ofKind, run } from './fx-kit.js';

// Leg 6's events in pencil and firelight: a kindle erupts in gold and kiln rose (a freed bird rises and bursts into fireflies), a phoenix folds in
// one shared burst of ash flakes, a coal going out is a puff of steam. All solid, nothing additive on parchment.
const kindle = (freed) => ({ ...sample('kindle'), freed });

test('the three events have reactions', () => {
  for (const t of ['kindle', 'phoenixFold', 'emberOut']) assert.ok(REACTS.includes(t), t);
});

test('the kiln rose is the firebird view\'s', () => {
  assert.ok(KILN_ROSES.includes(KILN_ROSE));
});

test('a kindle erupts in gold sparks and kiln rose, solid, at the heap', () => {
  const fx = react(kindle(false));
  const sparks = ofKind(fx, 'spark');
  assert.equal(sparks.length, KINDLE.sparks);
  assert.ok(sparks.every((p) => !p.additive && [...GOLDS, ...KILN_ROSES].includes(p.color)));
  assert.ok(sparks.some((p) => GOLDS.includes(p.color)));
  assert.ok(fx.particles.every((p) => Math.hypot(p.x - 500, p.y - 300) <= KINDLE.spread * Math.SQRT2 + 1));
  assert.equal(fx.flashes.length, 0);
  assert.equal(ofKind(fx, 'smoke').length, KINDLE.puffs);
});

test('a freed one also rises and bursts into fireflies, which drift up', () => {
  const plain = react(kindle(false)).particles.length;
  const fx = react(kindle(true));
  const flies = ofKind(fx, 'spark').filter((p) => p.gravity < 0);
  assert.equal(flies.length, FIREFLIES.n);
  assert.equal(fx.particles.length, plain + FIREFLIES.n);
  assert.ok(flies.every((p) => GOLDS.includes(p.color) && p.life >= FIREFLIES.life[0]));
  assert.equal(react(kindle(false)).particles.filter((p) => p.gravity < 0).length, 0);
  const y0 = flies[0].y;
  run(fx, 0.5);
  assert.ok(fx.particles.some((p) => p.gravity < 0 && p.y < y0));
});

test('a fold throws one shared burst of grey ash flakes, not one a part', () => {
  const fx = react(sample('phoenixFold'));
  const flakes = ofKind(fx, 'page');
  assert.equal(flakes.length, FOLD_ASH.flakes);
  assert.ok(flakes.every((p) => ASH_GREYS.includes(p.color) && !p.additive));
  assert.equal(fx.rings.length + fx.flashes.length, 0);
});

test('a fold, many times over, stays under the particle cap; a thinned fx throws fewer', () => {
  const fx = createFx();
  const rng = makeRng(3);
  for (let i = 0; i < 50; i++) applyEvent(fx, { type: 'phoenixFold', x: 900, y: 400, reborn: false }, rng, {});
  assert.ok(fx.particles.length <= MAX_PARTICLES);
  const thin = createFx();
  thin.density = 0.5;
  applyEvent(thin, sample('phoenixFold'), makeRng(1), {});
  assert.ok(ofKind(thin, 'page').length < FOLD_ASH.flakes);
});

test('a coal going out is a puff of steam that rises and fades', () => {
  const fx = react(sample('emberOut'));
  const puffs = ofKind(fx, 'smoke');
  assert.equal(puffs.length, STEAM.puffs);
  assert.ok(puffs.every((p) => p.vy < 0 && !p.additive));
  assert.equal(fx.particles.length, STEAM.puffs);
  run(fx, STEAM.life[1] + 0.1);
  assert.equal(fx.particles.length, 0);
});
