import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFx } from '../../src/fx/fx.js';
import { applyEvent } from '../../src/fx/react.js';
import { makeRng } from '../../src/core/rng.js';
import { levelById } from '../../src/core/levels.js';
import { HIGHLANDS_PAINTS, PAINTS, WOOD_PAINTS } from '../../src/fx/react-road.js';
import { openLeg } from '../../src/fx/react-story.js';
import { PAL } from '../../src/ui/wander-kit.js';
import { sampleEvent as sample } from '../event-sample.js';

// Leg 4's bursts, run puffs and freed kites take the moor's paints (heather, gorse, moor); the other legs keep theirs.
const onLeg = (id, ev) => {
  const fx = createFx();
  openLeg(fx, levelById(id));
  applyEvent(fx, ev, makeRng(1), { level: levelById(id), ship: { x: 1100, y: 800 } });
  return fx;
};
const colours = (fx) => fx.particles.filter((p) => p.kind !== 'popup').map((p) => p.color);

test("the highlands' paints are the moor's colours (ui/wander-kit.js)", () => {
  assert.deepEqual(HIGHLANDS_PAINTS, [PAL.heather, PAL.gorse, PAL.moor]);
});

test('a seed burst, a run puff and a freed kite use the moor paints on Leg 4, and the other legs\' on theirs', () => {
  for (const type of ['seedBurst', 'runBurst', 'holdBreak']) {
    const moor = colours(onLeg('w22-4', sample(type)));
    assert.ok(moor.length > 0 && moor.every((c) => HIGHLANDS_PAINTS.includes(c)), type);
  }
  const kite = onLeg('w22-4', sample('brushCut')).particles.find((p) => p.kind === 'kite');
  assert.ok(HIGHLANDS_PAINTS.includes(kite.color));
  assert.ok(colours(onLeg('w22-1', sample('runBurst'))).every((c) => PAINTS.includes(c)));
  assert.ok(colours(onLeg('w22-2', sample('runBurst'))).every((c) => WOOD_PAINTS.includes(c)));
});
