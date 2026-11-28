import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TICK, ALIEN_R } from '../../src/core/kinds.js';
import { SHIP_SPEED } from '../../src/core/ship.js';
import { LASSO_RECHARGE } from '../../src/core/course-lasso.js';
import { DRAGON_N, DRAGON_GAP } from '../../src/core/course-dragon.js';
import { RUN_DMG } from '../../src/core/course-run.js';
import { CALL_SECS, CALL_LAG, CALL_V, CLIMB_V, DRAGON_CALL_SCORE, stepAlly } from '../../src/core/course-voice.js';
import { stateHash } from '../../src/core/state-hash.js';
import { step, drain, ofType } from './world-kit.js';
import { circle, lassoWorld, bullet, gnd, CX, CY } from './course-lasso-kit.js';

// Your voice (world 22, Leg 5): a loop round a dragon's head calls it; the ally follows, cuts, stops fire and washes (course-voice.js).
const VOICE = ['line', 'lasso', 'brush', 'voice'];
const GAP_PX = DRAGON_GAP * 60; // px between hostile parts the tests lay out: well inside a loop

// A hostile dragon with its head at (x, y), laid out by hand and never stepped (the tests call the pieces they test).
function dragon(world, x, y, gap = GAP_PX) {
  const group = world.nextId;
  for (let i = 0; i < DRAGON_N; i++) {
    world.aliens.push({ id: world.nextId++, role: 'grunt', x: x + i * gap, y, hp: i === 0 ? 5 : 3, maxHp: 3, mode: 'path', path: 'dragon', t: 0, x0: x, aim: null, group, i, pattern: 'heavy' });
  }
  return world.aliens.filter((a) => a.group === group);
}
const flyingAlly = (world, x = CX, y = CY) => {
  stepAlly(world, TICK); // no ally: nothing happens
  const mine = dragon(world, x, y);
  world.course.abilities.push('voice');
  circle(world);
  return mine;
};

test('without the ability a loop round a dragon head calls nothing; with it the dragon leaves quietly, scores once, drops once', () => {
  const plain = lassoWorld(['line', 'lasso']);
  const kept = dragon(plain, CX, CY);
  circle(plain);
  assert.deepEqual([kept.every((a) => a.hp > 0), plain.course.ally, plain.course.called, ofType(drain(plain), 'dragonCall').length], [true, null, 0, 0]);

  const w = lassoWorld(VOICE);
  const mine = dragon(w, CX, CY);
  const [score, kills] = [w.score, w.kills];
  drain(w);
  circle(w);
  const calls = ofType(drain(w), 'dragonCall');
  assert.equal(calls.length, 1);
  assert.ok(calls[0].poly.length >= 16 && calls[0].poly.length % 2 === 0);
  assert.ok(mine.every((a) => a.hp <= 0 && a.left), 'the parts leave');
  assert.deepEqual([w.score - score, w.kills, w.pickups.length, w.course.called], [DRAGON_CALL_SCORE, kills, 1, 1]);
  assert.equal(w.course.lassoCool, LASSO_RECHARGE, 'the loop spent its ink and started the recharge');
  assert.equal(w.course.ally.parts.length, DRAGON_N);
  assert.notEqual(stateHash(w), stateHash(plain));
});

test('one ally at a time: a second dragon looped while one flies is not called', () => {
  const w = lassoWorld(VOICE);
  dragon(w, CX, CY);
  circle(w);
  const second = dragon(w, CX, CY);
  w.course.lassoCool = 0;
  drain(w);
  circle(w);
  assert.ok(second.every((a) => a.hp > 0));
  assert.deepEqual([w.course.called, ofType(drain(w), 'dragonCall').length], [1, 0]);
});

test('the head makes for the ship CALL_LAG back, never faster than CALL_V; a pointer jump does not yank it', () => {
  const w = lassoWorld(VOICE);
  flyingAlly(w);
  const head = () => w.course.ally.parts[0];
  const ship = w.ship;
  assert.ok(CALL_V < SHIP_SPEED);
  let last = { ...head() };
  Object.assign(ship, { x: CX + 1000, y: CY });
  for (let i = 0; i < 20; i++) {
    stepAlly(w, TICK);
    assert.ok(Math.hypot(head().x - last.x, head().y - last.y) <= CALL_V * TICK + 1e-6);
    last = { ...head() };
  }
  assert.ok(head().x - CX <= CALL_V * 20 * TICK + 1e-6 && head().x > CX, 'on its way, not there');
  for (let i = 0; i < Math.round((CALL_LAG + 1.5) / TICK); i++) stepAlly(w, TICK);
  assert.ok(Math.hypot(head().x - ship.x, head().y - ship.y) < 1, 'it has caught up');
});

test('its parts stop bullets but not lasers, cut craft, wash ground once per wet spell, and never touch the ship', () => {
  const w = lassoWorld(VOICE);
  flyingAlly(w);
  Object.assign(w.ship, { x: 100, y: 100 });
  const [p3, p5] = [w.course.ally.parts[3], w.course.ally.parts[5]];
  const aimed = bullet(w, p3.x, p3.y);
  const laser = bullet(w, p3.x, p3.y, 'laser');
  const craft = w.aliens[0];
  Object.assign(craft, { x: p5.x, y: p5.y });
  const stone = gnd(w, 'stone', p5.x, p5.y, RUN_DMG * 3);
  const lives = w.ship.lives;
  w.ship.invuln = 0;
  Object.assign(w.ship, { x: p3.x, y: p3.y });
  stepAlly(w, TICK);
  assert.deepEqual([aimed.life, laser.life > 0, craft.hp <= 0, stone.hp, w.ship.lives], [0, true, true, RUN_DMG * 2, lives]);
  stepAlly(w, TICK);
  assert.equal(stone.hp, RUN_DMG * 2, 'washed once per spell');
});

test('after CALL_SECS it climbs off the top, cutting nothing', () => {
  const w = lassoWorld(VOICE);
  flyingAlly(w);
  w.ship.x = CX;
  let ticks = 0;
  while (w.course.ally && ticks < 60 * 20) {
    stepAlly(w, TICK);
    ticks++;
    if (w.course.ally && w.course.ally.t > CALL_SECS) {
      const b = bullet(w, w.course.ally.parts[2].x, w.course.ally.parts[2].y);
      stepAlly(w, TICK);
      assert.ok(b.life > 0, 'its time is up: no more stopping fire');
      b.life = 0;
      w.bullets.length = 0;
    }
  }
  assert.equal(w.course.ally, null);
  const climb = ((CALL_SECS + (DRAGON_N - 1) * DRAGON_GAP) * 60) + (CY + 80) / (CLIMB_V * TICK) + 5 * 60;
  assert.ok(ticks <= climb, `gone after ${ticks} ticks`);
  assert.equal(w.course.called, 1);
});

test('a death ends the call: the ally is gone at the respawn, called stays, nothing cuts or washes after', () => {
  const w = lassoWorld(VOICE);
  flyingAlly(w);
  w.course.respawn = 0.001;
  step(w);
  assert.deepEqual([w.course.ally, w.course.called], [null, 1]);
  drain(w);
  const stone = gnd(w, 'stone', CX, CY, RUN_DMG * 3);
  for (let i = 0; i < 5; i++) step(w);
  assert.deepEqual([stone.hp, ofType(drain(w), 'runBurst').length], [RUN_DMG * 3, 0]);
});

// The called dragon with its wake laid by hand: every place far off but `at`, a list of [parts back, x, y].
function lay(w, ...at) {
  const { ally } = w.course;
  ally.wake.fill({ x: 5, y: 5 });
  const n = ally.wake.length;
  for (const [back, x, y] of at) ally.wake[n - back * Math.round(DRAGON_GAP / TICK)] = { x, y }; // one tick on, the part is at n - 1 - back * gap
  Object.assign(w.ship, { x: 5, y: 5 });
  ally.path.fill({ x: 5, y: 5 });
}

test('two dragons, one called: ally body parts cut the other\'s body, only the ally head folds the other; one drop each', () => {
  const w = lassoWorld(VOICE);
  flyingAlly(w);
  const other = dragon(w, 1200, 800, 100);
  const drops = w.pickups.length; // the call's
  lay(w, [1, other[0].x, other[0].y], [2, other[3].x, other[3].y]);
  w.course.ally.wake[w.course.ally.wake.length - 1] = { x: 5, y: 5 };
  stepAlly(w, TICK);
  assert.deepEqual([other[0].hp > 0, other[3].hp <= 0, other[2].hp > 0], [true, true, true], 'a body part cuts a body part, not a head');
  assert.equal(w.pickups.length, drops, 'no drop for a cut body part');
  lay(w, [0, other[0].x, other[0].y]);
  stepAlly(w, TICK);
  assert.ok(other[0].hp <= 0, 'the ally head cuts the head');
  w.course.ally.t = CALL_SECS; // no more cutting while the world steps on and folds it
  step(w);
  assert.equal(ofType(drain(w), 'dragonFold').length, 1);
  assert.equal(w.pickups.length, drops + 1);
});

test('a dragon whose body is all cut away can still be called, as a wake of one point', () => {
  const w = lassoWorld(VOICE);
  const [head, ...body] = dragon(w, CX, CY);
  w.aliens = w.aliens.filter((a) => !body.includes(a)); // cut away and swept out
  w.course.abilities.push('voice');
  circle(w);
  assert.equal(w.course.called, 1);
  assert.equal(head.left, true);
  assert.equal(w.course.ally.parts.length, 1);
  for (let i = 0; i < 20; i++) step(w);
  assert.ok(w.course.ally.parts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
});
