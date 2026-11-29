import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MID_X, TICK } from '../../src/core/kinds.js';
import { SHIP_R, LIVES, SHOT_SPEED, bolt } from '../../src/core/ship.js';
import { SPAWN_Y, BREAK_SECS, hpFor } from '../../src/core/course-kinds.js';
import { GROUND_HP, GROUND_SCORE, hurtGround } from '../../src/core/course-ground.js';
import { CRANE_L, ARM_W, CRANE_SWING, CRANE_PERIOD, armOf } from '../../src/core/course-crane.js';
import { crane } from '../../src/core/levels-8-kit.js';
import { at, step, drain, ofType } from './world-kit.js';
import { flight } from './course-kit.js';
import { circle, lassoWorld, gnd, CX, CY } from './course-lasso-kit.js';
import { hline } from './course-line-kit.js';

// Bell cranes (world 22, Leg 5): a ground kind whose arm swings across the band, its angle a function of dist - at (course-crane.js).
const SPEED = 100;
const DIST = 2000;
const QUAY = 100; // the left quay's x: the arm reaches inward, to the right
const FLAT = (CRANE_PERIOD * 3) / 4; // dist - at at which the arm lies level (low enough on the screen to cross)
const hp = hpFor('crane');
const arm = (world, g) => armOf(world.course, g);
// A quiet course world holding a crane on the left quay whose arm is level on the next tick, at screen row (SPAWN_Y + FLAT).
function harbour(o = {}) {
  const world = flight([], { speed: SPEED });
  world.course.dist = DIST - SPEED * TICK;
  const g = { id: world.nextId++, kind: 'crane', at: DIST - FLAT, x: QUAY, y: 0, hp, side: -1, half: 0, ...o };
  world.course.ground.push(g);
  return { world, g };
}

test('the kit entry, the constants and the kind\'s hp and score', () => {
  assert.deepEqual(crane(7, QUAY, -1), { kind: 'crane', at: 7, x: QUAY, side: -1 });
  assert.equal(GROUND_HP.crane, hp);
  assert.ok(hp > 0 && BREAK_SECS.crane > 0);
  assert.ok(GROUND_SCORE.crane > GROUND_SCORE.turret);
  assert.ok(CRANE_L > 0 && ARM_W > 0 && CRANE_SWING > 0 && CRANE_PERIOD > 0);
});

test('the arm is a pure function of dist - at: the same scroll past the crane, the same arm, wherever it stands', () => {
  const [a, b] = [{ x: QUAY, y: 300, at: 100, side: -1 }, { x: QUAY, y: 300, at: 5000, side: -1 }];
  for (const d of [0, 123, FLAT, 777]) {
    const one = armOf({ dist: 100 + d }, a);
    const two = armOf({ dist: 5000 + d }, b);
    assert.deepEqual(one, two);
    assert.ok(Math.abs(Math.hypot(one.x2 - one.x1, one.y2 - one.y1) - CRANE_L) < 1e-9, 'the reach is CRANE_L');
    assert.deepEqual([one.x1, one.y1], [QUAY, 300]);
  }
  const level = armOf({ dist: FLAT }, { ...a, at: 0 });
  assert.ok(Math.abs(level.y2 - level.y1) < 1e-9 && level.x2 > QUAY, 'level, inward');
  const mirror = armOf({ dist: FLAT }, { ...a, at: 0, side: 1 });
  assert.ok(mirror.x2 < QUAY, 'a crane on the right quay reaches left');
  const ends = [0, CRANE_PERIOD / 2].map((d) => armOf({ dist: d }, { ...a, at: 0 }));
  assert.ok(Math.abs(Math.abs(ends[0].y2 - 300) - CRANE_L * Math.sin(CRANE_SWING)) < 1e-9, 'a swing ends at CRANE_SWING');
  assert.ok(Math.abs(ends[0].y2 - 300 + ends[1].y2 - 300) < 1e-9, 'one end up, the other down');
});

test('it rams a ship whose move crosses the arm, and not one that crosses beyond its reach', () => {
  const { world } = harbour();
  const cross = (x) => {
    Object.assign(world.ship, { x, y: 700, fromX: x, fromY: 700, invuln: 0 });
    world.hits = 0;
    step(world, 1, at(x, 400)); // from 700 up to 400: the level arm lies at the row between
  };
  const row = SPAWN_Y + FLAT; // the arm's row
  assert.ok(row > 400 && row < 700, 'the test row lies between the two ends of the move');
  cross(QUAY + CRANE_L / 2);
  assert.equal(world.hits, 1);
  assert.equal(world.ship.lives, LIVES - 1);
  assert.equal(ofType(world.events, 'shipHit')[0].source, 'crane');
  const beyond = harbour();
  Object.assign(beyond.world.ship, { x: QUAY + CRANE_L + 3 * SHIP_R, y: 700, fromX: QUAY + CRANE_L + 3 * SHIP_R, fromY: 700, invuln: 0 });
  step(beyond.world, 1, at(QUAY + CRANE_L + 3 * SHIP_R, 400));
  assert.equal(beyond.world.hits, 0);
});

test('a broken crane rams nothing and wipes nothing', () => {
  const { world, g } = harbour({ hp: 0 });
  Object.assign(world.ship, { x: QUAY + 100, y: 700, fromX: QUAY + 100, fromY: 700, invuln: 0 });
  step(world, 1, at(QUAY + 100, 400));
  assert.equal(world.hits, 0);
  const live = harbour();
  live.world.course.abilities.push('line');
  live.world.course.line.push({ x1: QUAY + 100, y1: 100, x2: QUAY + 100, y2: 300, t: 0 });
  g.hp = 0;
  live.g.hp = 0;
  step(live.world);
  assert.equal(live.world.course.line.length, 1);
});

test('it wipes the ink the arm sweeps through, and only that', () => {
  const { world, g } = harbour();
  world.course.abilities.push('line');
  const row = SPAWN_Y + FLAT;
  const x = QUAY + CRANE_L / 2;
  world.course.line.push({ x1: x, y1: row - 60, x2: x, y2: row + 60, t: 0 }); // across the arm
  world.course.line.push({ x1: x, y1: row + 200, x2: x + 16, y2: row + 200, t: 0 }); // well clear
  world.course.line.push({ x1: QUAY + CRANE_L + 80, y1: row - 61, x2: QUAY + CRANE_L + 80, y2: row + 60, t: 0 }); // past the tip
  step(world);
  assert.equal(world.course.line.length, 2);
  assert.ok(world.course.line.every((s) => s.y1 !== row - 60));
  assert.ok(g.hp > 0);
});

test('a half-drawn loop the arm crosses is wiped, so it never closes; a called dragon is not touched', () => {
  const { world, g } = harbour();
  Object.assign(world.course, { abilities: ['line', 'lasso', 'voice'] });
  world.ship.invuln = Infinity;
  const row = SPAWN_Y + FLAT;
  const x = QUAY + CRANE_L / 2;
  hline(world, x - 64, 8, row + 30); // ink lying beside the arm: nothing crosses it
  const before = world.course.line.length;
  world.course.line.push({ x1: x, y1: row - 40, x2: x, y2: row + 40, t: 0 });
  Object.assign(world.ship, { x, y: row, fromX: x, fromY: row });
  const ally = { t: 0, parts: [], path: [], wake: [{ x, y: row }] };
  world.course.ally = ally;
  step(world);
  assert.equal(world.course.line.filter((l) => l.x1 === x && l.y1 === row - 40).length, 0, 'the stroke across the arm is gone');
  assert.ok(world.course.line.length >= before, 'the ink beside it stays');
  assert.equal(world.course.ally, ally, 'the arm does not take the ally');
  assert.ok(ally.parts.length > 0);
  assert.ok(g.hp > 0);
});

test('a shot touching the arm or the pivot hurts it; one that misses both does not', () => {
  const world = flight([crane(SPAWN_Y - 400, QUAY, -1)], { speed: 0 });
  Object.assign(world.ship, { x: MID_X, y: 900, fromX: MID_X, fromY: 900, invuln: Infinity });
  step(world);
  drain(world);
  const g = world.course.ground[0];
  const a = arm(world, g);
  const fire = (x, y) => {
    world.shots.push({ ...bolt(x, y, 0, -SHOT_SPEED), life: 1 });
    step(world);
  };
  const [mx, my] = [(a.x1 + a.x2) / 2, (a.y1 + a.y2) / 2];
  fire(mx, my + 10);
  assert.equal(g.hp, hp - 1, 'the arm');
  assert.equal(ofType(world.events, 'groundHit')[0].kind, 'crane');
  fire(g.x, g.y + 10);
  assert.equal(g.hp, hp - 2, 'the pivot');
  fire(a.x2 + 3 * ARM_W + 80, a.y2 + 10);
  assert.equal(g.hp, hp - 2, 'beyond the tip');
  assert.equal(world.shots.length, 1, 'the miss flies on');
});

test('a loop, a wash and a burst reach the crane at the pivot: round, the arm ignored', () => {
  const world = lassoWorld();
  const g = gnd(world, 'crane', CX, CY, 1, { side: -1, half: 0 });
  circle(world);
  const [lasso] = ofType(world.events, 'lasso');
  assert.equal(lasso.ground, 1);
  assert.equal(g.hp, 0);
  const far = lassoWorld();
  const h = gnd(far, 'crane', CX - 150, CY, 1, { side: -1, half: 0, at: 0 });
  h.at = far.course.dist - FLAT;
  circle(far, { r: 100 }); // the arm reaches into the loop, the pivot stays outside
  assert.equal(ofType(far.events, 'lasso')[0].ground, 0);
  assert.equal(h.hp, 1);
});

test('breaking one pays GROUND_SCORE.crane and says groundKill', () => {
  const { world, g } = harbour();
  hurtGround(world, g, g.hp);
  const [kill] = ofType(world.events, 'groundKill');
  assert.equal(kill.kind, 'crane');
  assert.equal(kill.score, GROUND_SCORE.crane);
});

test('a clang at each end of a swing, at the bell, while the crane is on the screen', () => {
  const world = flight([crane(0, QUAY, -1)], { speed: 400 });
  world.ship.invuln = Infinity;
  world.ship.cooldown = Infinity;
  const clangs = [];
  for (let i = 0; i < 600; i++) {
    step(world);
    for (const e of ofType(world.events, 'craneClang')) {
      const g = world.course.ground[0];
      clangs.push({ e, dist: world.course.dist, g: { ...g } });
    }
    drain(world);
  }
  assert.ok(clangs.length >= 2, 'at least two ends seen');
  for (const c of clangs) {
    const a = armOf({ dist: c.dist }, c.g);
    assert.ok(Math.hypot(c.e.x - a.x2, c.e.y - a.y2) < 1e-6, 'the bell is the arm tip');
    const p = (c.dist - c.g.at) / CRANE_PERIOD;
    assert.ok(Math.abs(p * 2 - Math.round(p * 2)) < 0.05 * 2, 'at the end of a swing');
  }
  assert.deepEqual(clangs.map((c) => c.e.type), clangs.map(() => 'craneClang'));
});
