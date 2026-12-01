import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DRONE_N, DRONE_R, DRONE_SPIN, dronesOf } from '../../src/core/drones.js';
import { DRONES, TICK, WIDTH } from '../../src/core/kinds.js';
import { TAU, angleTo, wrapAngle } from '../../src/core/math.js';
import { SUPER_KILLS, SUPER_SECS } from '../../src/core/super-meter.js';
import { level, wave, playing, step, seconds, input, holdAlien, FIRE } from './world-kit.js';
import { launched } from './course-kit.js';

// Drones (world 22): DRONE_N drones circle the glider under the power, and each trigger pull sends one bolt from each at the nearest live
// air craft on screen, straight up when there is none.
const LOTS = 1000;
const NEAR = 1e-9;
const SHIP = { x: 900, y: 950 };
const lv = () => level([wave({ rows: 1, cols: 1, roles: ['grunt'] })]);
function armed(kind = DRONES) {
  const world = playing(lv());
  Object.assign(world.ship, { ...SHIP, fromX: SHIP.x, fromY: SHIP.y, invuln: Infinity, power: { kind, left: 600 } });
  return world;
}
const droneBolts = (world) => { // the bolts fired this tick from where the drones are (a fired bolt waits a tick before it moves)
  const at = dronesOf(world.ship, world.tick);
  return world.shots.filter((s) => at.some((d) => d.x === s.x && d.y === s.y));
};

test('no drones without the power; under it DRONE_N on the circle, evenly spaced, turning DRONE_SPIN with the tick', () => {
  assert.deepEqual(dronesOf({ ...SHIP, alive: true, power: { kind: 'rapid', left: 9 } }, 0), []);
  const ship = { ...SHIP, alive: true, power: { kind: DRONES, left: 9 } };
  const now = dronesOf(ship, 0);
  const next = dronesOf(ship, 1);
  assert.equal(now.length, DRONE_N);
  for (const d of now) assert.ok(Math.abs(Math.hypot(d.x - SHIP.x, d.y - SHIP.y) - DRONE_R) < NEAR);
  const angles = now.map((d) => angleTo(SHIP, d));
  assert.ok(Math.abs(wrapAngle(angles[1] - angles[0]) - wrapAngle(TAU / DRONE_N)) < NEAR);
  assert.ok(Math.abs(wrapAngle(angleTo(SHIP, next[0]) - angles[0]) - DRONE_SPIN * TICK) < NEAR);
});

test('a pull sends one bolt from each drone at the nearest live air craft on screen', () => {
  const world = armed();
  const target = holdAlien(world, 400, 300, LOTS);
  step(world, 1, FIRE);
  const bolts = droneBolts(world);
  assert.equal(bolts.length, DRONE_N);
  for (const b of bolts) assert.ok(Math.abs(wrapAngle(Math.atan2(b.vy, b.vx) - angleTo(b, target))) < 1e-6);
});

test('with nothing on screen the drones fire straight up; without the power they do not fire', () => {
  const world = armed();
  holdAlien(world, WIDTH + 100, 300, LOTS);
  step(world, 1, FIRE);
  assert.ok(droneBolts(world).length === DRONE_N && droneBolts(world).every((b) => b.vx === 0 && b.vy < 0));
  const plain = armed('rapid');
  holdAlien(plain, 400, 300, LOTS);
  step(plain, 1, FIRE);
  assert.equal(droneBolts(plain).length, 0);
});

test('the drones go aside with the power while the super runs and come back after it; none circle a glider that is down', () => {
  const world = launched([]);
  Object.assign(world.ship, { ...SHIP, fromX: SHIP.x, fromY: SHIP.y, invuln: Infinity, meter: SUPER_KILLS, power: { kind: DRONES, left: 600 } });
  step(world, 1, input({ super: true }));
  assert.ok(world.ship.super > 0, 'the super runs');
  assert.deepEqual(dronesOf(world.ship, world.tick), []);
  seconds(world, SUPER_SECS + TICK);
  assert.equal(dronesOf(world.ship, world.tick).length, DRONE_N, 'back with the power');
  world.ship.alive = false;
  assert.deepEqual(dronesOf(world.ship, world.tick), []);
});
