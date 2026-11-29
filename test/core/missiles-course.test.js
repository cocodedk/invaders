import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MISSILE_DMG } from '../../src/core/missiles.js';
import { MISSILES } from '../../src/core/kinds.js';
import { step, seconds, bulletAt, input } from './world-kit.js';
import { launched, turret, put } from './course-kit.js';

// Guided missiles on a course (world 22): the ground can be locked and hit, and a missile flies through an enemy bullet.
const TAP = input({ lock: true });
const SHIP = { x: 900, y: 950 };
const flying = (world) => world.shots.filter((s) => s.pattern === 'missile');
const tap = (world) => { step(world, 1, TAP); step(world); };

test('a missile hits a ground target too', () => {
  const t = turret(SHIP.x, 100);
  const world = launched([t]);
  Object.assign(world.ship, { ...SHIP, fromX: SHIP.x, fromY: SHIP.y, invuln: Infinity, power: { kind: MISSILES, left: 600 } });
  const g = world.course.ground.find((x) => x.kind === 'turret');
  put(world, g, 500);
  step(world);
  tap(world);
  step(world, 1, TAP);
  assert.equal(flying(world).length, 1);
  seconds(world, 2);
  assert.equal(g.hp, 100 - MISSILE_DMG);
});

test('a missile is not spent on an enemy bullet in its way (a course, where bolts break bullets)', () => {
  const world = launched([turret(SHIP.x, 100)]);
  Object.assign(world.ship, { ...SHIP, fromX: SHIP.x, fromY: SHIP.y, invuln: Infinity, power: { kind: MISSILES, left: 600 } });
  put(world, world.course.ground.find((x) => x.kind === 'turret'), 300);
  step(world);
  tap(world);
  step(world, 1, TAP);
  const [m] = flying(world);
  step(world);
  bulletAt(world, m.x, m.y - 40, 0, 0, 10);
  step(world, 4);
  assert.equal(flying(world).length, 1, 'it flies through');
  assert.equal(world.bullets.length, 1, 'and the bullet stands');
});
