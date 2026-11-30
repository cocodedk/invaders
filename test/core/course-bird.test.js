import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WIDTH, ALIEN_R, HUD_BOTTOM, TICK } from '../../src/core/kinds.js';
import { MAX_BULLETS, hurtAlien } from '../../src/core/aliens.js';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { closeLoop } from '../../src/core/course-lasso.js';
import { stepRun } from '../../src/core/course-run.js';
import { stepAlly } from '../../src/core/course-voice.js';
import { stepFire } from '../../src/core/course-firebird.js';
import { DRAGON_GAP } from '../../src/core/course-dragon.js';
import {
  BIRD_N, BIRD_WINGS, BIRD_WING_DX, BIRD_ORBIT, BIRD_ORBIT_Y, BIRD_RX, BIRD_RY, BIRD_VY, BIRD_W, BIRD_RAGE, FEATHERS, BIRD_HP, BIRD_PART_HP,
  BIRD_FAN_N, BIRD_FAN_N_RAGE, BIRD_FAN_WIND, birdPos, birdParts, feathersLeft, raging,
} from '../../src/core/course-bird.js';
import { step, seconds, drain, ofType, at } from './world-kit.js';
import { hold, legStanding } from './course-kit.js';

// The Thirty-Feather Bird (world 22, Leg 7): it circles, fans and falls (course-bird.js), and nothing but damage fells it.
const STARTS = ['seed', 'line', 'lasso', 'brush', 'voice', 'light'];
const FALL = (BIRD_ORBIT_Y - SPAWN_Y) / BIRD_VY; // s the bird takes to come down to its orbit
const LAP = (2 * Math.PI) / BIRD_W; // s a lap takes at the slow rate
const parts = (w) => w.aliens.filter((a) => a.path === 'bird' && a.hp > 0);
const body = (w) => parts(w).find((a) => a.i === 0);
const half = (w) => { body(w).hp = BIRD_HP / 2; };
const fight = (seed) => {
  const w = legStanding([hold({ elder: 'bird', targets: [], flights: [] })], { starts: STARTS });
  if (seed !== undefined) w.rng.s = seed;
  Object.assign(w.ship, { invuln: Infinity, cooldown: Infinity });
  return w;
};
const circling = (o) => {
  const w = fight(o);
  seconds(w, FALL + 0.1);
  return w;
};
const angle = (p) => Math.atan2((p.y - BIRD_ORBIT.y) / BIRD_RY, (p.x - BIRD_ORBIT.x) / BIRD_RX);
const turn = (a, b) => ((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
const fanned = (w) => { // steps to the body's next fan, and answers how many shots it fired (they stand where they were fired until the next tick)
  drain(w);
  for (let i = 0; i < 600; i++) {
    step(w);
    const [e] = ofType(drain(w), 'fire');
    if (e) return w.bullets.filter((b) => b.x === e.x && b.y === e.y).length;
  }
  throw new Error('no fan');
};

test('the hp is a whole number of feathers, and the feathers are read off it', () => {
  assert.equal(BIRD_HP % FEATHERS, 0);
  assert.equal(feathersLeft(BIRD_HP), FEATHERS);
  assert.equal(feathersLeft(BIRD_HP - BIRD_HP / FEATHERS), FEATHERS - 1);
  assert.equal(feathersLeft(0), 0);
  assert.deepEqual([feathersLeft(-5), feathersLeft(BIRD_HP + 5)], [0, FEATHERS]);
  assert.deepEqual([raging({ hp: BIRD_HP / 2 }), raging({ hp: BIRD_HP / 2 + 1 })], [true, false]);
});

test('BIRD_N parts come together in one group, elder, from the body\'s fall down the right edge', () => {
  const w = fight();
  assert.equal(parts(w).length, BIRD_N);
  assert.deepEqual(parts(w).map((a) => a.i), [...Array(BIRD_N).keys()]);
  assert.ok(parts(w).every((a) => a.elder === true && a.group === body(w).group));
  assert.deepEqual([body(w).hp, parts(w).filter((a) => a.i > 0).every((a) => a.hp === BIRD_PART_HP)], [BIRD_HP, true]);
  assert.deepEqual(birdPos(0), { x: BIRD_ORBIT.x + BIRD_RX, y: SPAWN_Y });
  assert.deepEqual(birdParts(0)[0], birdPos(0));
  const [b] = birdParts(0);
  assert.deepEqual(birdParts(0).slice(2, 2 + BIRD_WINGS).map((p) => [p.x - b.x, p.y - b.y]), Array.from({ length: BIRD_WINGS }, (_, n) => (Math.floor(n / 2) + 1) * (n % 2 ? -1 : 1)).map((k) => [k * BIRD_WING_DX, 0]),
    'three wing parts a side, BIRD_WING_DX apart, so the discs reach the drawn wingtips');
  assert.equal(BIRD_N, 2 + BIRD_WINGS + 1, 'the body, the head, the wings and the tail');
});

test('every part stays below the HUD and on the screen through a full orbit, at both rates', () => {
  for (const rage of [false, true]) {
    const w = circling();
    if (rage) half(w);
    for (let i = 0; i < Math.ceil(LAP / (rage ? BIRD_RAGE : 1) / TICK); i++) {
      step(w);
      for (const a of parts(w)) assert.ok(a.y - ALIEN_R >= HUD_BOTTOM && a.x >= 0 && a.x <= WIDTH, `part ${a.i} at ${a.x}, ${a.y}`);
      parts(w).forEach((a) => assert.deepEqual({ x: a.x, y: a.y }, birdParts(body(w).t)[a.i]));
    }
  }
});

test('no rng is drawn: two runs from different rng states give equal parts and bullets', () => {
  const [a, b] = [circling(1), circling(987654)];
  seconds(a, 2 * BIRD_FAN_WIND + LAP / 2);
  seconds(b, 2 * BIRD_FAN_WIND + LAP / 2);
  assert.ok(a.bullets.length > 0);
  assert.deepEqual(parts(a).map(({ x, y }) => [x, y]), parts(b).map(({ x, y }) => [x, y]));
  assert.deepEqual(a.bullets, b.bullets);
});

test('a fan has BIRD_FAN_N rain shots, straight down about the middle, and BIRD_FAN_N_RAGE below half hp', () => {
  const w = circling();
  assert.equal(fanned(w), BIRD_FAN_N);
  const fan = w.bullets.slice(-BIRD_FAN_N);
  assert.ok(fan.every((s) => s.pattern === 'rain' && s.vy > 0));
  assert.ok(Math.abs(fan.reduce((t, s) => t + s.vx, 0)) < 1e-6, 'the fan is even about straight down');
  half(w);
  assert.equal(fanned(w), BIRD_FAN_N_RAGE);
});

test('below half hp the body covers BIRD_RAGE times the arc in the same time', () => {
  const [slow, fast] = [circling(), circling()];
  half(fast);
  const [a0, b0] = [angle(body(slow)), angle(body(fast))];
  seconds(slow, 0.5);
  seconds(fast, 0.5);
  assert.ok(Math.abs(turn(b0, angle(body(fast))) / turn(a0, angle(body(slow))) - BIRD_RAGE) < 1e-6);
});

test('the bullet cap holds through a fan', () => {
  const w = circling();
  w.bullets.length = 0;
  for (let i = 0; i < MAX_BULLETS - 2; i++) w.bullets.push({ pattern: 'aimed', x: 10, y: 1000, vx: 0, vy: 0, r: 4, life: 99 });
  fanned(w);
  assert.equal(w.bullets.length, MAX_BULLETS);
});

test('the body downed: one birdFall, every part at hp 0, no pickup', () => {
  const w = circling();
  const all = parts(w);
  const { x, y } = body(w);
  drain(w);
  hurtAlien(w, body(w), body(w).hp);
  step(w);
  const falls = ofType(drain(w), 'birdFall');
  assert.equal(falls.length, 1);
  assert.deepEqual([falls[0].x, falls[0].y], [x, y]);
  assert.ok(all.every((a) => a.hp <= 0));
  assert.equal(w.pickups.length, 0);
});

test('a ram costs the ship a hit and leaves the part whole (pre-flight ruling F2)', () => {
  const w = circling();
  w.ship.invuln = 0;
  const lives = w.ship.lives;
  const wing = parts(w).find((a) => a.i === 2);
  drain(w);
  step(w, 1, at(wing.x, wing.y));
  const events = drain(w);
  assert.deepEqual([w.ship.lives, ofType(events, 'shipHit').map((e) => e.source)], [lives - 1, ['ram']], 'the ship took the ram');
  assert.equal(ofType(events, 'kill').length, 0);
  assert.ok(parts(w).length === BIRD_N && parts(w).every((a) => a.hp === a.maxHp && a.rammed === undefined), 'every part is whole');
});

// Review Focus 2: every site that kills an air craft outright (rg "cutAlien\(|hurtAlien\(world, \w+, \w+\.hp\)" src/core) spares the bird.
test('a closed loop round the body leaves it whole', () => {
  const w = circling();
  const b = body(w);
  const r = 2 * ALIEN_R;
  const ring = Array.from({ length: 20 }, (_, k) => [b.x + r * Math.cos((k * Math.PI) / 9), b.y + r * Math.sin((k * Math.PI) / 9)]);
  w.course.line = ring.slice(1).map(([x2, y2], k) => ({ x1: ring[k][0], y1: ring[k][1], x2, y2, t: 0 }));
  assert.equal(closeLoop(w), true, 'the loop closed');
  assert.equal(b.hp, BIRD_HP);
});

test('a wet stroke across the body leaves it whole', () => {
  const w = circling();
  const b = body(w);
  w.course.line = [{ x1: b.x - 50, y1: b.y, x2: b.x + 50, y2: b.y, t: 0, w: 0.1, n: 1 }];
  stepRun(w, TICK);
  assert.equal(b.hp, BIRD_HP);
});

test('a called dragon\'s head and its body on the bird leave it whole', () => {
  const w = circling();
  const b = body(w);
  const p = { x: b.x, y: b.y };
  const wake = Array.from({ length: Math.round(DRAGON_GAP / TICK) + 1 }, () => ({ ...p })); // the head and one body part, both on the bird's body
  w.course.ally = { t: 0, parts: [{ ...p }, { ...p }], path: [{ ...p }], wake };
  stepAlly(w, TICK);
  assert.equal(w.course.ally.parts.length, 2);
  assert.equal(b.hp, BIRD_HP);
});

test('the firebird\'s ring spares it: it is elder', () => {
  const w = circling();
  const b = body(w);
  Object.assign(w.ship, { x: b.x, y: b.y });
  const plain = { id: w.nextId++, role: 'grunt', hp: 3, maxHp: 3, x: b.x, y: b.y, mode: 'path', path: 'swoop' }; // the control: the ring reaches the spot
  w.aliens.push(plain);
  w.course.fire = { t: 0, x: b.x, y: b.y, a: 0, trail: [{ x: b.x, y: b.y }] };
  stepFire(w, TICK);
  assert.deepEqual([b.hp, plain.hp], [BIRD_HP, 0]);
});
