import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installCanvas, recorder } from './dom-kit.js';
import { bolt } from '../../src/core/ship.js';
import { CHAIN_RANGE } from '../../src/core/chain.js';

// The chain lightning on screen (world 22): its bolt is a crackling zigzag that flickers as it flies, not the plain bolt, and a fork as long as
// the lightning reaches crackles all along, not bent once.
installCanvas();
const { drawBolts, boltSprite, lightningSprite } = await import('../../src/ui/shots-wander.js');
const { drawChainArcs } = await import('../../src/ui/guns-view.js');

const imageOf = (shot) => {
  const { ctx, calls } = recorder();
  drawBolts(ctx, [shot]);
  return calls.find(([k]) => k === 'drawImage')[1];
};
const LIVES = Array.from({ length: 30 }, (_, i) => i / 60); // a half-second of the shot's life, a tick at a time

test('a chain bolt is drawn as lightning, flickering between its shapes; a plain bolt stays the plain sprite', () => {
  const plain = bolt(500, 500, 0, -1400);
  assert.equal(imageOf(plain), boltSprite());
  const seen = new Set(LIVES.map((life) => imageOf({ ...plain, chain: true, life })));
  assert.ok(seen.size > 1, 'it flickers');
  for (const img of seen) {
    assert.notEqual(img, boltSprite());
    assert.ok([0, 1, 2].some((i) => lightningSprite(i) === img));
  }
});

test('a fork as long as the lightning reaches is drawn with a bend every few dozen px, not one', () => {
  const { ctx, calls } = recorder();
  drawChainArcs(ctx, { arcs: [{ points: [{ x: 100, y: 500 }, { x: 100 + CHAIN_RANGE, y: 500 }], life: 0.1, max: 0.2 }] });
  const bends = calls.filter(([k]) => k === 'lineTo').length - 1; // the last lineTo is the end
  assert.ok(bends >= CHAIN_RANGE / 60, `${bends} bends`);
});
