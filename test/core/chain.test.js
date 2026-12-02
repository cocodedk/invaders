import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAIN_RANGE, CHAIN_FORKS, chainFrom } from '../../src/core/chain.js';
import { CHAIN, WIDTH, MID_X } from '../../src/core/kinds.js';
import { bolt } from '../../src/core/ship.js';
import { level, wave, playing, step, holdAlien, addAlien, shotAt, drain, ofType, FIRE } from './world-kit.js';
import { seedWorld, turret, crate, put } from './course-kit.js';

// Chain lightning (world 22): a chain bolt spent on anything, an air craft or a ground object, forks at once to the CHAIN_FORKS nearest live
// enemies on screen within CHAIN_RANGE of it, air craft and turrets alike, each hurt as the bolt hurt, and says where it forked and what it struck.
const LOTS = 1000;
const DMG = bolt(0, 0, 0, 0).dmg;
const lv = () => level([wave({ rows: 1, cols: 1, roles: ['grunt'] })]);
const STEP = CHAIN_RANGE / (CHAIN_FORKS + 2); // px between two aliens of a ring's radii: the nearest CHAIN_FORKS + 1 all within reach
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.6, 0.8], [-0.6, -0.8]]; // a ring of ways round the one hit

// One alien hit at (X, Y) and others round it, each a step farther than the last, every one a different way.
const X = MID_X, Y = 400;
function ring(n) {
  const world = playing(lv());
  Object.assign(world.ship, { x: 100, y: 1000, invuln: Infinity });
  const hit = holdAlien(world, X, Y, LOTS);
  const round = DIRS.slice(0, n).map(([dx, dy], i) => addAlien(world, X + dx * STEP * (i + 1), Y + dy * STEP * (i + 1), { hp: LOTS }));
  return { world, hit, round };
}
const chainShot = (world, a) => {
  shotAt(world, a);
  world.shots.at(-1).chain = true;
};
const pt = (o) => ({ x: o.x, y: o.y });

test('a chain bolt hurts the one it hits and forks at once to the CHAIN_FORKS nearest, every way, each once', () => {
  const { world, hit, round } = ring(CHAIN_FORKS + 1);
  chainShot(world, hit);
  step(world);
  assert.equal(LOTS - hit.hp, DMG);
  assert.deepEqual(round.map((a) => LOTS - a.hp), [...Array(CHAIN_FORKS).fill(DMG), 0], 'the farthest is left');
  const [{ from, to }] = ofType(drain(world), 'chain');
  assert.deepEqual({ from, to }, { from: pt(hit), to: round.slice(0, CHAIN_FORKS).map(pt) });
});

test('the lightning skips the dead, the off-screen and the out of reach, and a lone hit says nothing', () => {
  const { world, hit } = ring(0);
  hit.x = WIDTH - STEP / 2;
  const dead = addAlien(world, hit.x - STEP / 2, Y, { hp: 0 });
  const off = addAlien(world, WIDTH + 10, Y, { hp: LOTS });
  const far = addAlien(world, hit.x - CHAIN_RANGE - 1, Y, { hp: LOTS });
  chainShot(world, hit);
  step(world);
  assert.deepEqual([dead.hp, off.hp, far.hp], [0, LOTS, LOTS]);
  assert.equal(ofType(drain(world), 'chain').length, 0);
});

test('a plain bolt does not chain', () => {
  const { world, round } = ring(1);
  shotAt(world, world.aliens[0]);
  step(world);
  assert.equal(round[0].hp, LOTS);
});

test('under the chain power the gun bolt carries the chain', () => {
  const { world } = ring(0);
  world.ship.power = { kind: CHAIN, left: 60 };
  step(world, 1, FIRE);
  assert.equal(world.shots.at(-1).chain, true);
});

// The ground (world 22's course): a bolt spent on a ground object forks too, and a fork strikes turrets as it strikes air craft, nearest first,
// but never a crate (nor a stone or a gate: they stay for the gun).
test('a chain bolt spent on the ground forks, to turrets and the air alike, nearest first, never to a crate', () => {
  const world = seedWorld([crate(MID_X, null, LOTS), turret(MID_X + STEP, LOTS), turret(MID_X - 3 * STEP, LOTS), crate(MID_X - STEP / 2, null, LOTS)]);
  const [hit, near, farther, box] = world.course.ground;
  for (const g of world.course.ground) put(world, g, Y);
  step(world); // the turrets stand on the screen row Y
  const craft = addAlien(world, hit.x, hit.y - 2 * STEP, { hp: LOTS });
  world.shots.push({ ...bolt(hit.x, hit.y + 8, 0, -1400), chain: true });
  step(world);
  assert.deepEqual([hit, near, farther, box].map((g) => LOTS - g.hp), [DMG, DMG, DMG, 0]);
  assert.equal(LOTS - craft.hp, DMG);
  const [ev] = ofType(drain(world), 'chain');
  assert.deepEqual(ev.to.map((p) => p.x), [near.x, craft.x, farther.x], 'nearest first: the turret beside it, the craft, the far turret');
});

test('a hit with no target in reach forks to nothing', () => {
  const { world, hit } = ring(0);
  chainFrom(world, hit, DMG);
  assert.equal(ofType(drain(world), 'chain').length, 0);
});
