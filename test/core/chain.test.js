import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAIN_RANGE, CHAIN_JUMPS } from '../../src/core/chain.js';
import { CHAIN } from '../../src/core/kinds.js';
import { WIDTH } from '../../src/core/kinds.js';
import { level, wave, playing, step, holdAlien, addAlien, shotAt, drain, ofType, FIRE } from './world-kit.js';

// Chain lightning (world 22): a chain bolt spent on an air craft jumps on to the nearest live ones on screen within CHAIN_RANGE, each once,
// up to CHAIN_JUMPS, and says the points it ran through.
const LOTS = 1000;
const lv = () => level([wave({ rows: 1, cols: 1, roles: ['grunt'] })]);
const STEP = CHAIN_RANGE / 2; // px between two aliens of a row: every next one is in reach

function row(n) {
  const world = playing(lv());
  Object.assign(world.ship, { x: 100, y: 1000, invuln: Infinity });
  const list = [holdAlien(world, 300, 400, LOTS)];
  for (let i = 1; i < n; i++) list.push(addAlien(world, 300 + i * STEP, 400, { hp: LOTS }));
  return { world, list };
}
const chainShot = (world, a) => {
  shotAt(world, a);
  world.shots.at(-1).chain = true;
};

test('a chain bolt hurts the one it hits and jumps on along the nearest, each once, up to CHAIN_JUMPS', () => {
  const { world, list } = row(CHAIN_JUMPS + 2);
  chainShot(world, list[0]);
  step(world);
  assert.deepEqual(list.map((a) => LOTS - a.hp), [...Array(CHAIN_JUMPS + 1).fill(1), 0]);
  const [ev] = ofType(drain(world), 'chain');
  assert.deepEqual(ev.path, list.slice(0, CHAIN_JUMPS + 1).map((a) => ({ x: a.x, y: a.y })));
});

test('the lightning skips the dead, the off-screen and the out of reach, and a lone hit says no chain', () => {
  const { world, list } = row(1);
  list[0].x = WIDTH - STEP / 2;
  const dead = addAlien(world, list[0].x - STEP / 2, 400, { hp: 0 });
  const off = addAlien(world, WIDTH + 10, 400, { hp: LOTS });
  const far = addAlien(world, list[0].x - CHAIN_RANGE - 1, 400, { hp: LOTS });
  chainShot(world, list[0]);
  step(world);
  assert.equal(dead.hp, 0);
  assert.equal(off.hp, LOTS);
  assert.equal(far.hp, LOTS);
  assert.equal(ofType(drain(world), 'chain').length, 0);
});

test('a plain bolt does not chain', () => {
  const { world, list } = row(2);
  shotAt(world, list[0]);
  step(world);
  assert.equal(list[1].hp, LOTS);
});

test('under the chain power the gun bolt carries the chain; under the super it does not', () => {
  const { world } = row(1);
  world.ship.power = { kind: CHAIN, left: 60 };
  step(world, 1, FIRE);
  assert.equal(world.shots.at(-1).chain, true);
  const sup = row(1).world;
  Object.assign(sup.ship, { power: { kind: CHAIN, left: 60 }, super: 1 });
  step(sup, 1, FIRE);
  assert.ok(sup.shots.length > 0 && sup.shots.every((s) => !s.chain));
});
