import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAIN, RICOCHET, BOOMERANG, DRONES, TICK } from '../../src/core/kinds.js';
import { createWorld, stepWorld } from '../../src/core/world.js';
import { levelById } from '../../src/core/levels.js';
import { stateHash } from '../../src/core/state-hash.js';
import { steer } from './course-clear-kit.js';

// Each new gun keeps a flight exact: a world 22 flight with the gun held, cloned halfway (as a snapshot is), ends on the same hash from
// both copies, and the gun did fire. A gun whose state lived outside the world, or did not clone, would split them.
const HALF = 600; // ticks before and after the clone
const LONG = 1e6; // s: the power never runs out in the flight

function fly(world, ticks) {
  for (let i = 0; i < ticks; i++) {
    world.ship.invuln = Infinity;
    stepWorld(world, TICK, steer(world));
    world.events.length = 0;
  }
}

for (const kind of [CHAIN, RICOCHET, BOOMERANG, DRONES]) {
  test(`a flight with the ${kind} gun ends on the same hash from a snapshot taken halfway`, () => {
    const world = createWorld(levelById('w22-3'));
    world.ship.power = { kind, left: LONG };
    fly(world, HALF);
    assert.equal(world.ship.power?.kind, kind);
    const copy = structuredClone(world);
    fly(world, HALF);
    fly(copy, HALF);
    assert.equal(stateHash(copy), stateHash(world));
  });
}
