import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INTRO } from '../../src/core/kinds.js';
import { parOf } from '../../src/core/pars.js';
import { levelById } from '../../src/core/levels.js';
import { stateHash } from '../../src/core/state-hash.js';
import { flyCourse, CLEAR_PARS } from './course-clear-kit.js';

// Leg 7 (the Last Page) cleared by the clear kit: unhittable, steered, with no pickup ever caught (bare), so its gun is the base gun and the seeds,
// the bird included. The flight is flown once and shared. Its end is data measured from play: re-take LEG_7_CLEAR from this flight when the leg's data
// or the course core changes on purpose.
const leg = levelById('w22-7');
const flight = flyCourse(leg, { bare: true });
const LEG_7_CLEAR = { state: 'cleared', tick: 48695, score: 1539910, hash: '48695:1539910:94c0500a9897e215' }; // re-taken 2026-12-01: world 22's kills drop COURSE_DROP times as often, so the rng the flights draw moved; the hash lost the hedges' trophy rows

test('the clear kit clears Leg 7 within its pars, the bird felled and the prize paid', () => {
  const { world, types, held } = flight;
  assert.equal(world.state, 'cleared');
  assert.ok(held, 'the scroll stopped at the hold');
  assert.ok(world.t - INTRO <= CLEAR_PARS * parOf(leg), `cleared at ${world.t.toFixed(1)} s`);
  assert.ok(types.has('birdFall') && types.has('prize'));
});

test('Leg 7 clears with the same tick, score and state each time', () => {
  const { world } = flight;
  assert.deepEqual({ state: world.state, tick: world.tick, score: world.score, hash: stateHash(world) }, LEG_7_CLEAR);
});
