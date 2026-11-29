import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOLD_Y, HOLD_FLIGHTS_MAX, GATE_DY_MAX } from '../../src/core/course-hold.js';
import { BELFRY_STEP, BELFRY_DROP } from '../../src/core/levels-8-harbour.js';
import { hurtAlien } from '../../src/core/aliens.js';
import { RUN_DMG } from '../../src/core/course-run.js';
import { SEED_FALL } from '../../src/core/course-seed.js';
import { DRAGON_SCALE_HP, DRAGON_HEAD_HP, ELDER_N, ELDER_HP, ELDER_RX, ELDER_RY } from '../../src/core/course-dragon.js';
import { CALL_SECS } from '../../src/core/course-voice.js';
import { TICK, step, seconds, drain, ofType } from './world-kit.js';
import { hold, kite, gate, gates, standing, flight, until, put, HOLD_PERIOD } from './course-kit.js';
import { circle, CX, CY } from './course-lasso-kit.js';

// The Bell Mole's elder dragon (world 22, Leg 5): a hold with `elder: true` brings one dragon that circles its gates' centre (course-hold.js).
const XS = [600, 960, 1320];
const FLIGHTS = [kite(0, { role: 'd', x: 500 })];
const elderHold = (o = {}) => hold({ elder: true, targets: XS.map((x) => gate(x)), flights: FLIGHTS, ...o });
const elder = (w) => w.aliens.filter((a) => a.elder && a.hp > 0);
const head = (w) => elder(w).find((a) => a.i === 0);
const others = (w) => w.aliens.filter((a) => !a.elder && a.hp > 0);
const standingElder = (o = {}, opts = {}) => {
  const w = standing([elderHold(o)], opts);
  w.ship.invuln = Infinity;
  w.ship.cooldown = Infinity;
  return w;
};
const shot = (w, x, y) => w.shots.push({ pattern: 'shot', x, y, vx: 0, vy: -900, r: 5, life: 1, dmg: 1 });

test('the elder comes when the scroll stops, ELDER_N parts, and circles the gates on its ellipse', () => {
  const w = flight([elderHold()], { speed: 600 });
  assert.ok(until(w, () => w.course.held || elder(w).length));
  assert.ok(w.course.held, 'no elder before the scroll stops');
  step(w);
  assert.equal(elder(w).length, ELDER_N);
  assert.equal(w.aliens.filter((a) => a.path === 'dragon').length, ELDER_N);
  assert.equal(head(w).hp, ELDER_HP);
  assert.ok(ELDER_HP > DRAGON_HEAD_HP && ELDER_N > 0);
  w.ship.invuln = Infinity;
  const centre = { x: XS.reduce((s, x) => s + x, 0) / XS.length, y: HOLD_Y };
  seconds(w, 3);
  for (let i = 0; i < 6; i++) {
    seconds(w, 0.7);
    const h = head(w);
    assert.ok(Math.abs(Math.hypot((h.x - centre.x) / ELDER_RX, (h.y - centre.y) / ELDER_RY) - 1) < 0.01, 'the head is on the ellipse');
  }
  assert.equal(elder(w).length, ELDER_N, 'it circles while it lives');
});

test('while the elder lives no other flight comes; once it is gone they do', () => {
  const w = standingElder();
  for (let i = 0; i < 3 * HOLD_PERIOD * 60; i++) {
    step(w);
    assert.equal(others(w).length, 0);
  }
  hurtAlien(w, head(w), head(w).hp);
  seconds(w, 0.1);
  assert.equal(elder(w).length, 0);
  assert.ok(until(w, () => others(w).length > 0, 60 * HOLD_PERIOD * 2), 'the flights resume');
});

test('its body stops shots aimed through it while seeds still reach the gates', () => {
  const w = standingElder();
  const [g] = gates(w);
  const part = elder(w)[5];
  put(w, g, part.y - 40);
  g.x = part.x;
  g.hp = 9;
  drain(w);
  shot(w, part.x, part.y);
  step(w);
  assert.equal(part.hp, DRAGON_SCALE_HP - 1, 'the part took the shot');
  assert.equal(g.hp, 9, 'the gate behind it did not');
  const bare = standing([hold({ targets: [gate(960)] })]);
  const [b] = gates(bare);
  b.hp = 9;
  shot(bare, b.x, b.y + 10);
  step(bare);
  assert.equal(b.hp, 8, 'without the elder the same shot reaches the gate');
  const s = gates(w)[1];
  s.hp = 9;
  w.course.seeds.push({ x: s.x, at: s.at, t: SEED_FALL });
  seconds(w, SEED_FALL + 0.2);
  assert.ok(s.hp < 9, 'a seed falls through the body');
});

test('the gun kills it by the head: every part folds with it, once', () => {
  const w = standingElder();
  const h = head(w);
  drain(w);
  for (let i = 0; i < ELDER_HP && h.hp > 0; i++) {
    shot(w, h.x, h.y);
    step(w);
  }
  step(w);
  assert.ok(h.hp <= 0, 'the head fell to the gun');
  assert.equal(elder(w).length, 0);
  assert.equal(ofType(drain(w), 'dragonFold').length, 1);
});

test('called, it is an ally and its wash takes a share of a gate', () => {
  const GATE_HP = 3 * RUN_DMG;
  const w = standingElder({ targets: XS.map((x) => ({ x, dy: 0, hp: GATE_HP })) }, { starts: ['line', 'lasso', 'brush', 'voice'] });
  elder(w).forEach((a, i) => Object.assign(a, { x: CX + 30 * i, y: CY }));
  drain(w);
  circle(w);
  assert.equal(ofType(drain(w), 'dragonCall').length, 1);
  assert.equal(elder(w).length, 0);
  assert.equal(w.course.ally.parts.length, ELDER_N);
  assert.equal(w.course.called, 1);
  const [g] = gates(w);
  w.ship.x = g.x;
  w.ship.y = g.y;
  Object.assign(w.course.ally, { path: [{ x: g.x, y: g.y }], wake: w.course.ally.wake.map(() => ({ x: g.x, y: g.y })) });
  step(w);
  assert.equal(g.hp, GATE_HP - RUN_DMG, 'the wash took its share');
  for (let i = 0; i < CALL_SECS * 60 - 60; i++) {
    step(w);
    assert.equal(others(w).length, 0, 'no flight while it flies with you');
  }
  assert.ok(until(w, () => others(w).length > 0, 60 * (CALL_SECS + 2 * HOLD_PERIOD)), 'the flights resume after it');
});

test('a dragon counts as one flight in a hold, its head', () => {
  const flights = [kite(0, { x: 500 })];
  const w = standing([hold({ flights, period: 0.5 })]);
  w.ship.invuln = Infinity;
  for (let i = 0; i < ELDER_N; i++) {
    w.aliens.push({ id: w.nextId++, role: 'grunt', x: 0, y: -1e5, hp: 3, maxHp: 3, mode: 'path', path: 'dragon', t: -1e6, x0: 0, aim: null, group: 1e6, i, pattern: 'heavy' });
  }
  let most = 0;
  for (let i = 0; i < 60 * 8; i++) {
    step(w);
    most = Math.max(most, others(w).filter((a) => a.path !== 'dragon').length);
  }
  assert.equal(most, HOLD_FLIGHTS_MAX - 1);
});

test('a hold without an elder brings no dragon', () => {
  const w = standing([hold({ flights: FLIGHTS })]);
  seconds(w, 6);
  assert.equal(w.aliens.filter((a) => a.path === 'dragon').length, 0);
  assert.ok(TICK > 0);
});

test('the elder passes under every belfry and keeps its top on the screen', () => {
  const lowest = HOLD_Y - (2 * (GATE_DY_MAX - BELFRY_DROP) + GATE_DY_MAX) / 3; // the orbit's centre row
  assert.ok(ELDER_RX > BELFRY_STEP, 'it reaches past the outer belfries');
  assert.ok(lowest - ELDER_RY >= 0, 'its top is on the screen');
  const outer = HOLD_Y - (GATE_DY_MAX - BELFRY_DROP); // the outer belfries' row
  assert.ok(lowest + ELDER_RY * Math.sqrt(1 - (BELFRY_STEP / ELDER_RX) ** 2) > outer, 'its lower arc is under them');
});
