import { test } from 'node:test';
import assert from 'node:assert/strict';
import { awardClear } from '../../src/core/scoring.js';
import { FINALE_PRIZE } from '../../src/core/levels-8-kit.js';
import { createWorld, stepWorld } from '../../src/core/world.js';
import { parOf } from '../../src/core/pars.js';
import { INTRO } from '../../src/core/kinds.js';
import { courseLevel, FAST, until } from './course-kit.js';
import { TICK, IDLE, drain } from './world-kit.js';

// Leg 7's prize: a flat million on top of the round's total, whatever the speed or the combo.
const COURSE = { speed: 100, length: 6000, spawns: [] }; // a par of 60 s
const PAR = parOf({ course: COURSE });
const cleared = (time, prize) => ({
  t: INTRO + time, level: { id: 'a-test-level', course: { ...COURSE, ...(prize && { prize }) } }, score: 10000, hits: 1,
  ship: { bombs: 1, bombsUsed: 0, lives: 3, powersUsed: 0 },
});

test('the prize is flat on top of the total at any speed multiplier, and the tally says so', () => {
  for (const time of [PAR / 4, PAR * 0.75]) {
    const plain = awardClear(cleared(time));
    const world = cleared(time, FINALE_PRIZE);
    const prized = awardClear(world);
    assert.equal(prized.total, plain.total + FINALE_PRIZE, `${time} s`);
    assert.equal(prized.prize, FINALE_PRIZE);
    assert.equal(world.score, prized.total);
  }
  assert.notEqual(awardClear(cleared(PAR / 4)).speed, awardClear(cleared(PAR * 0.75)).speed, 'two different multipliers were checked');
});

test('without a prize the tally has no prize key', () => {
  assert.ok(!('prize' in awardClear(cleared(30))));
  assert.ok(!('prize' in awardClear({ ...cleared(30), level: { id: 'x' } })), 'a level that is no course');
});

const courseWorld = (prize) => {
  const world = createWorld(courseLevel({ speed: FAST, length: 300, starts: [], walls: [], spawns: [], ...(prize && { prize }) }));
  while (world.state === 'intro') stepWorld(world, TICK, IDLE);
  return world;
};

test("'prize' comes on the tick of 'cleared', before it, only for a course that has one", () => {
  const world = courseWorld(FINALE_PRIZE);
  drain(world);
  assert.ok(until(world, () => world.events.some((e) => e.type === 'cleared'), 3000));
  const types = world.events.map((e) => e.type);
  assert.equal(types.filter((t) => t === 'prize').length, 1);
  assert.ok(types.indexOf('prize') < types.indexOf('cleared'));
  assert.equal(world.events.find((e) => e.type === 'prize').points, FINALE_PRIZE);
  assert.equal(world.events.find((e) => e.type === 'cleared').score, world.tally.total);

  const plain = courseWorld();
  assert.ok(until(plain, () => plain.state === 'cleared'));
  assert.ok(!plain.events.some((e) => e.type === 'prize'));
});
