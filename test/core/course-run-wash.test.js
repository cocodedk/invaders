import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TICK } from '../../src/core/kinds.js';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { GROUND_HP, GROUND_R } from '../../src/core/course-ground.js';
import { RUN_R, RUN_DMG, RUN_MARK_R, WET_SECS, stepRun } from '../../src/core/course-run.js';
import { stateHash } from '../../src/core/state-hash.js';
import { drain, ofType } from './world-kit.js';
import { lassoWorld, gnd } from './course-lasso-kit.js';

// The wash (world 22, Leg 4): ink that is wet washes every ground object that shots can hurt within RUN_R of it, once a WET_SECS each.
const [X, Y, LEN] = [900, 700, 20];
const HUGE = 1e6; // hp that a wash cannot break
const wetInk = (world, w = 0) => world.course.line.push({ x1: X - LEN, y1: Y, x2: X + LEN, y2: Y, t: 0, w, n: 1 });
const washWorld = () => lassoWorld(['line', 'lasso', 'brush']);
const reach = RUN_R + GROUND_R;

test('wet ink hurts a round object in reach by RUN_DMG, paints a mark under it and says runBurst; out of reach it does nothing', () => {
  const world = washWorld();
  const near = gnd(world, 'stone', X, Y + reach - 2, HUGE);
  const far = gnd(world, 'stone', X + 300, Y, HUGE);
  wetInk(world);
  stepRun(world, TICK);
  assert.equal(HUGE - near.hp, RUN_DMG);
  assert.equal(far.hp, HUGE);
  assert.equal(near.washed, WET_SECS);
  assert.equal(far.washed, undefined);
  assert.deepEqual(world.course.marks, [{ x: X, at: SPAWN_Y + world.course.dist - near.y, r: RUN_MARK_R }]);
  assert.deepEqual(ofType(drain(world), 'runBurst').map((e) => [e.x, e.y]), [[X, near.y]]);
});

test('a box is reached from its edge, a lantern is never washed', () => {
  const world = washWorld();
  const pillar = gnd(world, 'pillar', X, Y + RUN_R + 100, HUGE, { w: 60, h: 200 });
  const lantern = gnd(world, 'checkpoint', X, Y, null);
  wetInk(world);
  stepRun(world, TICK);
  assert.equal(HUGE - pillar.hp, RUN_DMG);
  assert.equal(lantern.hp, null);
  assert.equal(lantern.washed, undefined);
});

test('a washed object is not hurt again while it is washed, and is hurt again when the wash has run out', () => {
  const world = washWorld();
  const stone = gnd(world, 'stone', X, Y, HUGE);
  wetInk(world);
  for (let t = 0; t < Math.floor(WET_SECS / TICK) - 2; t++) stepRun(world, TICK);
  assert.equal(HUGE - stone.hp, RUN_DMG, 'once');
  world.course.line[0].w = 0; // the ink is wet again as the wash is nearly gone
  for (let t = 0; t < 8; t++) stepRun(world, TICK);
  assert.equal(HUGE - stone.hp, 2 * RUN_DMG, 'and once more after WET_SECS');
});

test('the wash counts down by dt and is deleted at 0', () => {
  const world = washWorld();
  const stone = gnd(world, 'stone', X, Y, HUGE);
  wetInk(world);
  stepRun(world, TICK);
  world.course.line.length = 0;
  stepRun(world, WET_SECS / 2);
  assert.ok(Math.abs(stone.washed - WET_SECS / 2) < 1e-9);
  stepRun(world, WET_SECS / 2);
  assert.equal(Object.hasOwn(stone, 'washed'), false);
});

test('dry ink washes nothing; a stone that breaks scores and a shard breaks with no returned shot', () => {
  const world = washWorld();
  const stone = gnd(world, 'stone', X, Y, GROUND_HP.stone);
  const shard = gnd(world, 'shard', X + 10, Y, GROUND_HP.shard);
  wetInk(world, WET_SECS);
  stepRun(world, TICK);
  assert.deepEqual([stone.hp, shard.hp], [GROUND_HP.stone, GROUND_HP.shard]);
  world.course.line[0].w = 0;
  stepRun(world, TICK);
  const events = drain(world);
  assert.deepEqual(ofType(events, 'groundKill').map((e) => e.kind).sort(), ['shard', 'stone']);
  assert.equal(world.bullets.length, 0);
});

test('washed is in the hash only while it is there', () => {
  const world = washWorld();
  const stone = gnd(world, 'stone', X, Y, HUGE);
  const before = stateHash(world);
  wetInk(world);
  const wet = stateHash(world);
  stepRun(world, TICK);
  assert.notEqual(stateHash(world), wet);
  delete stone.washed;
  stone.hp = HUGE;
  world.course.marks.length = 0;
  world.course.line.length = 0;
  assert.equal(stateHash(world), before);
});
