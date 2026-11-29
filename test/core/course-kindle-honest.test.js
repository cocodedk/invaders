import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelById } from '../../src/core/levels.js';
import { HEIGHT } from '../../src/core/kinds.js';
import { phoenix } from '../../src/core/levels-8-kit.js';
import { REBIRTH_SECS } from '../../src/core/course-ash.js';
import { stepWorld } from '../../src/core/world.js';
import { launched } from './course-kit.js';
import { TICK, input } from './world-kit.js';

// The gun's own measure (world 22, Leg 6): the ship vulnerable, its gun live, fire held and the pointer kept UNDER_PX below the bird, as a player
// tracks it; no hurtAlien, no invulnerability. The bird the gun downs leaves a heap that can still rise on the screen, so the teaching beat
// (a downed bird's heap stirs and it rises again) happens in play, and the pilot loses no life to the ash while it does.
const SPEED = levelById('w22-6').course.speed;
const STARTS = ['seed', 'line', 'lasso', 'brush', 'voice', 'light'];
const UNDER_PX = 150;
const SECS = 20; // s any wait may take

test('the gun alone downs a phoenix tracked from below, in time for its heap to rise on the screen, and costs no life', () => {
  const world = launched([phoenix(0, 960)], { speed: SPEED, starts: STARTS, fireMult: 1 });
  const body = world.aliens.find((a) => a.path === 'phoenix' && a.i === 0);
  const lives = world.ship.lives;
  for (let i = 0; i < SECS * 60 && body.hp > 0; i++) {
    stepWorld(world, TICK, input({ fire: true, target: { x: body.x, y: body.y + UNDER_PX } }));
    world.events.length = 0;
  }
  assert.ok(body.hp <= 0, 'the gun downed it');
  const heap = world.course.ground.find((g) => g.kind === 'ash');
  assert.ok(heap, 'it left a heap');
  assert.ok(heap.y + SPEED * REBIRTH_SECS <= HEIGHT, 'the heap is high enough to rise in view, at y ' + heap.y);
  assert.equal(world.ship.lives, lives);
});
