import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sonicArc, SONIC_COOLDOWN, SONIC_W0, SONIC_W1, SONIC_SPEED, SONIC_DMG } from '../../src/core/sonic.js';
import { MUZZLE } from '../../src/core/ship.js';
import { TURRET_PATTERN } from '../../src/core/course-ground.js';
import { BULLET_HP } from '../../src/core/course-cut.js';
import { BULLET_R } from '../../src/core/patterns.js';
import { SONIC, ALIEN_R, BOSSES } from '../../src/core/kinds.js';
import { step, drain, ofType, gunTicks, FIRE, bulletAt } from './world-kit.js';
import { bossWorld } from './boss-kit.js';
import { launched, air, turret, put } from './course-kit.js';

// The sound wave (world 22): one arc a trigger pull at SONIC_COOLDOWN, widening as it flies, hurting each thing it crosses once and
// breaking plain bullets, not a turret's heavy shot. The ship cannot be hurt, the enemy is quiet.
const arcs = (world) => world.shots.filter((s) => s.pattern === 'sonic');

function sonicWorld(spawns = []) {
  const world = launched(spawns);
  Object.assign(world.ship, { invuln: Infinity, power: { kind: SONIC, left: 60 } });
  drain(world);
  return world;
}
test('a trigger pull under the sound wave sends one arc and waits SONIC_COOLDOWN, then sends the next', () => {
  const world = sonicWorld();
  step(world, 1, FIRE);
  assert.equal(arcs(world).length, 1);
  assert.equal(world.shots.length, 1, 'the arc replaces the bolt');
  const fires = ofType(drain(world), 'fire');
  assert.equal(fires.length, 1);
  assert.equal(fires[0].power, SONIC);
  step(world, gunTicks(SONIC_COOLDOWN) - 1, FIRE);
  assert.equal(arcs(world).length, 1, 'not yet');
  step(world, 1, FIRE);
  assert.equal(arcs(world).length, 2);
});

test('the arc starts SONIC_W0 wide, climbs at SONIC_SPEED and widens to SONIC_W1 by the end of its life', () => {
  const world = sonicWorld();
  step(world, 1, FIRE);
  const [a] = arcs(world);
  assert.equal(a.vy, -SONIC_SPEED);
  assert.equal(a.r * 2, SONIC_W0);
  const widths = [];
  while (world.shots.includes(a)) {
    step(world);
    widths.push(a.r * 2);
  }
  assert.ok(widths.every((w, i) => i === 0 || w >= widths[i - 1]), 'never narrower');
  assert.ok(widths.at(-1) > (SONIC_W0 + SONIC_W1) / 2 && widths.at(-1) <= SONIC_W1 + 1e-6, 'nearly full by its end');
});

test('an air craft in its way is hurt SONIC_DMG once and the arc flies on', () => {
  const world = sonicWorld([air({ role: 'a', path: 'hang', x: 900 })]);
  const a = world.aliens[0];
  a.hp = 100;
  const hp = a.hp;
  Object.assign(a, { x: 900, y: 400 });
  Object.assign(world.ship, { x: 900, y: 600 + MUZZLE });
  world.ship.cooldown = 0;
  step(world, 1, FIRE);
  for (let i = 0; i < 40; i++) {
    a.x = 900;
    a.y = 400;
    step(world);
  }
  assert.equal(hp - a.hp, SONIC_DMG, 'once, though the arc stayed over it for several ticks');
  assert.equal(arcs(world).length, 1, 'not spent');
});

// Wider than a fresh arc reaches, inside what it grows to by the time it is level with them; and wider than any arc.
const NEAR_DX = SONIC_W0 / 2 + ALIEN_R + 20;
const FAR_DX = SONIC_W1 / 2 + ALIEN_R + 50;

test('an air craft far to the side of the arc is not hurt, one within its widened half-width is', () => {
  const world = sonicWorld([air({ role: 'a', path: 'hang', x: 900 }), air({ role: 'a', path: 'hang', x: 900 })]);
  const [near, far] = world.aliens;
  near.hp = 100;
  far.hp = 100;
  Object.assign(world.ship, { x: 900, y: 700 + MUZZLE });
  world.ship.cooldown = 0;
  step(world, 1, FIRE);
  for (let i = 0; i < 60; i++) {
    Object.assign(near, { x: 900 + NEAR_DX, y: 300 });
    Object.assign(far, { x: 900 + FAR_DX, y: 300 });
    step(world);
  }
  assert.equal(near.hp, 100 - SONIC_DMG, 'the near one was hurt, once');
  assert.equal(far.hp, 100, 'the far one was not');
});

test('a ground target in view is hurt SONIC_DMG once', () => {
  const t = turret(900, 100);
  const world = sonicWorld([t]);
  const g = world.course.ground.find((x) => x.kind === 'turret');
  put(world, t, 300);
  step(world);
  Object.assign(world.ship, { x: 900, y: 700 + MUZZLE });
  world.ship.cooldown = 0;
  const hp = g.hp;
  step(world, 1, FIRE);
  step(world, 60);
  assert.equal(hp - g.hp, SONIC_DMG);
});

test('a plain enemy bullet it crosses is broken (a cut), a turret\'s heavy shot is not', () => {
  const world = sonicWorld();
  Object.assign(world.ship, { x: 900, y: 700 + MUZZLE });
  bulletAt(world, 900, 300, 0, 0, BULLET_R);
  const plain = world.bullets.at(-1);
  const heavy = { pattern: TURRET_PATTERN, x: 900, y: 300, vx: 0, vy: 0, r: 16, life: 6 };
  world.bullets.push(heavy);
  assert.ok(BULLET_HP[TURRET_PATTERN] > BULLET_HP.aimed);
  world.ship.cooldown = 0;
  step(world, 1, FIRE);
  step(world, 60);
  const events = drain(world);
  assert.equal(ofType(events, 'cut').length, 1);
  assert.equal(plain.life <= 0, true, 'the plain one broke');
  assert.ok(heavy.life > 0, 'the heavy one was left');
});

test('a boss part in its way takes SONIC_DMG once (by the part\'s own rule) and the arc is not spent', () => {
  const world = bossWorld(BOSSES[0]);
  const p = world.boss.parts.find((q) => q.weak && q.hp > 1);
  assert.ok(p, 'the first boss has a weak part');
  p.hp = 100;
  world.shots.push({ ...sonicArc({ x: p.x, y: p.y + p.h / 2 + 8 }), vy: -SONIC_SPEED });
  step(world, 8);
  assert.equal(p.hp, 100 - SONIC_DMG);
  assert.equal(arcs(world).length, 1);
});
