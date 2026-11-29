import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installCanvas, recorder } from './dom-kit.js';
import { createWorld } from '../../src/core/world.js';
import { levelById } from '../../src/core/levels.js';
import { TROPHIES, CURTAIN_T, THORNS_T, MOTES_T, KITES_T, COIL_T, REBIRTH_T } from '../../src/core/kinds.js';
import { MOTE_N, moteAt } from '../../src/core/trophy-motes.js';
import { KITE_N, KITE_LAG } from '../../src/core/trophy-kites.js';
import { COIL_SEGS } from '../../src/core/trophy-coil.js';
import { TICK } from '../../src/core/kinds.js';

// How the six trophies look: a pickup sprite and a HUD icon each, every effect drawn from cached sprites (no gradient, no shadow blur in a
// frame), nothing drawn without its power, and no colour of them the enemy fire's violet.
installCanvas();
const { drawIcon, drawPickups } = await import('../../src/ui/pickups-view.js');
const { drawArsenal } = await import('../../src/ui/arsenal-view.js');
const { drawBolts } = await import('../../src/ui/shots-wander.js');
const { LOOKS } = await import('../../src/ui/looks/index.js');
const { contrast } = await import('./glass-env-kit.js');
const { PAL } = await import('../../src/ui/wander-kit.js');
const { rgb } = await import('../../src/ui/sprites.js');
const { TROPHY_COLOURS } = await import('../../src/ui/trophy-kit.js');

const LOOK22 = LOOKS[21];
const GRADIENTS = ['createRadialGradient', 'createLinearGradient', 'createConicGradient'];
const MIN_CONTRAST = 3; // WCAG's floor for a graphic against its ground
const MIN_HUE_GAP = 40; // degrees between any trophy colour and the enemy's violet
const RED = '#ff0000'; // pure red, the hue of the arrows the owner took for incoming fire
const hue = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const d = Math.max(r, g, b) - Math.min(r, g, b);
  const h = Math.max(r, g, b) === r ? ((g - b) / d) % 6 : Math.max(r, g, b) === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};
const gap = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
const w22 = () => createWorld(levelById('w22-1'));
const withPower = (kind) => {
  const w = w22();
  w.ship.power = { kind, left: 10 };
  return w;
};
function frame(world, draw = drawArsenal) {
  const { ctx, calls } = recorder();
  draw(ctx, world, LOOK22, 1.3);
  return { calls, ctx, images: calls.filter(([k]) => k === 'drawImage') };
}
const setUp = {
  [CURTAIN_T]: (w) => w,
  [THORNS_T]: (w) => w,
  [MOTES_T]: (w) => { w.ship.motes = Array.from({ length: MOTE_N }, (_, i) => i); return w; },
  [KITES_T]: (w) => { w.ship.kitePath = Array.from({ length: KITE_N * Math.round(KITE_LAG / TICK) + 1 }, (_, i) => ({ x: 900 + i, y: 900 })); return w; },
  [COIL_T]: (w) => w,
  [REBIRTH_T]: (w) => w,
};

test('each trophy draws an icon of its own, apart from every other kind', () => {
  assert.equal(TROPHIES.length, 6);
  const drawn = TROPHIES.map((kind) => {
    const { ctx, calls } = recorder();
    drawIcon(ctx, kind, '#ffffff', 22);
    assert.ok(calls.length > 2, kind + ' draws something');
    return JSON.stringify(calls);
  });
  for (const other of ['spread', 'sonic', 'flame', 'missiles', 'stealth', 'bomb']) {
    const { ctx, calls } = recorder();
    drawIcon(ctx, other, '#ffffff', 22);
    drawn.push(JSON.stringify(calls));
  }
  assert.equal(new Set(drawn).size, drawn.length, 'two kinds draw the same icon');
});

test('each trophy has a tint in the look, apart from every other power, and a falling pickup is a glow and a capsule', () => {
  const tints = Object.values(LOOK22.power);
  assert.equal(new Set(tints).size, tints.length);
  for (const kind of TROPHIES) {
    assert.equal(LOOK22.power[kind], TROPHY_COLOURS[kind], kind + ' takes its tint from the kit');
    const world = w22();
    world.pickups.push({ kind, x: 500, y: 500 });
    const { ctx, calls } = recorder();
    drawPickups(ctx, world, LOOK22, 0);
    assert.ok(calls.filter(([k]) => k === 'drawImage').length >= 2, kind + ': a glow and a capsule');
  }
});

test('no trophy colour is the enemy violet', () => {
  const violet = hue(PAL.violet);
  assert.equal(Object.keys(TROPHY_COLOURS).length, TROPHIES.length);
  for (const [kind, colour] of Object.entries(TROPHY_COLOURS)) assert.ok(gap(hue(colour), violet) >= MIN_HUE_GAP, kind + ' is too near the enemy fire');
});

test('the motes read on the parchment: a contrast of at least 3, and not the enemy fire\'s hue', () => {
  assert.ok(contrast(TROPHY_COLOURS.motes, PAL.parchment) >= MIN_CONTRAST, String(contrast(TROPHY_COLOURS.motes, PAL.parchment)));
  assert.ok(gap(hue(TROPHY_COLOURS.motes), hue(PAL.violet)) >= MIN_HUE_GAP);
  assert.ok(gap(hue(TROPHY_COLOURS.motes), hue(RED)) >= MIN_HUE_GAP, 'red reads as incoming fire'); // the owner, 2026-11-19 and 2026-11-29
  const { ctx } = recorder();
  const modes = [];
  const spy = new Proxy(ctx, { set: (o, k, v) => { if (k === 'globalCompositeOperation') modes.push(v); return Reflect.set(o, k, v); } });
  drawArsenal(spy, setUp[MOTES_T](withPower(MOTES_T)), LOOK22, 1.3);
  assert.ok(!modes.includes('lighter'), 'drawn solid: light added to light would vanish on parchment');
});

test('each effect draws from cached sprites, with no gradient and no shadow blur in a frame, and nothing without its power', () => {
  assert.equal(frame(w22()).calls.length, 0, 'nothing is drawn with no trophy');
  for (const kind of TROPHIES) {
    const f = frame(setUp[kind](withPower(kind)));
    assert.ok(f.images.length >= 1, kind + ' draws a sprite');
    assert.equal(f.calls.filter(([k]) => GRADIENTS.includes(k)).length, 0, kind + ' makes no gradient');
    assert.ok(!('shadowBlur' in f.ctx), kind + ' sets no shadowBlur');
    const idle = frame(setUp[kind](w22()));
    assert.ok(idle.images.length < f.images.length || kind === MOTES_T, kind + ' draws more with its power on');
  }
});

test('the effects draw as many sprites as their parts', () => {
  const sprites = (kind) => frame(setUp[kind](withPower(kind))).images.length;
  assert.equal(sprites(CURTAIN_T), 1);
  assert.equal(sprites(THORNS_T), 1);
  assert.equal(sprites(MOTES_T), MOTE_N);
  assert.equal(sprites(KITES_T), KITE_N, 'a kite each');
  assert.equal(sprites(COIL_T), COIL_SEGS + 1, 'a segment each and a glow on the head');
});

test('a mote in flight is drawn by the trophy, not as a plain bolt', () => {
  const w = withPower(MOTES_T);
  w.shots.push({ pattern: 'mote', x: 800, y: 500, vx: 0, vy: -1000, r: 9, life: 1, dmg: 3 });
  const before = frame(w).images.length;
  const { ctx, calls } = recorder();
  drawBolts(ctx, w.shots);
  assert.equal(calls.length, 0);
  assert.equal(before, 1, 'one glow for the dart');
  assert.equal(typeof moteAt, 'function');
});

test('the effects move with the glider and draw nothing in another world', () => {
  const w = withPower(CURTAIN_T);
  const x = (ship) => { w.ship.x = ship; return frame(w).calls.find(([k]) => k === 'drawImage')[2]; };
  assert.notEqual(x(500), x(900));
  const { ctx, calls } = recorder();
  drawArsenal(ctx, withPower(THORNS_T), LOOKS[0], 1);
  assert.equal(calls.length, 0);
});
