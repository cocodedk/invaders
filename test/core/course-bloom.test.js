import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { SEED_R } from '../../src/core/course-seed.js';
import { KILL_MARK_R } from '../../src/core/course-bloom.js';
import { hurtGround } from '../../src/core/course-ground.js';
import { awardKill } from '../../src/core/scoring.js';
import { playing, wave, level } from './world-kit.js';
import { launched, turret } from './course-kit.js';

const KILL_AT = { x: 700, y: 400 };

test('a kill is smaller than a seed burst', () => {
  assert.ok(KILL_MARK_R < SEED_R);
});

test('an air craft killed in a course leaves one mark on the ground row it died over', () => {
  const world = launched([turret()]);
  const before = world.course.marks.length;
  awardKill(world, { id: 99, role: 'grunt', ...KILL_AT });
  assert.equal(world.course.marks.length, before + 1);
  assert.deepEqual(world.course.marks.at(-1), { x: KILL_AT.x, at: SPAWN_Y + world.course.dist - KILL_AT.y, r: KILL_MARK_R, kind: 'kill' });
});

test('a broken ground target leaves one mark at its row', () => {
  const world = launched([turret(900, 1)]);
  const g = world.course.ground[0];
  g.y = 300;
  const before = world.course.marks.length;
  hurtGround(world, g, 1);
  assert.equal(world.course.marks.length, before + 1);
  assert.deepEqual(world.course.marks.at(-1), { x: g.x, at: SPAWN_Y + world.course.dist - g.y, r: KILL_MARK_R, kind: 'kill' });
});

test('a ground target that only takes a hit leaves no mark', () => {
  const world = launched([turret(900, 5)]);
  const g = world.course.ground[0];
  hurtGround(world, g, 1);
  assert.equal(world.course.marks.length, 0);
});

test('a death outside a course adds no mark and breaks nothing', () => {
  const world = playing(level([wave()]));
  assert.equal(world.course, undefined);
  awardKill(world, { id: 99, role: 'grunt', ...KILL_AT });
  assert.equal(world.course, undefined);
});
