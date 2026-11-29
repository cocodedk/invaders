import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PARTICLES } from '../../src/fx/particles.js';
import { REACTS } from '../../src/fx/react.js';
import { REBIRTH_BURST, REBIRTH_COLOURS, ASH_COLOUR } from '../../src/fx/react-trophy.js';
import { REBIRTH_R } from '../../src/core/trophy-rebirth.js';
import { TROPHY_COLOURS } from '../../src/ui/trophy-kit.js';
import { sampleEvent as sample } from '../event-sample.js';
import { react, ofKind, run } from './fx-kit.js';

// The phoenix's rebirth burst: solid sparks and ash puffs flying out from the glider as far as the burst hurts, in the trophy's own colours.
test('the rebirth event has a reaction', () => assert.ok(REACTS.includes('rebirth')));

test('the burst is sparks and puffs at the glider, in the trophy colours, solid', () => {
  const fx = react(sample('rebirth'));
  const sparks = ofKind(fx, 'spark');
  assert.equal(sparks.length, REBIRTH_BURST.sparks);
  assert.equal(ofKind(fx, 'smoke').length, REBIRTH_BURST.puffs);
  assert.ok(fx.particles.every((p) => !p.additive && [...REBIRTH_COLOURS, ASH_COLOUR].includes(p.color)));
  assert.ok(REBIRTH_COLOURS.includes(TROPHY_COLOURS.rebirth));
  assert.ok(fx.particles.every((p) => p.x === 500 && p.y === 300));
});

test('the sparks reach about as far as the burst hurts', () => {
  const fx = react(sample('rebirth'));
  const fastest = Math.max(...ofKind(fx, 'spark').map((p) => Math.hypot(p.vx, p.vy)));
  const reach = fastest / REBIRTH_BURST.drag;
  assert.ok(reach >= REBIRTH_R * 0.9 && reach <= REBIRTH_R * 1.1, String(reach));
});

test('the burst stays inside the particle cap and dies out', () => {
  const fx = react(sample('rebirth'));
  assert.ok(fx.particles.length <= MAX_PARTICLES);
  run(fx, 3);
  assert.equal(fx.particles.length, 0);
});
