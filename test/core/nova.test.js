import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POWERS_22, NOVA, MID_X, WIDTH, HEIGHT, powersFor } from '../../src/core/kinds.js';
import { NOVA_N, novaRing } from '../../src/core/nova.js';
import { TAU } from '../../src/core/math.js';
import { COOLDOWN, SHOT_SPEED } from '../../src/core/ship.js';
import { POWER_TIME } from '../../src/core/powerups.js';
import { LEVELS, levelById } from '../../src/core/levels.js';
import { GROUND_HP } from '../../src/core/course-ground.js';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { shard } from '../../src/core/levels-8-kit.js';
import { level, wave, playing, step, gunTicks, FIRE, shotAt, bulletAt, drain, ofType } from './world-kit.js';
import { flight, air } from './course-kit.js';

const BIG = 99; // a ground object's hp that no test wears down
const ring = () => novaRing({ x: 500, y: 500 }, SHOT_SPEED);

test('a level lists its own drops: a course power list wins, w22-1 to w22-6 and every earlier world are unchanged', () => {
  assert.ok(powersFor({ world: 22, course: { powers: [...POWERS_22, NOVA] } }).includes(NOVA));
  assert.ok(!POWERS_22.includes(NOVA));
  for (const l of LEVELS) {
    if (l.course?.powers) continue; // a course that lists its own drops (Leg 7) may list the nova
    assert.ok(!powersFor(l).includes(NOVA), l.id);
  }
  for (let i = 1; i <= 6; i++) assert.deepEqual(powersFor(levelById('w22-' + i)), POWERS_22);
});

const ang = (s) => Math.atan2(s.vx, -s.vy);

test('novaRing gives NOVA_N bolts from the point, the first straight up, all at the speed, evenly spread', () => {
  const r = ring();
  assert.equal(r.length, NOVA_N);
  assert.ok(Math.abs(r[0].vx) < 1e-9 && r[0].vy === -SHOT_SPEED);
  for (const s of r) {
    assert.ok(s.nova && s.x === 500 && s.y === 500);
    assert.ok(Math.abs(Math.hypot(s.vx, s.vy) - SHOT_SPEED) < 1e-6);
  }
  for (let k = 1; k < NOVA_N; k++) assert.ok(Math.abs((ang(r[k]) - ang(r[k - 1]) + TAU) % TAU - TAU / NOVA_N) < 1e-9);
});

test('under the nova each volley is a ring, at the plain gun cadence (fire held, as auto-fire holds it)', () => {
  const w = playing(level([wave({ rows: 1, cols: 3, roles: ['grunt'] })]));
  w.ship.power = { kind: NOVA, left: POWER_TIME };
  w.shots.length = 0;
  const volleys = [];
  for (let t = 0; t < 3 * gunTicks(COOLDOWN) + 1; t++) {
    const before = w.shots.length;
    step(w, 1, FIRE);
    const fired = ofType(drain(w), 'fire');
    if (fired.length) volleys.push({ t, power: fired[0].power, added: w.shots.filter((x) => x.nova).length - before });
  }
  assert.equal(volleys.length, 4);
  assert.ok(volleys.every((v) => v.power === NOVA));
  assert.equal(volleys[0].added, NOVA_N);
  for (let i = 1; i < volleys.length; i++) assert.equal(volleys[i].t - volleys[i - 1].t, gunTicks(COOLDOWN));
});

test('a nova shot on a standing shard returns no bullet, a plain bolt still does', () => {
  const world = flight([{ ...shard(SPAWN_Y - 400, MID_X - 400) }], { speed: 0 });
  Object.assign(world.ship, { x: MID_X, y: 900, fromX: MID_X, fromY: 900, invuln: Infinity });
  step(world);
  const g = world.course.ground[0];
  world.shots.push({ ...ring()[0], x: g.x, y: g.y + 8 });
  step(world);
  assert.ok(g.hp < GROUND_HP.shard, 'it hurt');
  assert.equal(world.bullets.length, 0);
  shotAt(world, g);
  step(world);
  assert.equal(world.bullets.length, 1);
});

test('a ring shot outside the screen on any side is culled after one step', () => {
  const world = flight([], { speed: 0 });
  step(world);
  const out = [[-100, 500], [WIDTH + 100, 500], [500, -100], [500, HEIGHT + 100]];
  for (const [x, y] of out) world.shots.push({ ...ring()[0], x, y, vx: 0, vy: 0 });
  step(world);
  assert.equal(world.shots.length, 0);
});

test('a ring shot breaks an incoming bullet', () => {
  const world = flight([]);
  world.ship.invuln = Infinity;
  step(world);
  bulletAt(world, 600, 400);
  const b = world.bullets[0];
  b.pattern = 'aimed';
  world.shots.push({ ...ring()[0], x: 600, y: 408 });
  step(world);
  assert.equal(b.life, 0);
  assert.equal(ofType(drain(world), 'cut').length, 1);
});

test('a sideways and a downward ring shot each hurt an air craft and a ground object', () => {
  const r = ring();
  for (const k of [NOVA_N / 4, NOVA_N / 2]) {
    const sh = r[k];
    assert.ok(sh.vx > 0 || sh.vy > 0);
    const w = flight([air({ role: 'g' })]);
    step(w);
    const a = w.aliens[0];
    const hp = a.hp;
    w.shots.push({ ...sh, x: a.x, y: a.y });
    step(w);
    assert.ok(a.hp < hp, 'air craft, ring shot ' + k);
    const g = flight([{ kind: 'turret', at: SPAWN_Y - 400, x: MID_X, hp: BIG }], { speed: 0 });
    step(g);
    const o = g.course.ground[0];
    g.shots.push({ ...sh, x: o.x, y: o.y });
    step(g);
    assert.ok(o.hp < BIG, 'ground object, ring shot ' + k);
  }
});
