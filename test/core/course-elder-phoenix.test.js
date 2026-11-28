import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOLD_Y, HOLD_FLIGHTS_MAX, ELDER_PHOENIX_DY_MAX } from '../../src/core/course-hold.js';
import { WIDTH, HEIGHT } from '../../src/core/kinds.js';
import { hurtAlien } from '../../src/core/aliens.js';
import { PHOENIX_HP, PHOENIX_PLUME_HP, ASH_COOL, ASH_WIND } from '../../src/core/course-phoenix.js';
import { REBIRTH_SECS } from '../../src/core/course-ash.js';
import {
  ELDER_PHOENIX_N, ELDER_PHOENIX_HP, ELDER_PHOENIX_RX, ELDER_PHOENIX_RY, ELDER_PHOENIX_TOP,
} from '../../src/core/course-elder-phoenix.js';
import { SEED_FALL } from '../../src/core/course-seed.js';
import { TICK, step, seconds, drain, ofType } from './world-kit.js';
import { hold, kite, gate, gates, standing, until, put, breakAll, HOLD_PERIOD } from './course-kit.js';

// The Great Kiln's elder phoenix (world 22, Leg 6): a hold with `elder: 'phoenix'` brings one elder that circles its gates' centre (course-hold.js).
const XS = [600, 960, 1320];
const CENTRE = { x: 960, y: HOLD_Y }; // the gates' centre when their dy is 0
const FLIGHTS = [kite(0, { role: 'd', x: 500 })];
const elderHold = (o = {}) => hold({ elder: 'phoenix', targets: XS.map((x) => gate(x)), flights: FLIGHTS, ...o });
const elder = (w) => w.aliens.filter((a) => a.elder && a.hp > 0);
const body = (w) => elder(w).find((a) => a.i === 0);
const others = (w) => w.aliens.filter((a) => !a.elder && a.hp > 0);
const standingElder = (o = {}, opts = {}) => {
  const w = standing([elderHold(o)], opts);
  w.ship.invuln = Infinity;
  w.ship.cooldown = Infinity;
  return w;
};
const heaps = (w) => w.course.ground.filter((g) => g.kind === 'ash' && g.hp > 0);

test('the constants: more parts and hp than a young phoenix, an ellipse that reaches past the outer gates and stays on the screen', () => {
  assert.ok(ELDER_PHOENIX_N > 5);
  assert.ok(ELDER_PHOENIX_HP > PHOENIX_HP);
  const outer = Math.max(...XS.map((x) => Math.abs(x - CENTRE.x)));
  assert.ok(ELDER_PHOENIX_RX > outer, 'it reaches past the outer gates');
  for (const x of XS) {
    const low = CENTRE.y + ELDER_PHOENIX_RY * Math.sqrt(1 - ((x - CENTRE.x) / ELDER_PHOENIX_RX) ** 2);
    assert.ok(low > HOLD_Y, 'its lower arc is under the gate at ' + x);
  }
  assert.ok(ELDER_PHOENIX_DY_MAX >= 0 && HOLD_Y - ELDER_PHOENIX_DY_MAX - ELDER_PHOENIX_TOP >= 0, 'the mean dy that keeps it on the screen');
});

test('it comes when the scroll stops, ELDER_PHOENIX_N parts that carry elder, and circles the gates on its ellipse', () => {
  const w = standing([elderHold()], { speed: 600 });
  assert.ok(w.course.held);
  step(w);
  assert.equal(elder(w).length, ELDER_PHOENIX_N);
  assert.equal(w.aliens.filter((a) => a.path === 'phoenix').length, ELDER_PHOENIX_N);
  assert.equal(body(w).hp, ELDER_PHOENIX_HP);
  assert.ok(elder(w).filter((a) => a.i > 0).every((a) => a.hp > PHOENIX_PLUME_HP - 1));
  w.ship.invuln = Infinity;
  seconds(w, 3);
  for (let i = 0; i < 6; i++) {
    seconds(w, 0.7);
    const h = body(w);
    assert.ok(Math.abs(Math.hypot((h.x - CENTRE.x) / ELDER_PHOENIX_RX, (h.y - CENTRE.y) / ELDER_PHOENIX_RY) - 1) < 0.01, 'the body is on the ellipse');
  }
});

test('it passes under every gate and every part stays on the screen all the way round', () => {
  const w = standingElder();
  seconds(w, 3);
  const low = XS.map(() => false);
  for (let i = 0; i < 60 * 12; i++) {
    step(w);
    for (const a of elder(w)) assert.ok(a.x >= 0 && a.x <= WIDTH && a.y >= 0 && a.y <= HEIGHT, 'part ' + a.i + ' on the screen');
    const h = body(w);
    XS.forEach((x, k) => { if (Math.abs(h.x - x) < 25 && h.y > HOLD_Y + 40) low[k] = true; });
  }
  assert.deepEqual(low, [true, true, true]);
});

test('while it lives no other flight comes; once it is gone they do', () => {
  const w = standingElder();
  for (let i = 0; i < 3 * HOLD_PERIOD * 60; i++) {
    step(w);
    assert.equal(others(w).length, 0);
  }
  hurtAlien(w, body(w), body(w).hp);
  seconds(w, 0.1);
  assert.equal(elder(w).length, 0);
  assert.ok(until(w, () => others(w).length > 0, 60 * HOLD_PERIOD * 2), 'the flights resume');
});

test('it sheds ash fans from its body every ASH_COOL and never stoops', () => {
  const w = standingElder();
  seconds(w, ASH_WIND + 0.2);
  const events = [];
  for (let i = 0; i < Math.round(3 * ASH_COOL / TICK); i++) {
    step(w);
    events.push(...drain(w));
  }
  const fires = ofType(events, 'fire').filter((e) => e.pattern === 'rain');
  assert.ok(fires.length >= 2 && fires.every((e) => e.id === body(w).id));
  assert.equal(ofType(events, 'phoenixLock').length, 0);
  assert.ok(elder(w).every((a) => a.aim === null));
  assert.ok(w.bullets.some((b) => b.pattern === 'rain'));
});

test('its parts soak a shot aimed through them while seeds still fall through to the gates', () => {
  const w = standingElder();
  const [g] = gates(w);
  const part = elder(w).find((a) => a.i === 3);
  put(w, g, part.y - 40);
  g.x = part.x;
  g.hp = 9;
  drain(w);
  w.shots.push({ pattern: 'shot', x: part.x, y: part.y, vx: 0, vy: -900, r: 5, life: 1, dmg: 1 });
  step(w);
  assert.equal(part.hp, part.maxHp - 1, 'the part took the shot');
  assert.equal(g.hp, 9, 'the gate behind it did not take the shot');
  const s = gates(w)[1];
  s.hp = 9;
  w.course.seeds.push({ x: s.x, at: s.at, t: SEED_FALL });
  seconds(w, SEED_FALL + 0.2);
  assert.ok(s.hp < 9, 'a seed falls through the body');
});

test('downed, one fold, its heap falls on the gates centre and rises again while the scroll stands still', () => {
  const w = standingElder({ targets: XS.map((x, i) => ({ ...gate(x, i === 1 ? 60 : 0), hp: 99 })) });
  const mean = 20;
  const h = body(w);
  drain(w);
  hurtAlien(w, h, h.hp);
  step(w);
  assert.equal(elder(w).length, 0);
  assert.equal(ofType(drain(w), 'phoenixFold').length, 1);
  const [heap, ...more] = heaps(w);
  assert.equal(more.length, 0);
  assert.ok(Math.abs(heap.x - CENTRE.x) < 1e-6 && Math.abs(heap.y - (HOLD_Y - mean)) < 1e-6, 'on the gates centre');
  assert.ok(until(w, () => w.aliens.some((a) => a.reborn && a.hp > 0), 60 * (REBIRTH_SECS + 1)), 'it rises while the scroll stands still');
  assert.ok(w.course.held);
});

test('inside a firebird ring it is never cut; the break takes the elder and its heap with it', () => {
  const w = standingElder();
  const h = body(w);
  w.course.fire = { t: 0, x: h.x, y: h.y, a: 0, trail: [{ x: h.x, y: h.y }] };
  step(w);
  assert.equal(elder(w).length, ELDER_PHOENIX_N, 'the ring did not cut it');
  assert.equal(body(w).hp, ELDER_PHOENIX_HP);
  w.course.fire = null;
  const g = body(w);
  hurtAlien(w, g, g.hp);
  step(w);
  assert.equal(heaps(w).length, 1);
  breakAll(w);
  step(w);
  step(w);
  assert.equal(w.course.held, null);
  assert.equal(heaps(w).length, 0, 'the heap went with the break');
  assert.equal(w.aliens.filter((a) => a.hp > 0).length, 0);
});

test('the elder alive at the break goes with it', () => {
  const w = standingElder();
  breakAll(w);
  step(w);
  step(w);
  assert.equal(w.aliens.filter((a) => a.hp > 0).length, 0);
});

test('a phoenix counts as one flight in a hold, its body', () => {
  const w = standing([hold({ flights: [kite(0, { x: 500 })], period: 0.5 })]);
  w.ship.invuln = Infinity;
  for (let i = 0; i < 5; i++) {
    w.aliens.push({ id: w.nextId++, role: 'grunt', x: 0, y: -1e5, hp: 3, maxHp: 3, mode: 'path', path: 'phoenix', t: -1e6, x0: 0, aim: null, group: 1e6, i, pattern: 'rain' });
  }
  let most = 0;
  for (let i = 0; i < 60 * 8; i++) {
    step(w);
    most = Math.max(most, others(w).filter((a) => a.path !== 'phoenix').length);
  }
  assert.equal(most, HOLD_FLIGHTS_MAX - 1);
});

test('Leg 5 holds are as before: elder true brings a dragon and no phoenix, no elder brings neither', () => {
  const dragon = standing([hold({ elder: true, flights: FLIGHTS })]);
  assert.ok(dragon.aliens.some((a) => a.path === 'dragon') && !dragon.aliens.some((a) => a.path === 'phoenix'));
  const none = standing([hold({ flights: FLIGHTS })]);
  seconds(none, 6);
  assert.equal(none.aliens.filter((a) => a.path === 'phoenix' || a.path === 'dragon').length, 0);
});
