import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFx } from '../../src/fx/fx.js';
import { applyEvent, REACTS } from '../../src/fx/react.js';
import { MAX_PARTICLES } from '../../src/fx/particles.js';
import { makeRng } from '../../src/core/rng.js';
import { PAINTS, GRAPHITE, FREED_LIFE, KITE, STRING, PUFF } from '../../src/fx/react-road.js';
import { sampleEvent as sample } from '../event-sample.js';
import { react, ofKind, run } from './fx-kit.js';

// A cut kite (Leg 4's brush, core 'brushCut') turns to colour and flies free; a wet run's mark ('runBurst') puffs colour.
const plain = (fx) => fx.flashes.length + fx.rings.length === 0 && fx.particles.every((p) => !p.additive);

test('both brush events have a reaction', () => {
  assert.ok(REACTS.includes('brushCut') && REACTS.includes('runBurst'));
});

test('a cut kite sends up one coloured kite that spins away rising, trailing its string, and fades by FREED_LIFE', () => {
  const fx = react({ ...sample('brushCut'), x: 700, y: 500 });
  const kites = ofKind(fx, 'kite');
  assert.equal(kites.length, 1);
  assert.ok(PAINTS.includes(kites[0].color) && kites[0].vy < 0 && kites[0].life === FREED_LIFE && kites[0].size === KITE.size);
  const string = ofKind(fx, 'debris');
  assert.equal(string.length, STRING.chips);
  assert.ok(string.every((p) => p.color === GRAPHITE && p.life === STRING.life && p.life < FREED_LIFE));
  assert.ok(kites[0].y <= 500 - KITE.lift + 1e-9 && string.every((p) => p.y <= 500 && p.y >= kites[0].y), 'above the cut, the string between');
  assert.ok(plain(fx));
  assert.ok(fx.particles.every((p) => Math.abs(p.x - 700) <= KITE.spread));
  run(fx, FREED_LIFE + 0.1);
  assert.equal(fx.particles.length, 0, 'faded');
});

test('a run burst is a small puff of paint colour, plain and solid', () => {
  const fx = react({ ...sample('runBurst'), x: 800, y: 600 });
  assert.equal(fx.particles.length, PUFF.puffs);
  assert.ok(fx.particles.every((p) => p.kind === 'smoke' && PAINTS.includes(p.color)));
  assert.ok(plain(fx));
});

test('a storm of cuts and bursts stays under the particle cap, and density thins them', () => {
  const fx = createFx();
  const rng = makeRng(2);
  for (let i = 0; i < 200; i++) applyEvent(fx, sample(i % 2 ? 'brushCut' : 'runBurst'), rng);
  assert.equal(fx.particles.length, MAX_PARTICLES);
  const full = react(sample('brushCut')).particles.length;
  const thin = createFx();
  thin.density = 0.5;
  applyEvent(thin, sample('brushCut'), makeRng(1));
  assert.ok(thin.particles.length < full);
});
