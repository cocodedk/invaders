import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installCanvas, recorder } from './dom-kit.js';
import { CHAIN, RICOCHET, BOOMERANG, DRONES, POWERS_22 } from '../../src/core/kinds.js';
import { DRONE_N } from '../../src/core/drones.js';
import { boomerangShot } from '../../src/core/boomerang.js';
import { CHAIN_FX_SECS } from '../../src/fx/react-guns.js';
import { createFx, stepFx } from '../../src/fx/fx.js';
import { applyEvents } from '../../src/fx/react.js';
import { POWER } from '../../src/ui/sfx-power.js';
import { kitFor } from '../../src/ui/sound-data.js';
import { node } from './audio-kit.js';
import { WIDTH } from '../../src/core/kinds.js';

// The four guns on screen and in the ear: an icon and a tint each, a pop-up name, a switch-on gesture, the blade and the drones, the lightning.
installCanvas();
const { drawIcon } = await import('../../src/ui/pickups-view.js');
const { lookFor } = await import('../../src/ui/looks/index.js');
const { drawGuns, drawChainArcs } = await import('../../src/ui/guns-view.js');
const { drawTridents } = await import('../../src/ui/shots-deep.js');
const { PAL } = await import('../../src/ui/wander-kit.js');

const GUNS = [CHAIN, RICOCHET, BOOMERANG, DRONES];
const look = lookFor({ world: 22 });
const MIN_HUE_GAP = 40; // degrees between a gun's colour and the enemy's violet (as arsenal-view.test.js keeps the arsenal's)
const hue = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = max - min || 1;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};
const draws = (fn) => {
  const { ctx, calls } = recorder();
  fn(ctx);
  return calls;
};
const images = (calls) => calls.filter(([k]) => k === 'drawImage').length;

test('every world 22 power, the guns among them, has an icon and a tint of its own; no gun is near the violet of what hurts', () => {
  const kinds = [...new Set([...POWERS_22, ...GUNS])];
  const icons = kinds.map((k) => JSON.stringify(draws((ctx) => drawIcon(ctx, k, '#ffffff', 22))));
  assert.equal(new Set(icons).size, kinds.length);
  const tints = Object.values(look.power);
  assert.equal(new Set(tints).size, tints.length);
  for (const k of GUNS) {
    const gap = Math.abs(hue(look.power[k]) - hue(PAL.violet));
    assert.ok(Math.min(gap, 360 - gap) >= MIN_HUE_GAP, k);
  }
});

test('the chain lightning pops up as LIGHTNING, the other guns by their own names', () => {
  const name = (kind) => {
    const fx = createFx();
    applyEvents(fx, [{ type: 'pickup', kind, x: 500, y: 700, points: 500 }], () => 0.5, null);
    return fx.popups.map((p) => p.text).join(' ');
  };
  assert.match(name(CHAIN), /LIGHTNING/);
  for (const k of [RICOCHET, BOOMERANG, DRONES]) assert.match(name(k), new RegExp(k.toUpperCase()));
});

// The kinds of the audio nodes a power's switch-on starts, as a signature.
const onSound = (kind) => {
  const nodes = [];
  const mk = (k) => () => { const n = node({ kind: k, start() {}, stop() {} }); nodes.push(n); return n; };
  const ctx = {};
  for (const k of ['Gain', 'BiquadFilter', 'Oscillator', 'BufferSource', 'WaveShaper']) ctx[`create${k}`] = mk(k);
  POWER.powerOn({ ctx, t: 1, out: mk('Out')(), noise: {}, kit: kitFor(look.music) }, { kind });
  return nodes.map((n) => n.kind).join();
};

test('each gun switches on with a gesture of its own, not the fallback fan', () => {
  const sounds = GUNS.map(onSound);
  assert.equal(new Set([...sounds, onSound('spread')]).size, GUNS.length + 1);
});

test('a boomerang is drawn as a blade, not a trident; the drones show only under their power', () => {
  const blade = { ...boomerangShot({ x: 500, y: 500 }), boom: 0.2 };
  const ship = { x: 900, y: 900, power: null };
  assert.equal(images(draws((ctx) => drawGuns(ctx, { shots: [blade], ship, tick: 0 }))), 1);
  assert.equal(images(draws((ctx) => drawTridents(ctx, [blade], 0))), 0);
  const armed = { ...ship, power: { kind: DRONES, left: 9 } };
  assert.equal(images(draws((ctx) => drawGuns(ctx, { shots: [], ship: armed, tick: 0 }))), DRONE_N);
});

test('a chain keeps its path as a lightning stroke for CHAIN_FX_SECS, fading', () => {
  const fx = createFx();
  applyEvents(fx, [{ type: 'chain', path: [{ x: 100, y: 100 }, { x: 300, y: 120 }, { x: 420, y: 260 }] }], () => 0.5, null);
  assert.equal(fx.arcs.length, 1);
  assert.ok(draws((ctx) => drawChainArcs(ctx, fx)).some(([k]) => k === 'stroke'));
  stepFx(fx, CHAIN_FX_SECS + 0.01);
  assert.equal(fx.arcs.length, 0);
  assert.equal(draws((ctx) => drawChainArcs(ctx, fx)).filter(([k]) => k === 'stroke').length, 0);
  assert.ok(WIDTH > 0);
});
