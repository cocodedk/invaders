import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MID_X } from '../../src/core/kinds.js';
import { SPAWN_Y, BOXES, BREAK_SECS, BAND_MIN } from '../../src/core/course-kinds.js';
import { GROUND_HP, GROUND_SCORE } from '../../src/core/course-ground.js';
import { EMBER_SAFE } from '../../src/core/course-ember.js';
import { STACK_W, STACK_H, STACK_PERIOD, PLUME_WARN, PLUME_R, PLUME_SECS, plumeOf, stepStacks } from '../../src/core/course-stack.js';
import { stack } from '../../src/core/levels-8-kit.js';
import { step, drain, ofType, FIRE, TICK } from './world-kit.js';
import { flight } from './course-kit.js';
import { hline, put, Y } from './course-line-kit.js';

// Kiln stacks (world 22, Leg 6), the core. Test-local: speed 100 px/s unless a test says otherwise.
const SPEED = 100;
const WARN_PX = PLUME_WARN * SPEED;
const LIT_PX = PLUME_SECS * SPEED;
const SHIP_Y = 900;

// A world with one stack and the scroll `d` px past it; the line ability is held. The scroll puts the stack at row SPAWN_Y + d, and so does the
// stack here, unless `y` says otherwise (a test that only calls stepStacks, which reads the stack's y, never the scroll's).
const DIST = 5000;
function kiln(d, { y = SPAWN_Y + d, x = MID_X, speed = SPEED, starts = ['line', 'lasso'], hp } = {}) {
  const world = flight([], { speed, starts });
  const g = { id: world.nextId++, ...stack(DIST - d, x), y, hp: hp ?? GROUND_HP.stack };
  world.course.ground.push(g);
  world.course.dist = DIST;
  world.ship.invuln = Infinity;
  return { world, g };
}
const plume = (world, g, speed = SPEED) => plumeOf(world.course, g, speed);

test('the kind: a box, its entry carries the size, and it has hp and a score of its own', () => {
  assert.ok(BOXES.includes('stack'));
  assert.deepEqual(stack(7, 300), { kind: 'stack', at: 7, x: 300, w: STACK_W, h: STACK_H });
  assert.ok(GROUND_HP.stack > 0 && BREAK_SECS.stack > 0 && GROUND_SCORE.stack > 0);
  assert.ok(2 * PLUME_R < BAND_MIN, 'a plume never spans the band');
  assert.ok(PLUME_WARN > 0 && PLUME_SECS > 0 && PLUME_R > 0);
  assert.ok((PLUME_WARN + PLUME_SECS) * SPEED < STACK_PERIOD, 'the puff ends before the next warning');
  assert.ok(EMBER_SAFE > 0);
});

test('the plume is a pure function of the scroll past the stack: dark, then it glows PLUME_WARN s, then it stands PLUME_SECS s, every STACK_PERIOD', () => {
  const at = (d) => plumeOf({ dist: 500 + d }, { at: 500 }, SPEED);
  assert.deepEqual(at(-1), { glow: 0, lit: false, r: 0 });
  assert.equal(at(0).glow, 0);
  assert.ok(at(0).r === PLUME_R && !at(0).lit, 'the dotted reach shows from the start of the warning');
  const mid = at(WARN_PX / 2);
  assert.ok(Math.abs(mid.glow - 0.5) < 1e-9 && !mid.lit);
  const lit = at(WARN_PX);
  assert.deepEqual(lit, { glow: 0, lit: true, r: PLUME_R });
  assert.equal(at(WARN_PX + LIT_PX - 1).lit, true);
  assert.deepEqual(at(WARN_PX + LIT_PX), { glow: 0, lit: false, r: 0 });
  for (const d of [0, WARN_PX / 3, WARN_PX + 5, WARN_PX + LIT_PX + 5]) {
    const [a, b] = [at(d + 3 * STACK_PERIOD), at(d)];
    assert.ok(Math.abs(a.glow - b.glow) < 1e-9 && a.lit === b.lit && a.r === b.r, 'd ' + d);
  }
  assert.deepEqual(plumeOf({ dist: 9000 + 40 }, { at: 9000 }, SPEED), at(40), 'the same scroll past the stack, wherever it stands');
});

test('it glows PLUME_WARN s before it puffs: at the scroll\'s speed, that is the ticks between the first glow and the lit plume', () => {
  const { world, g } = kiln(0);
  let glowTicks = 0;
  while (!plume(world, g).lit) {
    if (plume(world, g).glow > 0) glowTicks++;
    world.course.dist += SPEED * TICK;
  }
  assert.ok(Math.abs(glowTicks * TICK - PLUME_WARN) <= 2 * TICK, 'glowed ' + glowTicks * TICK + ' s');
});

// A stroke of 20 segments along the row with the stack's top over it: the plume is round (460, Y).
const STACK_X = 460;
const inked = (d) => {
  const k = kiln(d, { x: STACK_X, y: Y + STACK_H / 2 });
  hline(k.world, 300, 20);
  put(k.world, 1400, 300); // the pen far away: its safe stretch touches nothing under the plume
  k.world.course.pen = { x: 1400, y: 300 };
  return k;
};

test('ink inside a lit plume catches: the ink older than it is ash and the coal sits on the oldest segment in the plume', () => {
  const { world } = inked(WARN_PX + 1);
  const before = world.course.line.length;
  const first = world.course.line.findIndex((s) => STACK_X - s.x2 <= PLUME_R); // the stroke lies left of the stack's x, along the row
  stepStacks(world);
  const { line } = world.course;
  assert.ok(first > 0);
  assert.equal(line.length, before - first);
  assert.equal(line[0].c, 0);
  assert.ok(line.slice(1).every((s) => s.c === undefined));
});

test('ink outside the plume, before it is lit, after it is over, or wet does not catch', () => {
  for (const d of [WARN_PX / 2, WARN_PX + LIT_PX + 1]) {
    const { world } = inked(d);
    stepStacks(world);
    assert.equal(world.course.line.length, 20, 'd ' + d);
    assert.ok(world.course.line.every((s) => s.c === undefined));
  }
  const far = kiln(WARN_PX + 1, { x: 1500, y: Y + STACK_H / 2 });
  hline(far.world, 300, 20);
  stepStacks(far.world);
  assert.ok(far.world.course.line.every((s) => s.c === undefined), 'a plume far from the ink');
  const wet = inked(WARN_PX + 1);
  for (const s of wet.world.course.line) s.w = 1;
  stepStacks(wet.world);
  assert.ok(wet.world.course.line.every((s) => s.c === undefined), 'wet ink does not catch');
});

test('ink within EMBER_SAFE of the pen does not catch: a glider that draws right under a plume keeps its fresh ink', () => {
  const { world } = inked(WARN_PX + 1);
  world.course.pen = { x: STACK_X, y: Y }; // the pen under the plume: every segment in it is within the safe stretch or beyond it
  stepStacks(world);
  assert.equal(world.course.line.length, 20);
  assert.ok(world.course.line.every((s) => s.c === undefined), 'the whole stroke lies within EMBER_SAFE of the pen');
});

test('a world step runs the stacks: a lit plume over ink sets it alight through stepCourse', () => {
  const k = kiln(STACK_PERIOD + WARN_PX + 1, { x: STACK_X });
  const row = SPAWN_Y + STACK_PERIOD + WARN_PX + 1 - STACK_H / 2; // the stack's top, where the scroll puts the stack
  hline(k.world, 300, 20, row); // the glider rests at the stroke's end (620), 160 px from the plume's reach: the safe stretch leaves the rest to catch
  step(k.world);
  assert.ok(k.world.course.line.some((s) => s.c !== undefined));
  assert.ok(k.world.course.line.length < 20);
});

test('the plume never hurts the ship, and the ship in a lit plume above the stack loses nothing', () => {
  const { world, g } = kiln(STACK_PERIOD + WARN_PX + 1);
  const sy = g.y - STACK_H / 2 - 40;
  Object.assign(world.ship, { x: g.x, y: sy, fromX: g.x, fromY: sy, invuln: 0 });
  assert.ok(plume(world, g).lit);
  step(world, 3);
  assert.equal(world.hits, 0);
  assert.ok(world.ship.alive);
});

test('a stack rams while it stands; a broken one does not', () => {
  const standing = kiln(SHIP_Y - SPAWN_Y);
  Object.assign(standing.world.ship, { x: MID_X, y: SHIP_Y, fromX: MID_X, fromY: SHIP_Y, invuln: 0 });
  step(standing.world);
  assert.equal(standing.world.hits, 1);
  assert.equal(ofType(drain(standing.world), 'shipHit')[0].source, 'stack');
  const broken = kiln(SHIP_Y - SPAWN_Y, { hp: 0 });
  Object.assign(broken.world.ship, { x: MID_X, y: SHIP_Y, fromX: MID_X, fromY: SHIP_Y, invuln: 0 });
  step(broken.world);
  assert.equal(broken.world.hits, 0);
});

test('steady fire breaks a stack in about BREAK_SECS.stack, and it pays GROUND_SCORE', () => {
  const { world } = kiln(SHIP_Y - 150 - SPAWN_Y, { speed: 0 });
  world.ship.invuln = Infinity;
  Object.assign(world.ship, { x: MID_X, y: SHIP_Y, fromX: MID_X, fromY: SHIP_Y });
  const score = world.score;
  let ticks = 0;
  while (world.course.ground.some((g) => g.kind === 'stack') && ticks < 60 * 20) { step(world, 1, FIRE); ticks++; }
  assert.ok(Math.abs(ticks * TICK - BREAK_SECS.stack) <= 0.25, 'took ' + (ticks * TICK).toFixed(2));
  assert.ok(world.score - score >= GROUND_SCORE.stack);
});

test('a broken stack neither puffs nor catches', () => {
  const { world } = inked(WARN_PX + 1);
  world.course.ground[0].hp = 0;
  stepStacks(world);
  assert.ok(world.course.line.every((s) => s.c === undefined));
  assert.equal(ofType(drain(world), 'stackPuff').length, 0);
});

test('each puff is said once, at the plume\'s centre, while the stack is on the screen', () => {
  const world = flight([stack(0, 700)], { speed: SPEED });
  const events = [];
  for (let i = 0; i < 60 * 25; i++) { step(world); events.push(...ofType(drain(world), 'stackPuff')); }
  assert.equal(events.length, 2, 'puffs at d = WARN_PX and WARN_PX + STACK_PERIOD, both in view; the third is below the screen');
  for (const e of events) {
    assert.equal(e.x, 700);
    assert.ok(e.y > 0 - STACK_H / 2 && e.y < 1080);
  }
});
