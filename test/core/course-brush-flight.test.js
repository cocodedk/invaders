import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelById } from '../../src/core/levels.js';
import { ALIEN_R } from '../../src/core/kinds.js';
import { LINE_STEP } from '../../src/core/course-kinds.js';
import { TRAIN_N, TRAIN_VY } from '../../src/core/course-train.js';
import { stone } from '../../src/core/levels-8-kit.js';
import { TICK, step, at, ofType } from './world-kit.js';
import { launched, put } from './course-kit.js';

// The whole chain through stepWorld (world 22, Leg 4): pointer flight, drawLine, closeLoop, startRun, stepRun, the wash, the cut and the one drop. The
// ship is flown by the pointer, a LINE_STEP fraction a tick: a rope out to the left laid just ahead of a row of stones (the stones scroll down toward
// it), then a square loop that closes on it, timed so the loop closes as the Kite Train's head comes down to the rope. The scroll is Leg 4's own.
const SPEED = levelById('w22-4').course.speed;
const FLY = LINE_STEP * 0.75; // px a tick: a little under a segment, so the pen keeps up
const [ROW, FROM, TO, SIDE] = [800, 1300, 600, 120]; // the rope's y, where it starts and where it ends (x), the loop's side
const X0 = 1000; // the train's x: its swing keeps every kite over the rope
const STONES = [850, 950, 1050, 1150].map((x) => stone(0, x));
const LEAD = 240; // px: the stones stand this far above the rope when the loop starts to close, and scroll down onto it
const READY_Y = ROW - 420; // the head this far above the rope: the ship starts the stroke (rope, loop and close take under that many px of its fall)
const CLOSE_Y = ROW - ALIEN_R - Math.ceil((2 * SIDE) / FLY) * TRAIN_VY * TICK; // the head is this far above the rope when the loop starts to close
const SECS = 20; // s the whole flight may take

// The ship flown to (x, y) in steps of FLY, the pointer a tick ahead of the pen.
function fly(world, x, y) {
  const { ship } = world;
  const n = Math.ceil(Math.hypot(x - ship.x, y - ship.y) / FLY);
  const [x0, y0] = [ship.x, ship.y];
  for (let i = 1; i <= n; i++) step(world, 1, at(x0 + ((x - x0) * i) / n, y0 + ((y - y0) * i) / n));
}

test('a rope over a stone row and a loop, as a Kite Train comes down: the run, the burst, every kite cut and one drop', () => {
  const world = launched([...STONES, { kind: 'air', at: 0, role: 'u', path: 'train', x: X0, pattern: 'aimed' }],
    { speed: SPEED, starts: ['line', 'lasso', 'brush'], fireMult: 0 });
  world.ship.invuln = Infinity;
  world.ship.cooldown = Infinity;
  const stones = world.course.ground.filter((g) => g.kind === 'stone');
  assert.equal(stones.length, STONES.length);
  const head = world.aliens.find((a) => a.i === 0);
  const events = [];
  const watch = () => events.push(...world.events.splice(0));
  for (let i = 0; i < SECS * 60 && head.y < READY_Y; i++) step(world); // the string comes down
  step(world, 1, at(FROM, ROW));
  fly(world, TO, ROW); // the rope
  fly(world, TO, ROW - SIDE);
  fly(world, TO + SIDE, ROW - SIDE);
  for (let i = 0; i < SECS * 60 && head.y < CLOSE_Y; i++) step(world, 1, at(TO + SIDE, ROW - SIDE)); // the loop waits open until the head is at the rope
  stones.forEach((g) => put(world, g, ROW - LEAD));
  fly(world, TO + SIDE, ROW + SIDE); // the loop closes across the rope
  assert.equal(ofType(world.events, 'lasso').length, 1, 'the loop closed');
  watch();
  for (let i = 0; i < SECS * 60 && world.aliens.some((a) => a.hp > 0); i++) { step(world, 1, at(TO + SIDE, ROW + SIDE)); watch(); }
  step(world, 1, at(TO + SIDE, ROW + SIDE));
  watch();
  assert.ok(ofType(events, 'runBurst').length > 0, 'the run bursts');
  assert.ok(stones.every((g) => g.hp <= 0), 'the wet rope washes the stones as the land scrolls them under it');
  assert.equal(ofType(events, 'brushCut').length, TRAIN_N, 'every kite is cut');
  assert.equal(world.aliens.filter((a) => a.hp > 0).length, 0);
  assert.equal(world.pickups.length, 1, 'one drop');
  assert.equal(ofType(events, 'kill').length, TRAIN_N);
});
