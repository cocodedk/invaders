import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../../src/core/world.js';
import { hostileInView } from '../../src/core/course-kinds.js';
import { WIDTH, HEIGHT } from '../../src/core/kinds.js';
import { courseLevel } from './course-kit.js';
import { TICK, level, wave, playing, step, bulletAt, holdAlien } from './world-kit.js';

const LEFT = 5;
const quietCourse = () => {
  const w = createWorld(courseLevel({ speed: 100, length: 100000, starts: [], walls: [], spawns: [] }));
  w.scale.fireMult = 0;
  while (w.state === 'intro') step(w);
  w.aliens.length = 0;
  w.ship.power = { kind: 'laser', left: LEFT };
  return w;
};
const drop = (w, setup) => {
  setup?.(w);
  const before = w.ship.power.left;
  step(w);
  return Math.round((before - w.ship.power.left) / TICK) * TICK; // float dust off
};
const turret = (y) => ({ id: 77, kind: 'turret', at: 0, x: WIDTH / 2, y, hp: 3 });

test('world 22: the clock waits when nothing hostile is in view', () => {
  const w = quietCourse();
  assert.equal(hostileInView(w), false);
  assert.equal(drop(w), 0);
});

test('world 22: a live air craft in view runs the clock', () => {
  const w = quietCourse();
  assert.equal(drop(w, () => holdAlien(w, WIDTH / 2, HEIGHT / 2)), TICK);
});

test('world 22: an air craft off the screen does not', () => {
  const w = quietCourse();
  assert.equal(drop(w, () => holdAlien(w, WIDTH / 2, -200)), 0);
});

test('world 22: a live turret in view runs the clock, a dead one does not', () => {
  const w = quietCourse();
  w.course.ground.push({ ...turret(HEIGHT / 2), hp: 0 });
  assert.equal(hostileInView(w), false);
  w.course.ground[0].hp = 3;
  assert.equal(hostileInView(w), true);
  assert.equal(drop(w), TICK);
});

test('world 22: an enemy bullet runs the clock', () => {
  const w = quietCourse();
  assert.equal(drop(w, () => bulletAt(w, 100, 100)), TICK);
});

test('world 22: a hold runs the clock', () => {
  const w = quietCourse();
  w.course.held = { holdId: 0, t: 0 };
  assert.equal(hostileInView(w), true);
});

test('world 1: the clock falls with nothing hostile', () => {
  const w = playing(level([wave()]));
  w.ship.power = { kind: 'laser', left: LEFT };
  w.aliens.length = 0;
  assert.equal(drop(w), TICK);
});
