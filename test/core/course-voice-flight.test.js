import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelById } from '../../src/core/levels.js';
import { SHIP_SPEED } from '../../src/core/ship.js';
import { COIL_R, COIL_LOOP_MARGIN, DRAGON_N } from '../../src/core/course-dragon.js';
import { FLOCK_N, FLOCK_R, FLOCK_VY } from '../../src/core/course-flock.js';
import { CALL_SECS, DRAGON_CALL_SCORE } from '../../src/core/course-voice.js';
import { hpFor } from '../../src/core/course-kinds.js';
import { dragon, flock } from '../../src/core/levels-8-kit.js';
import { TICK, step, at, ofType } from './world-kit.js';
import { launched, put } from './course-kit.js';

// Your voice at the leg's own speed (world 22, Leg 5), through stepWorld: the ship flown by the pointer at the keys' top speed (SHIP_SPEED a
// second, as far a tick as that). A loop drawn round a coiling dragon's head calls it; the ally is then led through a Flock, or over a turret row.
const SPEED = levelById('w22-5').course.speed;
const FLY = SHIP_SPEED * TICK; // px the pointer moves the ship a tick
const LOOP_R = COIL_R + COIL_LOOP_MARGIN; // px: wide enough that the loop holds the whole coil
const [DRAGON_X, FLOCK_X, SIDE_X] = [1100, 480, 100]; // where the dragon falls and the flock's wheel stands, and how far the ship's pass runs beyond the row's ends
const TURRETS = [700, 950, 1200];
const ROW_LEAD = 600; // px the turret row stands above the line the ship holds when it is put: it scrolls onto the line once the ally lies along it
const LATE = 6; // s the flock is on its way before the dragon comes: it has come down to the ship's end of the screen by the call
const LAPS = 3; // laps round the flock at most
const PASSES = 6; // passes along the row at most
const DELAYS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]; // s the ship waits after the lock before it starts the loop: the dragon's breath comes into it (waits of 2.5 s and 3.5 s are the ones a bitten loop fails)
const SECS = 20; // s the dragon may take to come

// The ship flown to (x, y) a tick at a time, the world's events gathered into `events`.
function fly(world, x, y, events) {
  const { ship } = world;
  const n = Math.max(1, Math.ceil(Math.hypot(x - ship.x, y - ship.y) / FLY));
  const [x0, y0] = [ship.x, ship.y];
  for (let i = 1; i <= n; i++) {
    step(world, 1, at(x0 + ((x - x0) * i) / n, y0 + ((y - y0) * i) / n));
    events.push(...world.events.splice(0));
  }
}

// A world with `spawns` and a dragon at the end, flown until a loop round its coil has called it.
function called(spawns, { delay = 0, dir = 1, laps = 1 } = {}) {
  const world = launched([...spawns, dragon(SPEED * LATE, DRAGON_X)], { speed: SPEED, starts: ['seed', 'line', 'lasso', 'brush', 'voice'], fireMult: 0 });
  world.ship.invuln = Infinity;
  world.ship.cooldown = Infinity;
  const events = [];
  for (let i = 0; i < (SECS + LATE) * 60 && !ofType(events, 'coilLock').length; i++) {
    step(world);
    events.push(...world.events.splice(0));
  }
  const lock = ofType(events, 'coilLock')[0];
  assert.ok(lock, 'the head locks the coil');
  const score = world.score;
  for (let i = 0; i < delay / TICK; i++) { // the breath and the coil go on while the ship waits where it is
    step(world, 1, at(world.ship.x, world.ship.y));
    events.push(...world.events.splice(0));
  }
  fly(world, lock.x + LOOP_R, lock.y, events); // out to the loop's edge, then round (the way `dir` says) and a little past
  const turn = Math.ceil((2 * Math.PI * LOOP_R) / FLY) + 4;
  for (let i = 1; i <= laps * turn && !ofType(events, 'dragonCall').length; i++) {
    const a = dir * (i / turn) * 2.2 * Math.PI;
    step(world, 1, at(lock.x + LOOP_R * Math.cos(a), lock.y + LOOP_R * Math.sin(a)));
    events.push(...world.events.splice(0));
  }
  assert.equal(ofType(events, 'lasso').length, 1, 'the loop closed');
  assert.equal(ofType(events, 'dragonCall').length, 1, 'it called the dragon');
  assert.equal(ofType(events, 'dragonFold').length, 0);
  assert.deepEqual([world.course.called, world.course.ally.parts.length, world.score - score >= DRAGON_CALL_SCORE], [1, DRAGON_N, true]);
  assert.equal(world.pickups.length, 1, 'the call dropped one');
  assert.ok(world.aliens.every((a) => a.path !== 'dragon' || a.hp <= 0), 'no hostile dragon is left');
  return { world, events };
}

test('a loop round a coiling dragon calls it; led through a Flock, every mote is cut and the last one drops', () => {
  const { world, events } = called([flock(0, FLOCK_X)]);
  const motes = () => world.aliens.filter((a) => a.path === 'flock' && a.hp > 0);
  assert.equal(motes().length, FLOCK_N, 'the flock is whole when the call comes');
  const kills = ofType(events, 'kill').length;
  const drops = new Set(world.pickups); // every pickup seen from the call on, the call's own the first
  const seen = () => world.pickups.forEach((p) => drops.add(p));
  for (let lap = 0; lap < LAPS && motes().length && world.course.ally; lap++) { // round the ring the motes ride
    const c = { x: motes().reduce((t, a) => t + a.x, 0) / motes().length, y: motes().reduce((t, a) => t + a.y, 0) / motes().length };
    fly(world, c.x + FLOCK_R, c.y, events);
    const n = Math.ceil((2 * Math.PI * FLOCK_R) / FLY);
    for (let i = 1; i <= n; i++) {
      const a = (i / n) * 2 * Math.PI;
      step(world, 1, at(c.x + FLOCK_R * Math.cos(a), c.y + FLOCK_R * Math.sin(a) + FLOCK_VY * i * TICK));
      events.push(...world.events.splice(0));
      seen();
    }
  }
  assert.equal(motes().length, 0, 'every mote is cut');
  step(world); // the drop for a flock that has died out comes on the next tick
  seen();
  assert.ok(drops.size >= 2, 'the last mote drops one beside the call\'s');
  assert.ok(world.course.ally && world.course.ally.t < CALL_SECS, 'with time to spare');
  assert.ok(ofType(events, 'brushCut').length >= FLOCK_N - 1, 'the ally cuts them (the ship, flown through the wheel, may take one itself)');
  assert.equal(ofType(events, 'kill').length - kills, FLOCK_N);
});

test('a called dragon led back and forth over a scrolling turret row washes every turret', () => {
  const { world, events } = called([]);
  const rowY = world.ship.y; // the ship holds this line and the row scrolls down onto it
  fly(world, TURRETS.at(-1) + SIDE_X, rowY, events);
  const row = TURRETS.map((x) => {
    const g = { id: world.nextId++, kind: 'turret', at: 0, x, hp: hpFor('turret'), cool: Infinity };
    world.course.ground.push(g);
    put(world, g, rowY - ROW_LEAD);
    return g;
  });
  const hp = row.map((g) => g.hp);
  for (let pass = 0; pass < PASSES && row.some((g, k) => g.hp >= hp[k]); pass++) fly(world, pass % 2 ? TURRETS.at(-1) + SIDE_X : TURRETS[0] - SIDE_X, rowY, events);
  assert.ok(row.every((g, k) => g.hp < hp[k]), 'every turret is washed');
  assert.ok(world.course.ally && world.course.ally.t < CALL_SECS, 'with time to spare');
  assert.ok(ofType(events, 'runBurst').length >= TURRETS.length);
});

test('the call lands whenever the loop is started, either way round: the dragon breath does not bite the half-drawn loop', () => {
  let stops = 0;
  for (const delay of DELAYS) {
    for (const dir of [1, -1]) {
      const { world, events } = called([], { delay, dir, laps: 2 });
      assert.equal(world.course.called, 1, `called after a wait of ${delay} s, direction ${dir}`);
      stops += ofType(events, 'lineStop').length; // fireMult 0 silences the aliens' guns, not the head's breath: it is the only fire here
    }
  }
  assert.ok(stops > 0, 'the breath met the half-drawn loop in at least one run');
});
