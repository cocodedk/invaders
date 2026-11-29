import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hurtAlien } from '../../src/core/aliens.js';
import { REBIRTH_SECS, ASH_FLOOR_Y, LOOP_FIT, dropAsh } from '../../src/core/course-ash.js';
import { FREE_ZONE } from '../../src/core/ship.js';
import { RESPAWN_DELAY } from '../../src/core/course-check.js';
import { HEIGHT } from '../../src/core/kinds.js';
import { SPEED, X, heaps, birds, folded, drained } from './course-ash-kit.js';
import { TICK, step, seconds } from './world-kit.js';
import { launched } from './course-kit.js';

// The ash waits on the screen (world 22, Leg 6): the floor, the rise there, no heap from a reborn bird, none past a respawn.
test('the floor leaves room: the gun reaches it from below and a loop round it fits above the free zone\'s bottom', () => {
  assert.ok(ASH_FLOOR_Y + LOOP_FIT <= FREE_ZONE.y1);
  assert.ok(ASH_FLOOR_Y > 0 && REBIRTH_SECS <= 5);
});

test('a heap downed low waits at ASH_FLOOR_Y, never below it, and rises there REBIRTH_SECS after the fold, on the screen', () => {
  const w = launched([], { starts: [], speed: SPEED });
  dropAsh(w, X, 900);
  const [g] = heaps(w);
  let top = 0;
  let rise = null;
  let t0 = 0;
  for (let i = 0; i < Math.round((REBIRTH_SECS + 1) * 60) && rise === null; i++) {
    step(w);
    top = Math.max(top, g.y);
    rise = w.events.find((e) => e.type === 'phoenixRise') ?? null;
    w.events.length = 0;
    t0 = i + 1;
  }
  assert.ok(top <= ASH_FLOOR_Y + 1e-6, 'it never sank below the floor: ' + top);
  assert.ok(rise, 'it rose');
  assert.ok(Math.abs(t0 * TICK - REBIRTH_SECS) < 2 * TICK, 'at REBIRTH_SECS, not before: ' + t0 * TICK);
  assert.ok(Math.abs(rise.y - ASH_FLOOR_Y) < 1e-6 && rise.y <= HEIGHT, 'on the screen at the floor');
});

test('a reborn bird that folds leaves no heap', () => {
  const { w } = folded();
  drained(w, REBIRTH_SECS + 0.1);
  seconds(w, 1);
  const body = birds(w).find((a) => a.i === 0);
  assert.equal(body.reborn, true);
  hurtAlien(w, body, body.hp);
  w.events.length = 0;
  step(w);
  assert.equal(heaps(w).length, 0, 'no heap');
});

test('a heap waiting on the floor when the last life is lost is gone after the respawn', () => {
  const w = launched([], { starts: [], speed: SPEED });
  dropAsh(w, X, ASH_FLOOR_Y);
  step(w);
  assert.equal(heaps(w).length, 1);
  Object.assign(w.ship, { lives: 0, alive: false });
  seconds(w, RESPAWN_DELAY + 0.5);
  assert.ok(w.ship.alive, 'respawned');
  assert.equal(heaps(w).length, 0);
});

