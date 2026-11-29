import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, stepWorld } from '../../src/core/world.js';
import { levelById } from '../../src/core/levels.js';
import { FREE_ZONE } from '../../src/core/ship.js';
import { SUPER_KILLS, SUPER_SECS, SUPER_GATE_SHARE } from '../../src/core/super-meter.js';
import { phoenix } from '../../src/core/levels-8-kit.js';
import { TICK, IDLE, ofType } from './world-kit.js';
import { launched, col, standing, hold as holdEntry, gates, GATE_HP } from './course-kit.js';
import { steer } from './course-clear-kit.js';
import { hurtGround } from '../../src/core/course-ground.js';

// The measure of the super (world 22, Leg 6's speed, the enemy's fire on, the gun held): fired at a flight of phoenixes it downs every bird within
// SUPER_SECS; fired as the Great Kiln's hold begins it shortens the hold, but never to less than HOLD_SHARE of the plain hold (the clear kit's flight).
const LEG = levelById('w22-6');
const SPEED = LEG.course.speed;
const SUPER_TAP = { ...IDLE, fire: true, super: true };
const HOLD_SHARE = 0.5; // the least share of its plain length the Great Kiln's hold may be cut to
const BIRDS = [col(0.2), col(0.4), col(0.6), col(0.8)]; // the phoenixes' columns, one flight
const SEC_TICKS = Math.round(1 / TICK);
const ARRIVE = 1.5; // s the birds are given to come into view before the super is fired (they swoop on across and leave)
const LEG_TICKS = 20000; // ticks any flight may take

const full = (world) => { world.ship.meter = SUPER_KILLS; };

// A flight of phoenixes flown ARRIVE s into their swoop, then SUPER_SECS more with the gun held: the folds there were (the super fired first, or not).
function folds(withSuper) {
  const world = launched(BIRDS.map((x) => phoenix(0, x)), { speed: SPEED, starts: LEG.course.starts, fireMult: 1 });
  world.ship.invuln = Infinity;
  const events = [];
  const run = (input) => {
    stepWorld(world, TICK, { ...input, target: { x: world.ship.x, y: world.ship.y } });
    events.push(...world.events.splice(0));
  };
  for (let i = 0; i < ARRIVE * SEC_TICKS; i++) run({ ...IDLE, fire: true });
  if (withSuper) {
    full(world);
    run(SUPER_TAP);
    assert.equal(ofType(events, 'superOn').length, 1, 'the super began');
  }
  events.length = 0;
  for (let i = 0; i < Math.ceil(SUPER_SECS / TICK); i++) run({ ...IDLE, fire: true });
  return ofType(events, 'phoenixFold').length;
}

test('the super fired at a flight of phoenixes downs every bird within SUPER_SECS, which the gun alone does not', () => {
  assert.equal(folds(true), BIRDS.length);
  assert.ok(folds(false) < BIRDS.length, 'the gun alone leaves some flying');
});

// The leg flown by the clear kit's pilot to the tick its last hold stands, then on to the break; with `withSuper`, the super is fired the tick the hold stands.
function hold(withSuper) {
  const world = createWorld(LEG);
  let ticks = 0;
  let began = null;
  let fired = false;
  let supers = 0;
  for (let i = 0; i < LEG_TICKS && world.state !== 'cleared'; i++) {
    world.ship.invuln = Infinity;
    const input = steer(world);
    if (withSuper && world.course.held && !fired) {
      fired = true;
      full(world);
      input.super = true;
    }
    
    stepWorld(world, TICK, input);
    supers += world.events.filter((e) => e.type === 'superOn').length;
    world.events.length = 0;
    if (world.course.held) { began ??= i; ticks++; }
    else if (began !== null) break;
    world.ship.x = Math.min(Math.max(world.ship.x, FREE_ZONE.x0), FREE_ZONE.x1);
  }
  assert.ok(began !== null && !world.course.held, 'the hold stood and broke');
  assert.equal(supers, withSuper ? 1 : 0, 'the super began when asked, and only then');
  return ticks;
}

test("the super fired as the Great Kiln's hold begins leaves at least half the plain hold", () => {
  const plain = hold(false);
  const boosted = hold(true);
  assert.ok(boosted >= HOLD_SHARE * plain, `the hold lasted ${boosted} of ${plain} ticks`);
});

test('a gate takes SUPER_GATE_SHARE of a hit while the super runs, a stone the whole hit', () => {
  const world = standing([holdEntry()]);
  const [gate] = gates(world);
  hurtGround(world, gate, 1);
  assert.equal(gate.hp, GATE_HP - 1);
  world.ship.super = SUPER_SECS;
  hurtGround(world, gate, 1);
  assert.ok(Math.abs(gate.hp - (GATE_HP - 1 - SUPER_GATE_SHARE)) < 1e-9);
  const turret = { id: 99, kind: 'turret', at: 0, x: 500, y: 500, hp: 3 };
  hurtGround(world, turret, 1);
  assert.equal(turret.hp, 2);
});
