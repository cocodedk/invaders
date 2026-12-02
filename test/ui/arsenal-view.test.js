import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installCanvas, recorder } from './dom-kit.js';
import { createWorld } from '../../src/core/world.js';
import { levelById } from '../../src/core/levels.js';
import { SONIC_LIFE, sonicArc } from '../../src/core/sonic.js';
import { lockables, launchAt } from '../../src/core/missiles.js';
import { AFTERBURN_SECS } from '../../src/core/flame.js';

// How world 22's arsenal looks: every weapon draws from cached sprites (no gradient, no shadow blur in a frame), the flame stays within its
// particle budget, a stealthed ship is faint, and none of it is the violet of the enemy's fire.
installCanvas();
const { drawArsenal } = await import('../../src/ui/arsenal-view.js');
const { drawShip } = await import('../../src/ui/ship-view.js');
const { drawBolts } = await import('../../src/ui/shots-wander.js');
const { LOOKS } = await import('../../src/ui/looks/index.js');
const { PAL } = await import('../../src/ui/wander-kit.js');
const { rgb } = await import('../../src/ui/sprites.js');
const { ARSENAL, FLAME_PARTICLES, STEALTH_ALPHA, SUPER_SPARKS } = await import('../../src/ui/arsenal-kit.js');

const LOOK22 = LOOKS[21];
const GRADIENTS = ['createRadialGradient', 'createLinearGradient', 'createConicGradient'];
const MIN_HUE_GAP = 40; // degrees between any arsenal colour and the enemy's violet
const hue = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const d = Math.max(r, g, b) - Math.min(r, g, b);
  const h = Math.max(r, g, b) === r ? ((g - b) / d) % 6 : Math.max(r, g, b) === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};
const gap = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
const w22 = () => {
  const w = createWorld(levelById('w22-1'));
  w.aliens.push({ id: 7, x: w.ship.x, y: w.ship.y - 200, hp: 2 });
  return w;
};
function frame(world, draw = drawArsenal) {
  const { ctx, calls } = recorder();
  draw(ctx, world, LOOK22, 1.3);
  return { calls, ctx, images: calls.filter(([k]) => k === 'drawImage') };
}
const noGradient = ({ calls, ctx }) => {
  assert.equal(calls.filter(([k]) => GRADIENTS.includes(k)).length, 0);
  assert.ok(!('shadowBlur' in ctx), 'no shadowBlur set');
};

test('each weapon draws something, from sprites, with no gradient and no shadow blur in a frame', () => {
  const idle = frame(w22());
  assert.equal(idle.calls.length, 0, 'nothing is drawn with no weapon on');
  const set = {
    sonic: (w) => w.shots.push(sonicArc({ x: w.ship.x, y: w.ship.y - 60 })),
    missile: (w) => launchAt(w, ['a7']),
    flame: (w) => { w.ship.flame = true; },
    lock: (w) => { w.ship.lock = { t: 0.5, ids: ['a7'], cd: 0 }; },
    stealth: (w) => { w.ship.stealth = 3; w.ship.decoy = { x: 900, y: 800 }; },
    super: (w) => { w.ship.super = 3; },
  };
  for (const [name, on] of Object.entries(set)) {
    const w = w22();
    on(w);
    const f = frame(w);
    assert.ok(f.images.length > 0, name + ' draws a sprite');
    noGradient(f);
  }
  assert.equal(Object.keys(set).length, 6);
});

test("the flame's puffs stay within FLAME_PARTICLES, and only while it is lit", () => {
  const w = w22();
  w.ship.flame = true;
  const f = frame(w);
  assert.equal(f.images.length, FLAME_PARTICLES);
  w.ship.flame = false;
  assert.equal(frame(w).images.length, 0);
});

test('the lock sweep rings the locked target, and only that one', () => {
  const w = w22();
  w.aliens.push({ id: 8, x: w.ship.x + 100, y: w.ship.y - 300, hp: 2 });
  assert.equal(lockables(w).length, 2);
  w.ship.lock = { t: 0.5, ids: ['a8'], cd: 0 };
  const f = frame(w);
  assert.equal(f.images.length, 1);
  assert.deepEqual(f.calls.find(([k]) => k === 'translate').slice(1), [w.ship.x + 100, w.ship.y - 300]);
});

test('the super draws its sparks and a glow', () => {
  const w = w22();
  w.ship.super = 2;
  assert.equal(frame(w).images.length, SUPER_SPARKS + 1);
});

test('the sound wave fades as it ages and is drawn as its width says', () => {
  const w = w22();
  const arc = sonicArc({ x: 900, y: 500 });
  w.shots.push(arc);
  const alpha = (life) => { arc.life = life; return frame(w).images[0].alpha; };
  assert.ok(alpha(SONIC_LIFE) >= alpha(SONIC_LIFE / 10));
  arc.r = 100;
  assert.equal(frame(w).images[0][4], 200);
});

test("the plain bolt's drawer leaves the arcs and missiles to the arsenal", () => {
  const w = w22();
  w.shots.push(sonicArc({ x: 900, y: 500 }));
  launchAt(w, ['a7']);
  const { ctx, calls } = recorder();
  drawBolts(ctx, w.shots);
  assert.equal(calls.length, 0);
});

test('a stealthed ship is drawn faint, and an open one is not', () => {
  const maxAlpha = (stealth) => {
    const w = w22();
    w.ship.stealth = stealth;
    const { ctx, calls } = recorder();
    drawShip(ctx, w, LOOK22, 1.3);
    return Math.max(...calls.filter(([k]) => k === 'drawImage').map((c) => c.alpha));
  };
  assert.ok(maxAlpha(0) > STEALTH_ALPHA);
  assert.ok(maxAlpha(3) <= STEALTH_ALPHA);
});

test("nothing of the arsenal is drawn outside world 22, and no colour of it is the enemy's violet", () => {
  const w = w22();
  Object.assign(w.ship, { flame: true, super: 2, stealth: 2, decoy: { x: 1, y: 1 } });
  const { ctx, calls } = recorder();
  drawArsenal(ctx, w, LOOKS[0], 1);
  assert.equal(calls.length, 0);
  const violet = hue(PAL.violet);
  for (const [name, colour] of Object.entries(ARSENAL)) {
    if (name === 'edge' || Number.isNaN(hue(colour))) continue; // the pencil is grey and white is no hue
    assert.ok(gap(hue(colour), violet) >= MIN_HUE_GAP, name + ' is too near the enemy fire');
  }
});

test('whatever the flame touched is drawn burning while it burns on, from sprites, and fades as its burning runs out', () => {
  const lit = (burning) => {
    const w = w22();
    w.aliens[w.aliens.length - 1].burning = burning;
    const f = frame(w);
    noGradient(f);
    return { n: f.images.length, alpha: Math.max(0, ...f.images.map((c) => c.alpha)) };
  };
  assert.equal(lit(0).n, 0, 'nothing burns, nothing is drawn');
  assert.ok(lit(AFTERBURN_SECS).n > 0, 'a burning craft is drawn on fire');
  assert.ok(lit(AFTERBURN_SECS / 4).alpha < lit(AFTERBURN_SECS).alpha, 'fainter as its burning runs out');
  const w = w22();
  Object.assign(w.aliens[w.aliens.length - 1], { burning: AFTERBURN_SECS, hp: 0 });
  assert.equal(frame(w).images.length, 0, 'a dead craft burns no more');
});
