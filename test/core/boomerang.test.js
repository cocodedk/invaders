import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOOMERANG_COOLDOWN, BOOMERANG_OUT, BOOMERANG_SPEED, BOOMERANG_LIFE, BOOMERANG_DMG, boomerangShot } from '../../src/core/boomerang.js';
import { BOOMERANG } from '../../src/core/kinds.js';
import { MUZZLE } from '../../src/core/ship.js';
import { level, wave, playing, step, seconds, holdAlien, addAlien, FIRE, TICK, gunTicks } from './world-kit.js';

// The boomerang (world 22): one piercing blade per pull at its own cadence; it flies out BOOMERANG_OUT s, turns, hurts again on the way
// home and is spent when it reaches the glider.
const LOTS = 1000;
const SHIP = { x: 900, y: 950 };
const lv = () => level([wave({ rows: 1, cols: 1, roles: ['grunt'] })]);
function armed() {
  const world = playing(lv());
  Object.assign(world.ship, { ...SHIP, fromX: SHIP.x, fromY: SHIP.y, invuln: Infinity, power: { kind: BOOMERANG, left: 600 } });
  return world;
}
const blades = (world) => world.shots.filter((s) => s.boom !== undefined);
const reach = BOOMERANG_SPEED * BOOMERANG_OUT; // px it flies out

test('a pull throws one blade and the next waits BOOMERANG_COOLDOWN', () => {
  const world = armed();
  holdAlien(world, 100, 100, LOTS);
  step(world, 1, FIRE);
  assert.equal(blades(world).length, 1);
  step(world, gunTicks(BOOMERANG_COOLDOWN) - 1, FIRE);
  assert.equal(blades(world).length, 1);
  step(world, 1, FIRE);
  assert.equal(blades(world).length, 2);
});

test('a blade that reaches the top of the screen turns there, before BOOMERANG_OUT, and is not lost off it', () => {
  const world = armed();
  world.shots.push(boomerangShot({ x: SHIP.x, y: BOOMERANG_SPEED * TICK }));
  step(world, 2);
  const [blade] = blades(world);
  assert.ok(blade.back && blade.vy > 0 && blade.boom < BOOMERANG_OUT, 'it turned at the edge');
  assert.ok(blade.y >= -BOOMERANG_SPEED * TICK, 'at most one step past it');
});

test('it pierces everything on its way out, turns, hurts each again on the way home, and is spent at the glider', () => {
  const world = armed();
  const near = holdAlien(world, SHIP.x, SHIP.y - reach / 3, LOTS);
  const far = addAlien(world, SHIP.x, SHIP.y - (2 * reach) / 3, { hp: LOTS });
  world.shots.push(boomerangShot({ x: SHIP.x, y: SHIP.y - MUZZLE }));
  seconds(world, BOOMERANG_OUT);
  assert.deepEqual([near, far].map((a) => LOTS - a.hp), [BOOMERANG_DMG, BOOMERANG_DMG]);
  assert.equal(blades(world)[0].back, true);
  seconds(world, BOOMERANG_OUT * 2);
  assert.deepEqual([near, far].map((a) => LOTS - a.hp), [2 * BOOMERANG_DMG, 2 * BOOMERANG_DMG]);
  assert.equal(blades(world).length, 0);
});

test('a blade lives BOOMERANG_LIFE at most', () => {
  assert.equal(boomerangShot({ x: 0, y: 0 }).life, BOOMERANG_LIFE);
  assert.ok(BOOMERANG_LIFE > 2 * BOOMERANG_OUT + TICK);
});
