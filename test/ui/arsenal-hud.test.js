import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installCanvas, recorder } from './dom-kit.js';
import { POWERS_22, SONIC, FLAME, MISSILES, STEALTH, STEALTH_MAX } from '../../src/core/kinds.js';
import { SUPER_KILLS, SUPER_SECS } from '../../src/core/super-meter.js';
import { createWorld } from '../../src/core/world.js';
import { levelById } from '../../src/core/levels.js';

// World 22's arsenal on screen: a pickup sprite and a HUD icon for each new kind, the meter (world 22 only), the stealth charges, and the
// key hint that shows the first time a power is caught in a level.
installCanvas();
const { drawIcon, drawPickups } = await import('../../src/ui/pickups-view.js');
const { drawHud } = await import('../../src/ui/hud.js');
const { LOOKS } = await import('../../src/ui/looks/index.js');
const { HINT_SECS, hintText, METER_LABEL, METER } = await import('../../src/ui/hud-arsenal.js');
const { LOCK_KEY, STEALTH_KEY, SUPER_KEY } = await import('../../src/ui/input.js');

const NEW = [SONIC, FLAME, MISSILES, STEALTH];
const LOOK22 = LOOKS[21];
const key = (code) => code.replace('Key', '');
const texts = (calls) => calls.filter(([k]) => k === 'fillText').map((c) => c[1]);

function hud(world, state = {}, t = 0) {
  const { ctx, calls } = recorder();
  drawHud(ctx, world, LOOK22, state, t);
  return texts(calls);
}
const w22 = () => createWorld(levelById('w22-1'));

test('each new kind draws an icon of its own in world 22, none of the six standard icons', () => {
  const kinds = [...new Set(POWERS_22), 'bomb', 'life'];
  const drawn = kinds.map((kind) => {
    const { ctx, calls } = recorder();
    drawIcon(ctx, kind, '#ffffff', 22);
    assert.ok(calls.length > 2, kind + ' draws something');
    return JSON.stringify(calls);
  });
  assert.equal(new Set(drawn).size, kinds.length, 'two kinds draw the same icon');
  assert.equal(NEW.length, 4);
});

test('each new kind has a tint of its own in the look, apart from every other power', () => {
  const tints = Object.values(LOOK22.power);
  for (const k of NEW) assert.ok(LOOK22.power[k], k + ' has a tint');
  assert.equal(new Set(tints).size, tints.length);
  for (const k of NEW) assert.notEqual(LOOK22.power[k], LOOK22.palette.enemy, k + ' is never the enemy hue');
});

test('a falling pickup of each new kind is drawn as a sprite, with its own tint', () => {
  for (const kind of NEW) {
    const world = w22();
    world.pickups.push({ kind, x: 500, y: 500 });
    const { ctx, calls } = recorder();
    drawPickups(ctx, world, LOOK22, 0);
    assert.ok(calls.filter(([k]) => k === 'drawImage').length >= 2, kind + ': a glow and a capsule');
  }
});

test('the meter draws in world 22 only', () => {
  assert.ok(hud(w22()).includes(METER_LABEL));
  const other = createWorld(levelById('w1-1'));
  assert.ok(!hud(other).includes(METER_LABEL));
});

test('the meter fills with the kills and drains while the super runs', () => {
  const fill = (set) => {
    const world = w22();
    Object.assign(world.ship, set);
    const { ctx, calls } = recorder();
    drawHud(ctx, world, LOOK22, {}, 0);
    // the bar's frame is the first rect of the meter's height, its fill the second
    return calls.filter(([k, x, y, , h]) => k === 'fillRect' && x === METER.x && y === METER.y && h === METER.h).map((c) => c[3]);
  };
  assert.deepEqual(fill({ meter: 0 }), [METER.w, 0]);
  assert.deepEqual(fill({ meter: SUPER_KILLS / 2 }), [METER.w, METER.w / 2]);
  assert.deepEqual(fill({ meter: SUPER_KILLS }), [METER.w, METER.w]);
  assert.deepEqual(fill({ meter: 0, super: SUPER_SECS / 4 }), [METER.w, METER.w / 4]);
});

test('the stealth charges show as pips, one filled for each held', () => {
  const count = (n) => {
    const world = w22();
    world.ship.stealthCharges = n;
    const { ctx, calls } = recorder();
    drawHud(ctx, world, LOOK22, {}, 0);
    return calls.filter(([k]) => k === 'arc').length;
  };
  assert.equal(count(STEALTH_MAX) - count(0), STEALTH_MAX, 'a pip each, filled, over the empty outlines');
});

test('the stealth pips carry the key\'s letter, as the meter carries its word', () => {
  const world = w22();
  assert.ok(hud(world).includes(STEALTH_KEY.replace('Key', '')), 'a Q beside the pips');
});

test('the key hint shows the first time a power is caught in a level, then not again', () => {
  const world = w22();
  const state = {};
  assert.ok(!hud(world, state, 0).includes(hintText(MISSILES)), 'nothing caught');
  world.ship.power = { kind: MISSILES, left: 10 };
  assert.ok(hud(world, state, 1).includes(hintText(MISSILES)));
  assert.ok(hud(world, state, 1 + HINT_SECS * 0.9).includes(hintText(MISSILES)), 'still up');
  assert.ok(!hud(world, state, 1 + HINT_SECS + 0.1).includes(hintText(MISSILES)), 'it fades');
  world.ship.power = null;
  world.ship.power = { kind: MISSILES, left: 10 };
  assert.ok(!hud(world, state, 30).includes(hintText(MISSILES)), 'the second catch is no news');
  assert.ok(hintText(MISSILES).startsWith(key(LOCK_KEY)));
  assert.ok(hintText(STEALTH).startsWith(key(STEALTH_KEY)));
});

test('a stealth charge caught shows its key; a new level shows the hints again', () => {
  const world = w22();
  const state = {};
  hud(world, state, 0);
  world.ship.stealthCharges = 1;
  assert.ok(hud(world, state, 1).includes(hintText(STEALTH)));
  const next = w22();
  next.ship.power = { kind: MISSILES, left: 10 };
  assert.ok(hud(next, state, 100).includes(hintText(MISSILES)), 'a fresh world, a fresh set');
});

test('the super hint shows when the meter fills, with the super key', () => {
  const world = w22();
  const state = {};
  assert.ok(!hud(world, state, 0).includes(hintText('super')));
  world.ship.meter = SUPER_KILLS;
  assert.ok(hud(world, state, 1).includes(hintText('super')));
  assert.ok(hintText('super').startsWith(key(SUPER_KEY)));
  assert.ok(!hud(world, state, 1 + HINT_SECS + 0.1).includes(hintText('super')));
});

test('the super hint is not drawn while the super runs', () => {
  const world = w22();
  const state = {};
  world.ship.meter = SUPER_KILLS;
  assert.ok(hud(world, state, 1).includes(hintText('super')), 'drawn when the meter fills');
  world.ship.super = SUPER_SECS;
  world.ship.meter = 0;
  assert.ok(!hud(world, state, 1.5).includes(hintText('super')), 'not while it runs');
  world.ship.stealthCharges = 1;
  assert.ok(hud(world, state, 2).includes(hintText(STEALTH)), 'a charge caught during the super still shows its key');
});

test('the sound wave and the flame have no key, so no hint', () => {
  for (const kind of [SONIC, FLAME]) {
    const world = w22();
    world.ship.power = { kind, left: 10 };
    assert.equal(hintText(kind), null);
    assert.ok(hud(world, {}, 0).every((s) => typeof s === 'string'));
  }
});
