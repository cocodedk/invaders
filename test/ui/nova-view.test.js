import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installCanvas, recorder } from './dom-kit.js';
import { NOVA } from '../../src/core/kinds.js';
import { POWER } from '../../src/ui/sfx-power.js';
import { kitFor } from '../../src/ui/sound-data.js';
import { node } from './audio-kit.js';

// How the nova (Leg 7's ring of shots) looks and sounds: a sun-wheel icon, gold bolts, a bright chord.
installCanvas();
const { ICONS22 } = await import('../../src/ui/pickup-arsenal.js');
const { drawBolts, boltSprite, novaBoltSprite } = await import('../../src/ui/shots-wander.js');
const { lookFor } = await import('../../src/ui/looks/index.js');

const look = lookFor({ world: 22 }); // not lookFor(22): that is world 1's look

test('the nova has an icon of its own', () => {
  assert.equal(typeof ICONS22[NOVA], 'function');
});

test('the nova is a warm colour, never one the enemy fire wears', () => {
  const { nova } = look.power;
  assert.ok(nova);
  const enemy = [look.palette.enemy, look.palette.enemyRim];
  assert.ok(enemy.every((c) => c !== nova));
  assert.ok(Object.entries(look.power).every(([k, c]) => k === 'nova' || c !== nova), 'no other power shares it');
});

test('a nova bolt is drawn with the gold sprite, a plain one with the plain sprite', () => {
  const { ctx, calls } = recorder();
  drawBolts(ctx, [{ x: 1, y: 2, vx: 0, vy: -1, nova: true }, { x: 3, y: 4, vx: 0, vy: -1 }]);
  const images = calls.filter(([k]) => k === 'drawImage').map(([, img]) => img);
  assert.equal(images.length, 2);
  assert.equal(images[0], novaBoltSprite());
  assert.equal(images[1], boltSprite());
  assert.notEqual(novaBoltSprite(), boltSprite());
});

// How many oscillators the pickup chime starts for a power kind.
const oscillatorsFor = (kind) => {
  const nodes = [];
  const mk = (k) => () => { const n = node({ kind: k, start() {}, stop() {} }); nodes.push(n); return n; };
  const ctx = {};
  for (const k of ['Gain', 'BiquadFilter', 'Oscillator', 'BufferSource', 'WaveShaper']) ctx[`create${k}`] = mk(k);
  const a = { ctx, t: 1, out: mk('Out')(), noise: {}, kit: kitFor(look.music) };
  POWER.pickup(a, { kind });
  return nodes.filter((x) => x.kind === 'Oscillator').length;
};

test('the nova pickup sounds a chord of its own, not the plain chime', () => {
  assert.notEqual(oscillatorsFor(NOVA), oscillatorsFor('spread'));
});
