import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SUPER_KILLS, SUPER_SECS } from '../../src/core/super-meter.js';
import { SONIC_COOLDOWN } from '../../src/core/sonic.js';
import { MISSILE_LOCKS } from '../../src/core/missiles.js';
import { RAPID_COOLDOWN, HOMING_TURN } from '../../src/core/ship.js';
import { awardKill } from '../../src/core/scoring.js';
import { hurtBullet, BULLET_HP, CUT_SCORE } from '../../src/core/course-cut.js';
import { hurtGround } from '../../src/core/course-ground.js';
import { FLAME_DPS } from '../../src/core/flame.js';
import { BEAM_DPS } from '../../src/core/weapons.js';
import { FLAME, SONIC } from '../../src/core/kinds.js';
import { input, step, seconds, drain, ofType, bulletOnShip, addAlien, FIRE, TICK } from './world-kit.js';
import { launched, turret, put } from './course-kit.js';

// The super combo (world 22): kills fill a meter, a tap of the super key when it is full fires the recipe for SUPER_SECS.
const TAP = input({ super: true });
const SUPER_FIRE = input({ super: true, fire: true });
const SHIP = { x: 900, y: 950 };
const LOTS = 1000;
const GRUNT = { id: 1, role: 'grunt', x: 100, y: 100 };

function ready(spawns = [], meter = SUPER_KILLS) {
  const world = launched(spawns);
  Object.assign(world.ship, { ...SHIP, fromX: SHIP.x, fromY: SHIP.y, invuln: Infinity, meter });
  return world;
}
const started = (world, inp = TAP) => {
  step(world, 1, inp);
  step(world);
  return world;
};
const arcs = (world) => world.shots.filter((s) => s.pattern === 'sonic');

test('the numbers', () => {
  assert.equal(SUPER_KILLS, 40);
  assert.equal(SUPER_SECS, 5);
});

test('each scoring death fills one, up to SUPER_KILLS; a ram, a broken bullet and a ground kill count as they score', () => {
  const world = ready([turret()], 0);
  awardKill(world, GRUNT);
  assert.equal(world.ship.meter, 1);
  awardKill(world, GRUNT, false);
  assert.equal(world.ship.meter, 1, 'a ram scores nothing');
  const g = world.course.ground.find((o) => o.kind === 'turret');
  hurtGround(world, g, g.hp);
  assert.equal(world.ship.meter, 2, 'a ground target that breaks');
  for (let i = 0; i < SUPER_KILLS + 5; i++) awardKill(world, GRUNT);
  assert.equal(world.ship.meter, SUPER_KILLS, 'capped');
  assert.equal(ofType(drain(world), 'superReady').length, 1, 'said once, as it fills');
});

test('a bullet broken by a shot fills nothing', () => {
  const world = ready([], 0);
  bulletOnShip(world);
  const b = world.bullets.at(-1);
  const score = world.score;
  hurtBullet(world, b, BULLET_HP[b.pattern]);
  assert.equal(b.life, 0, 'it broke');
  assert.equal(world.score, score + CUT_SCORE, 'and paid its flat points');
  assert.equal(world.ship.meter, 0);
});

test('a tap when full starts the super and empties the meter; a tap when not full does nothing', () => {
  const world = ready([], SUPER_KILLS - 1);
  step(world, 1, TAP);
  assert.equal(world.ship.super, 0);
  assert.equal(world.ship.meter, SUPER_KILLS - 1);
  world.ship.meter = SUPER_KILLS;
  step(world);
  drain(world);
  step(world, 1, TAP);
  assert.equal(world.ship.super, SUPER_SECS);
  assert.equal(world.ship.meter, 0);
  assert.equal(ofType(drain(world), 'superOn').length, 1);
  seconds(world, SUPER_SECS + 0.1);
  assert.equal(world.ship.super, 0, 'it ends');
});

test('the gun fires the spread at the rapid rate, every bolt homing', () => {
  const world = started(ready());
  const bolts = world.shots.filter((s) => s.pattern === 'shot');
  assert.equal(bolts.length, 5, 'the spread');
  assert.ok(bolts.every((b) => b.seek === HOMING_TURN), 'homing');
  assert.ok(Math.abs(world.ship.cooldown - RAPID_COOLDOWN) < 1e-9, 'the rapid wait');
});

test('the beam and the flame burn, and a wave goes up every SONIC_COOLDOWN', () => {
  const world = started(ready());
  const inBoth = addAlien(world, SHIP.x, SHIP.y - 150, { hp: LOTS });
  inBoth.hold = true;
  const ticks = Math.round(2 * SONIC_COOLDOWN / TICK);
  let waves = 0;
  for (let i = 0; i < ticks; i++) {
    step(world, 1, FIRE);
    waves += ofType(drain(world), 'fire').filter((e) => e.power === SONIC).length;
  }
  assert.equal(world.ship.beam, true);
  assert.equal(world.ship.flame, true);
  assert.ok(waves >= 2 && waves <= 3, `${waves} waves in two cooldowns`);
  const burnt = LOTS - inBoth.hp;
  assert.ok(burnt >= (FLAME_DPS + BEAM_DPS) * ticks * TICK * 0.9, `the beam and the flame both burn: ${burnt}`);
  assert.equal(arcs(world).length > 0, true);
});

test('the super fires on its own: with fire not held the gun, the beam, the flame and the waves all go, and they stop when it ends', () => {
  const world = started(ready());
  assert.ok(ofType(drain(world), 'fire').some((e) => e.power === SONIC), 'a wave');
  const inBoth = addAlien(world, SHIP.x, SHIP.y - 150, { hp: LOTS });
  inBoth.hold = true;
  step(world, 30);
  assert.equal(world.ship.beam, true);
  assert.equal(world.ship.flame, true);
  assert.ok(world.shots.some((s) => s.pattern === 'shot'), 'bolts');
  assert.ok(inBoth.hp < LOTS, 'it burns');
  seconds(world, SUPER_SECS + 0.1);
  world.shots.length = 0;
  drain(world);
  step(world, 5);
  assert.equal(world.ship.beam, false);
  assert.equal(world.ship.flame, false);
  assert.equal(world.shots.filter((s) => s.pattern === 'shot').length, 0);
  assert.equal(ofType(drain(world), 'fire').length, 0);
});

test('at the start a missile leaves for each target in view, at most MISSILE_LOCKS', () => {
  const world = ready();
  for (let i = 0; i < MISSILE_LOCKS + 3; i++) addAlien(world, 100 + i * 150, 300 + i * 20, { hp: LOTS });
  drain(world);
  step(world, 1, TAP);
  const missiles = world.shots.filter((s) => s.pattern === 'missile');
  assert.equal(missiles.length, MISSILE_LOCKS);
  assert.equal(new Set(missiles.map((m) => m.targetId)).size, MISSILE_LOCKS, 'each at its own');
  assert.equal(ofType(drain(world), 'missileLaunch').length, MISSILE_LOCKS);
});

test('with nothing in view no missile leaves', () => {
  const world = ready();
  step(world, 1, TAP);
  assert.equal(world.shots.filter((s) => s.pattern === 'missile').length, 0);
  assert.ok(world.ship.super > 0);
});

test('the power and the reserve pause while it runs and come back with their time', () => {
  const world = ready();
  world.ship.power = { kind: FLAME, left: 7 };
  world.ship.reserve = { kind: 'rapid', left: 3 };
  addAlien(world, 100, 100, { hp: LOTS }); // something hostile in view, so the clocks would run
  step(world, 1, TAP);
  assert.equal(world.ship.power, null);
  assert.equal(world.ship.reserve, null);
  while (world.ship.super > 0) {
    assert.equal(world.ship.power, null, 'paused while it runs');
    step(world);
  }
  assert.equal(world.ship.power.kind, FLAME);
  assert.ok(world.ship.power.left > 7 - 2 * TICK, 'the time it had, less at most the tick it came back on');
  assert.deepEqual(world.ship.reserve, { kind: 'rapid', left: 3 });
  assert.equal(world.ship.paused, null);
});

test('no medal is lost by it', () => {
  const world = started(ready());
  assert.equal(world.ship.powersUsed, 0);
});

test('a respawn keeps the meter and ends a super that runs', () => {
  const world = ready();
  world.ship.power = { kind: FLAME, left: 7 };
  put(world, turret(), 0);
  step(world, 1, TAP);
  step(world);
  world.ship.meter = 17;
  world.ship.lives = 1;
  world.ship.invuln = 0;
  bulletOnShip(world);
  step(world);
  assert.equal(world.ship.alive, false);
  seconds(world, 5);
  assert.equal(world.ship.alive, true);
  assert.equal(world.ship.meter, 17);
  assert.equal(world.ship.super, 0);
  assert.equal(world.ship.power, null, 'the power the death should drop is not given back by the super\'s end');
  assert.equal(world.ship.reserve, null);
  assert.equal(world.ship.paused, null);
});

test('worlds with no course have no meter: a kill fills nothing', () => {
  const world = ready();
  delete world.course;
  world.ship.meter = 0;
  awardKill(world, GRUNT);
  assert.equal(world.ship.meter, 0);
});
