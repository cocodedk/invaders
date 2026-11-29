import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hurtAlien } from '../../src/core/aliens.js';
import { SPAWN_Y, BREAK_SECS, SHOT_SECS } from '../../src/core/course-kinds.js';
import { hurtGround, GROUND_SCORE } from '../../src/core/course-ground.js';
import { REBIRTH_SECS, REBIRTH_WARN, dropAsh } from '../../src/core/course-ash.js';
import { FALL_SECS, PHOENIX_N, PHOENIX_SCORE } from '../../src/core/course-phoenix.js';
import { SPEED, X, heaps, birds, folded, drained } from './course-ash-kit.js';
import { TICK, step, seconds, ofType } from './world-kit.js';
import { launched } from './course-kit.js';
import { HEIGHT } from '../../src/core/kinds.js';

const SLACK = 2 * SHOT_SECS;

test('the constants: a heap is put out within BREAK_SECS.ash, well before the stir ends the wait', () => {
  assert.ok(REBIRTH_WARN > 0 && REBIRTH_WARN < REBIRTH_SECS);
  assert.ok(BREAK_SECS.ash + SLACK < REBIRTH_SECS - REBIRTH_WARN);
  assert.ok(GROUND_SCORE.ash > 0);
});

test('a fold leaves one heap where the body was, with its countdown, the bird x, and drifting with the land', () => {
  const { w, at } = folded();
  const [g, ...more] = heaps(w);
  assert.equal(more.length, 0);
  assert.equal(w.aliens.length, 0);
  assert.ok(Math.abs(g.x - at.x) < 1e-9);
  assert.ok(Math.abs(g.y - at.y) < 1e-6, 'it stands where the body was');
  assert.equal(g.x0, at.x0);
  assert.ok(g.hp > 0 && g.rise > REBIRTH_SECS - 0.1 && g.rise <= REBIRTH_SECS);
  const y = g.y;
  seconds(w, 1);
  assert.ok(Math.abs(g.y - (y + SPEED)) < 1e-6, 'one second of scroll moves it by the scroll');
  assert.ok(Math.abs(g.y - (SPAWN_Y + w.course.dist - g.at)) < 1e-6);
});

test('it stirs once, REBIRTH_WARN s before it rises, and not before', () => {
  const { w } = folded();
  const [g] = heaps(w);
  const events = [];
  let stirAt = null;
  while (g.hp > 0 && g.rise > 0.05) {
    step(w);
    for (const e of w.events) if (e.type === 'ashStir') { events.push(e); stirAt ??= g.rise; }
    w.events.length = 0;
  }
  assert.equal(events.length, 1);
  assert.ok(Math.abs(stirAt - REBIRTH_WARN) < 2 * TICK, 'stirred at ' + stirAt);
  assert.ok(Math.abs(events[0].x - g.x) < 1e-9);
});

test('whole and in view at 0 it goes, and a reborn phoenix rises from it round its x', () => {
  const { w } = folded();
  const [g] = heaps(w);
  const gx = g.x;
  const evs = drained(w, REBIRTH_SECS + 0.2);
  const [rise, ...more] = ofType(evs, 'phoenixRise');
  assert.ok(rise && more.length === 0);
  assert.ok(Math.abs(rise.x - gx) < 1e-9);
  assert.equal(heaps(w).length, 0, 'the heap went');
  const bs = birds(w);
  assert.equal(bs.length, PHOENIX_N);
  assert.ok(bs.every((a) => a.reborn === true && a.path === 'phoenix'));
  const body = bs.find((a) => a.i === 0);
  assert.ok(Math.abs(body.x0 - gx) < 1e-9, 'it flies round the heap x');
  assert.ok(body.hp > 0 && body.y > 0);
});

test('a reborn bird rises: it climbs from the heap to the swoop, in the time a bird falls in', () => {
  const { w } = folded();
  const [h] = heaps(w);
  while (h.rise > 2 * TICK) step(w);
  const gy = h.y;
  let first = null;
  for (let i = 0; i < 60 && first === null; i++) {
    step(w);
    first = birds(w).find((a) => a.i === 0) ?? null;
  }
  assert.ok(first);
  assert.ok(Math.abs(first.y - gy) < 80, 'it starts at the heap, not above the screen');
  const t0 = first.t;
  const y0 = first.y;
  seconds(w, FALL_SECS / 2);
  assert.ok(first.y < y0 && first.t > t0, 'and goes up');
});

test('a heap that scrolls off the bottom never rises', () => {
  const { w } = folded(2, 10 * SPEED);
  const evs = drained(w, REBIRTH_SECS + 2);
  assert.equal(heaps(w).length, 0, 'gone with the land');
  assert.equal(ofType(evs, 'phoenixRise').length, 0);
  assert.equal(birds(w).length, 0);
});

test('a reborn bird scores and drops nothing, and its fold leaves ash again', () => {
  const { w } = folded();
  drained(w, REBIRTH_SECS + 0.1);
  seconds(w, 1);
  const body = birds(w).find((a) => a.i === 0);
  const score = w.score;
  const drops = w.pickups.length;
  const rng = w.rng.s;
  hurtAlien(w, body, body.hp);
  w.events.length = 0;
  step(w);
  assert.equal(w.score, score, 'no points');
  assert.equal(w.pickups.length, drops, 'no pickup');
  assert.equal(w.rng.s, rng, 'no draw');
  assert.equal(heaps(w).length, 1, 'ash again');
  assert.ok(PHOENIX_SCORE > 0);
});

test('shots and seeds put a heap out within BREAK_SECS.ash, without it rising', () => {
  const { w } = folded();
  const [g] = heaps(w);
  const score = w.score;
  w.events.length = 0;
  let ticks = 0;
  while (g.hp > 0) {
    hurtGround(w, g, 1);
    ticks++;
    assert.ok(ticks < 100);
  }
  assert.ok(ticks * SHOT_SECS <= BREAK_SECS.ash + SLACK);
  const [kill] = ofType(w.events, 'groundKill');
  assert.equal(kill.kind, 'ash');
  assert.ok(kill.score >= GROUND_SCORE.ash && w.score === score + kill.score, 'its points, at the combo');
  const evs = drained(w, REBIRTH_SECS + 1);
  assert.equal(ofType(evs, 'phoenixRise').length, 0);
  assert.equal(birds(w).length, 0);
});

test('a heap never rams the ship', () => {
  const { w } = folded();
  const [g] = heaps(w);
  Object.assign(w.ship, { x: g.x, y: g.y });
  const lives = w.ship.lives;
  w.ship.invuln = 0;
  step(w);
  assert.equal(w.ship.lives, lives);
});

test('the countdown runs while the scroll stands still', () => {
  const { w } = folded();
  const [g] = heaps(w);
  w.course.respawn = 100; // the scroll stands still through a respawn's beat
  const dist = w.course.dist;
  const rise = g.rise;
  seconds(w, 1);
  assert.equal(w.course.dist, dist);
  assert.ok(Math.abs(g.rise - (rise - 1)) < 2 * TICK);
});


test('at the leg\'s own speed a heap downed in the top third rises while it is in view', () => {
  const w = launched([], { starts: [], speed: SPEED });
  const y = HEIGHT / 3;
  dropAsh(w, X, y, X);
  const [rise, ...more] = ofType(drained(w, REBIRTH_SECS + 0.2), 'phoenixRise');
  assert.ok(rise && more.length === 0, 'it rose');
  assert.ok(rise.y <= HEIGHT, 'on the screen, at y ' + rise.y);
  assert.ok(Math.abs(rise.y - (y + SPEED * REBIRTH_SECS)) < 2 * SPEED * TICK);
});
