import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RICOCHET_DEG, RICOCHET_BOUNCES, RICOCHET_LIFE, bounce } from '../../src/core/ricochet.js';
import { RICOCHET, WIDTH, HEIGHT } from '../../src/core/kinds.js';
import { bolt, SHOT_SPEED } from '../../src/core/ship.js';
import { level, wave, playing, step, holdAlien, FIRE, TICK } from './world-kit.js';

// Ricochet (world 22): two bolts per pull, RICOCHET_DEG either side of straight up, that bounce off the screen's edges RICOCHET_BOUNCES
// times and live RICOCHET_LIFE.
const LOTS = 1000;
const IN = 10; // px a bolt has crossed an edge by
const lv = () => level([wave({ rows: 1, cols: 1, roles: ['grunt'] })]);
function quiet() {
  const world = playing(lv());
  holdAlien(world, IN * 10, IN * 10, LOTS); // out of every test bolt's way
  Object.assign(world.ship, { x: WIDTH / 2, y: HEIGHT - 100, invuln: Infinity });
  return world;
}
const ricochetBolt = (x, y, vx, vy, bounces = RICOCHET_BOUNCES) => ({ ...bolt(x, y, vx, vy), bounces, life: RICOCHET_LIFE });

test('under the ricochet power one pull fires two bolts, RICOCHET_DEG either side of up, with bounces and the longer life', () => {
  const world = quiet();
  world.ship.power = { kind: RICOCHET, left: 60 };
  step(world, 1, FIRE);
  const shots = world.shots.filter((s) => s.bounces !== undefined);
  assert.equal(shots.length, 2);
  const degs = shots.map((s) => Math.round((Math.atan2(s.vx, -s.vy) * 180) / Math.PI)).toSorted((a, b) => a - b);
  assert.deepEqual(degs, [-RICOCHET_DEG, RICOCHET_DEG]);
  assert.ok(shots.every((s) => s.bounces === RICOCHET_BOUNCES && s.life > RICOCHET_LIFE - 2 * TICK));
});

test('a bolt past an edge is mirrored back inside and turned, one bounce spent', () => {
  const cases = [
    [ricochetBolt(-IN, 500, -1, -1), { x: IN, vx: 1, vy: -1 }],
    [ricochetBolt(WIDTH + IN, 500, 1, -1), { x: WIDTH - IN, vx: -1, vy: -1 }],
    [ricochetBolt(500, -IN, 1, -1), { y: IN, vx: 1, vy: 1 }],
    [ricochetBolt(500, HEIGHT + IN, 1, 1), { y: HEIGHT - IN, vx: 1, vy: -1 }],
  ];
  for (const [b, want] of cases) {
    bounce(b);
    for (const [k, v] of Object.entries(want)) assert.equal(b[k], v);
    assert.equal(b.bounces, RICOCHET_BOUNCES - 1);
  }
});

test('with its bounces spent a bolt flies off and is dropped; with bounces left its life still ends it', () => {
  const world = quiet();
  world.shots.push(ricochetBolt(IN, 200, -SHOT_SPEED, 0, 1));
  step(world);
  assert.equal(world.shots.length, 1);
  assert.ok(world.shots[0].vx > 0 && world.shots[0].bounces === 0);
  const across = (1.5 * WIDTH) / SHOT_SPEED; // s to cross the screen and its margin, well inside the bolt's life
  assert.ok(across < RICOCHET_LIFE);
  step(world, Math.ceil(across / TICK));
  assert.equal(world.shots.length, 0);
  world.shots.push(ricochetBolt(WIDTH / 2, 200, SHOT_SPEED, 0, LOTS));
  step(world, Math.ceil(RICOCHET_LIFE / TICK) + 1);
  assert.equal(world.shots.length, 0);
});
