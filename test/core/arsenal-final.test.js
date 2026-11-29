import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SUPER_KILLS, SUPER_SECS } from '../../src/core/super-meter.js';
import { FLAME_BEAT } from '../../src/core/flame.js';
import { powerTime } from '../../src/core/powerups.js';
import { stateHash } from '../../src/core/state-hash.js';
import { FLAME, SONIC } from '../../src/core/kinds.js';
import { input, step, seconds, drain, ofType, pickupOnShip, addAlien, TICK } from './world-kit.js';
import { launched } from './course-kit.js';

// The final review's fixes to World 22's arsenal: the state hash, a power caught during the super, the flame's beat.
const TAP = input({ super: true });
const HELD = input({ fire: true });
const SHIP = { x: 900, y: 950 };
const ready = () => {
  const world = launched([]);
  Object.assign(world.ship, { ...SHIP, fromX: SHIP.x, fromY: SHIP.y, invuln: Infinity, meter: SUPER_KILLS });
  return world;
};

test('the state hash covers the arsenal on the ship: lock, meter, stealth, charges, super and decoy', () => {
  const base = launched([]);
  const hashOf = (change) => {
    const w = structuredClone(base);
    change(w.ship);
    return stateHash(w);
  };
  const plain = stateHash(base);
  const changes = {
    lock: (s) => { s.lock = { t: 0.2, ids: ['a1'], cd: 0.1 }; },
    'lock ids': (s) => { s.lock = { t: 0.2, ids: ['a2'], cd: 0.1 }; },
    meter: (s) => { s.meter = 3; },
    stealth: (s) => { s.stealth = 1; },
    stealthCharges: (s) => { s.stealthCharges = 2; },
    super: (s) => { s.super = 2; },
    decoy: (s) => { s.decoy = { x: 10, y: 20 }; },
    paused: (s) => { s.paused = { power: { kind: FLAME, left: 4 }, reserve: null }; },
  };
  const seen = new Set([plain]);
  for (const [name, change] of Object.entries(changes)) {
    const h = hashOf(change);
    assert.ok(!seen.has(h), `${name} does not move the hash`);
    seen.add(h);
  }
});

test('a power caught during the super waits with the slot: it does not act, it does not tick, and it comes back whole', () => {
  for (const kind of [SONIC, FLAME, 'spread']) {
    const world = ready();
    world.ship.power = { kind: 'rapid', left: 5 };
    seconds(world, 0.05, TAP);
    assert.ok(world.ship.super > 0);
    addAlien(world, 100, 100, { hp: 1000 }); // something hostile in view, so a clock would run
    pickupOnShip(world, kind);
    step(world, 1, HELD);
    assert.equal(world.ship.power, null, `${kind} does not run during the super`);
    assert.deepEqual(world.ship.paused.power, { kind, left: powerTime(kind) });
    assert.deepEqual(world.ship.paused.reserve, { kind: 'rapid', left: 5 }, 'the one that waited is its reserve');
    drain(world);
    world.shots.length = 0;
    let bolts = 0;
    while (world.ship.super > 0) {
      step(world, 1, HELD);
      bolts += world.shots.filter((s) => s.seek).length;
      world.shots.length = 0;
    }
    assert.ok(bolts > 0, `${kind}: the super's own gun (homing spread) is the whole gun`);
    assert.equal(world.ship.power.kind, kind);
    assert.ok(world.ship.power.left >= powerTime(kind) - 2 * TICK, `${kind} kept its time: ${world.ship.power.left}`);
    assert.deepEqual(world.ship.reserve, { kind: 'rapid', left: 5 });
    assert.equal(world.ship.paused, null);
  }
});

test('a lit flame sends a fire event every FLAME_BEAT, not once', () => {
  const world = ready();
  world.ship.power = { kind: FLAME, left: 100 };
  drain(world);
  seconds(world, 1, HELD);
  const flames = ofType(drain(world), 'fire').filter((e) => e.power === FLAME).length;
  assert.ok(flames >= Math.floor(1 / FLAME_BEAT) - 1 && flames <= Math.ceil(1 / FLAME_BEAT) + 1, `${flames} in a second`);
  seconds(world, 1);
  assert.equal(ofType(drain(world), 'fire').length, 0, 'none once fire is let go');
});
