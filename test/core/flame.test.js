import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLAME_RANGE, FLAME_HALF, FLAME_DPS, AFTERBURN_SECS, AFTERBURN_DPS } from '../../src/core/flame.js';
import { MUZZLE } from '../../src/core/ship.js';
import { FLAME } from '../../src/core/kinds.js';
import { level, wave, playing, step, holdAlien, addAlien, FIRE, IDLE, TICK } from './world-kit.js';
import { launched, turret, put } from './course-kit.js';
import { stateHash } from '../../src/core/state-hash.js';

// The flame thrower (world 22): with fire held, a cone from the muzzle burns every target in it at FLAME_DPS and fires no bolt.
const TICKS = 30;
const LOTS = 1000;
const lv = () => level([wave({ rows: 1, cols: 1, roles: ['grunt'] })]);
const SHIP = { x: 900, y: 900 };
const muzzleY = SHIP.y - MUZZLE;
const burnt = (a) => LOTS - a.hp;
const expected = FLAME_DPS * TICKS * TICK;

function flameWorld() {
  const world = playing(lv());
  Object.assign(world.ship, { ...SHIP, invuln: Infinity, power: { kind: FLAME, left: 60 } });
  return world;
}
// A point FLAME_RANGE * frac from the muzzle, angle rad off straight up.
const place = (frac, angle) => ({ x: SHIP.x + Math.sin(angle) * FLAME_RANGE * frac, y: muzzleY - Math.cos(angle) * FLAME_RANGE * frac });

test('a target in the cone takes FLAME_DPS a second, ones just outside the range or the angle take none', () => {
  const world = flameWorld();
  const inside = holdAlien(world, 0, 0, LOTS);
  const edge = addAlien(world, 0, 0, { hp: LOTS });
  const far = addAlien(world, 0, 0, { hp: LOTS });
  const wide = addAlien(world, 0, 0, { hp: LOTS });
  const behind = addAlien(world, 0, 0, { hp: LOTS });
  Object.assign(inside, place(0.5, 0));
  Object.assign(edge, place(0.95, FLAME_HALF * 0.95));
  Object.assign(far, place(1.1, 0));
  Object.assign(wide, place(0.5, FLAME_HALF * 1.2));
  Object.assign(behind, { x: SHIP.x, y: SHIP.y + 100 });
  step(world, TICKS, FIRE);
  assert.ok(Math.abs(burnt(inside) - expected) <= 1, `in the cone: burnt ${burnt(inside)}, expected about ${expected}`);
  assert.ok(Math.abs(burnt(edge) - expected) <= 1, 'near the cone\'s edge');
  assert.equal(burnt(far), 0, 'past the range');
  assert.equal(burnt(wide), 0, 'outside the angle');
  assert.equal(burnt(behind), 0, 'behind the muzzle');
  assert.equal(world.ship.flame, true);
});

test('no bolt is fired while it burns, and it is off without fire held', () => {
  const world = flameWorld();
  const a = holdAlien(world, 0, 0, LOTS);
  Object.assign(a, place(0.5, 0));
  step(world, TICKS, FIRE);
  assert.equal(world.shots.length, 0);
  step(world, TICKS, IDLE);
  assert.equal(world.ship.flame, false);
});

test('a ground target in the cone burns too', () => {
  const t = turret(900, 100);
  const world = launched([t]);
  Object.assign(world.ship, { ...SHIP, invuln: Infinity, power: { kind: FLAME, left: 60 } });
  const g = world.course.ground.find((x) => x.kind === 'turret');
  put(world, g, muzzleY - FLAME_RANGE / 2);
  step(world);
  const hp = g.hp;
  step(world, TICKS * 2, FIRE);
  assert.equal(world.shots.length, 0, 'no bolt did it');
  assert.ok(Math.abs(hp - g.hp - FLAME_DPS * TICKS * 2 * TICK) <= 1, 'the turret burnt at FLAME_DPS');
});

test('in a course whatever the cone touched burns on for AFTERBURN_SECS at AFTERBURN_DPS after fire is released, then stops', () => {
  const world = launched([turret(SHIP.x)]);
  Object.assign(world.ship, { ...SHIP, invuln: Infinity, power: { kind: FLAME, left: 60 } });
  const g = world.course.ground.find((x) => x.kind === 'turret');
  put(world, g, muzzleY - FLAME_RANGE / 2);
  step(world);
  const craft = addAlien(world, 0, 0, { hp: LOTS });
  g.hp = LOTS;
  step(world, 1, FIRE);
  Object.assign(craft, place(0.5, 0), { vx: 0, vy: 0 });
  step(world, TICKS, FIRE);
  const [air, ground] = [LOTS - craft.hp, LOTS - g.hp];
  assert.ok(craft.burning > 0 && g.burning > 0, 'both are set burning');
  step(world, Math.round(AFTERBURN_SECS / TICK) + TICKS, IDLE);
  const after = AFTERBURN_DPS * AFTERBURN_SECS;
  assert.ok(Math.abs(LOTS - craft.hp - air - after) <= 1, `the craft burnt on ${LOTS - craft.hp - air}, expected about ${after}`);
  assert.ok(Math.abs(LOTS - g.hp - ground - after) <= 1, `the turret burnt on ${LOTS - g.hp - ground}, expected about ${after}`);
  assert.equal(craft.burning, 0);
  assert.equal(g.burning, 0);
});

test('the afterburn left on a craft or a ground object is in the state hash while it burns, and nothing once it is out', () => {
  const world = launched([turret(SHIP.x)]);
  const g = world.course.ground.find((x) => x.kind === 'turret');
  const craft = addAlien(world, 0, 0, { hp: LOTS });
  const plain = stateHash(world);
  for (const o of [craft, g]) {
    o.burning = AFTERBURN_SECS;
    assert.notEqual(stateHash(world), plain, 'a burning one hashes apart');
    o.burning = 0;
    assert.equal(stateHash(world), plain, 'a burnt-out one hashes as one never lit');
  }
});
