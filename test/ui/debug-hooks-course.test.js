import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installDebug } from '../../src/ui/debug-hooks.js';

const DIST = 500;
const SPAWNS = [{ at: 100 }, { at: 300 }, { at: 600 }, { at: 900 }];

function hooks() {
  globalThis.location = { search: '?debug' };
  const world = { state: 'play', ship: { invuln: 0 }, course: { dist: 0, next: 0 }, level: { course: { spawns: SPAWNS } } };
  const session = { world, tainted: false };
  installDebug({ app: { scene: { mode: 'play', session } } });
  return { world, session };
}

test('scroll sets the scroll and the first spawn still to come, and taints the run', () => {
  const { world, session } = hooks();
  assert.equal(globalThis.invaders.scroll(DIST), true);
  assert.equal(world.course.dist, DIST);
  assert.equal(world.course.next, 2);
  assert.equal(session.tainted, true);
});

test('scroll past the last spawn leaves none to come', () => {
  const { world } = hooks();
  globalThis.invaders.scroll(SPAWNS.at(-1).at + 1);
  assert.equal(world.course.next, SPAWNS.length);
});

test('immortal makes the glider unhittable and taints the run', () => {
  const { world, session } = hooks();
  assert.equal(globalThis.invaders.immortal(), true);
  assert.equal(world.ship.invuln, Infinity);
  assert.equal(session.tainted, true);
});
