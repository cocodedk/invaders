import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POWERS, POWERS_22, SONIC, FLAME, MISSILES, STEALTH, STEALTH_MAX, CHAIN, RICOCHET, BOOMERANG, DRONES, GUN_WEIGHT, powersFor } from '../../src/core/kinds.js';
import { createShip } from '../../src/core/ship.js';
import { levelById } from '../../src/core/levels.js';
import { level, wave, playing, step, pickupOnShip } from './world-kit.js';

const lv = () => level([wave({ rows: 1, cols: 3, roles: ['grunt'] })]);

test("world 22's drop list is the six, the arsenal's four, and the four guns GUN_WEIGHT times each", () => {
  const guns = [CHAIN, RICOCHET, BOOMERANG, DRONES];
  assert.deepEqual(POWERS_22.slice(0, POWERS.length + 4), [...POWERS, SONIC, FLAME, MISSILES, STEALTH]);
  for (const g of guns) assert.equal(POWERS_22.filter((k) => k === g).length, GUN_WEIGHT, g);
  assert.equal(POWERS_22.length, POWERS.length + 4 + guns.length * GUN_WEIGHT);
  assert.deepEqual(powersFor(levelById('w22-3')), POWERS_22);
});

test('every other world keeps its drop list', () => {
  assert.deepEqual(powersFor({ world: 1 }), POWERS);
  assert.deepEqual(powersFor({ world: 21 }), POWERS);
  assert.ok(!powersFor({ world: 18 }).includes(STEALTH));
});

test('a new ship holds no stealth charge', () => {
  assert.equal(createShip().stealthCharges, 0);
});

test('catching stealth adds a charge, keeps the power slot and costs the medal', () => {
  const w = playing(lv());
  w.ship.power = { kind: 'laser', left: 5 };
  pickupOnShip(w, STEALTH);
  step(w);
  assert.equal(w.ship.stealthCharges, 1);
  assert.deepEqual(w.ship.power.kind, 'laser');
  assert.equal(w.ship.reserve, null);
  assert.equal(w.ship.powersUsed, 1);
});

test('stealth charges stop at STEALTH_MAX', () => {
  const w = playing(lv());
  for (let i = 0; i < STEALTH_MAX + 2; i++) { pickupOnShip(w, STEALTH); step(w); }
  assert.equal(w.ship.stealthCharges, STEALTH_MAX);
});
