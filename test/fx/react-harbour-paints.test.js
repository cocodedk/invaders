import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFx } from '../../src/fx/fx.js';
import { applyEvent } from '../../src/fx/react.js';
import { makeRng } from '../../src/core/rng.js';
import { ROAD_WORLD, WOOD_PAINTS, HARBOUR_PAINTS } from '../../src/fx/react-road.js';
import { openLeg } from '../../src/fx/react-story.js';
import { levelById } from '../../src/core/levels.js';
import { PAL } from '../../src/ui/wander-kit.js';
import { sampleEvent as sample } from '../event-sample.js';

// Leg 5's seed marks use its paints: harbour vermilion, lamp gold and still water (the wood's stay the wood's).
const WORLD_22 = { level: { world: ROAD_WORLD }, ship: { x: 1100, y: 800 } };
const onLeg = (id, ev) => {
  const fx = createFx();
  openLeg(fx, levelById(id));
  applyEvent(fx, ev, makeRng(1), WORLD_22);
  return fx.particles.filter((p) => p.kind !== 'popup');
};

test("the harbour's paints are vermilion, lamp gold and still water (ui/wander-kit.js)", () => {
  assert.deepEqual(HARBOUR_PAINTS, [PAL.vermilion, PAL.lamp, PAL.water]);
});

test("a seed burst and the flood throw the harbour's paints on Leg 5 and the wood's on Leg 2, and never the other's", () => {
  for (const type of ['seedBurst', 'holdBreak']) {
    const harbour = onLeg('w22-5', sample(type));
    assert.ok(harbour.length > 0 && harbour.every((p) => HARBOUR_PAINTS.includes(p.color)), type);
    const wood = onLeg('w22-2', sample(type));
    assert.ok(wood.length > 0 && wood.every((p) => WOOD_PAINTS.includes(p.color)), type);
  }
});
