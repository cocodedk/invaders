import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TICK } from '../../src/core/kinds.js';
import { LINE_STEP } from '../../src/core/course-line.js';
import { closeLoop } from '../../src/core/course-lasso.js';
import { GROUND_HP, GROUND_R } from '../../src/core/course-ground.js';
import { RUN_HOPS, RUN_R, RUN_DMG, RUN_MARK_EVERY, WET_SECS, stepRun } from '../../src/core/course-run.js';
import { stateHash } from '../../src/core/state-hash.js';
import { hitShip } from '../../src/core/ship.js';
import { RESPAWN_DELAY } from '../../src/core/course-check.js';
import { step, drain, ofType } from './world-kit.js';
import { lassoWorld, bullet, gnd } from './course-lasso-kit.js';
import { lineStops } from '../../src/core/course-line.js';

// Your brush (world 22, Leg 4): a closed loop's colour runs back down the tail of the line (course-run.js).
// The ink is laid by hand: a tail of TAIL segments along a row from the right to the loop's corner, then a square loop that ends on the corner,
// so closeLoop finds the tail's last segment crossed and keeps the older TAIL - 1.
const [TAIL, SIDE, ROW, FROM] = [40, 10, 700, 1100]; // segments in the tail, in a side of the loop; the row's y; the corner's x
const seg = (x1, y1, x2, y2) => ({ x1, y1, x2, y2, t: 0 });
const kept = TAIL - 1;
function lay(world, { tail = TAIL } = {}) {
  const { line } = world.course;
  const pts = [];
  for (let i = tail; i >= 0; i--) pts.push([FROM + i * LINE_STEP, ROW]);
  const d = SIDE * LINE_STEP;
  pts.push([FROM, ROW - d], [FROM - d, ROW - d], [FROM - d, ROW], [FROM, ROW]);
  const walk = [pts[0]];
  for (const [x, y] of pts.slice(1)) {
    const [px, py] = walk.at(-1);
    const n = Math.round(Math.hypot(x - px, y - py) / LINE_STEP);
    for (let i = 1; i <= n; i++) walk.push([px + ((x - px) * i) / n, py + ((y - py) * i) / n]);
  }
  for (let i = 1; i < walk.length; i++) line.push(seg(...walk[i - 1], ...walk[i]));
}
const brushWorld = (starts = ['line', 'lasso', 'brush']) => lassoWorld(starts);
const wet = (world) => world.course.line.flatMap((s, i) => (s.w === undefined ? [] : [i]));
const closed = (world, opts) => {
  lay(world, opts);
  world.course.lassoCool = 0;
  assert.ok(closeLoop(world));
  return world;
};
const settle = (world) => { for (let i = 0; i < TAIL; i++) stepRun(world, TICK); };

test('without the ability a loop with a long tail wets nothing and the hash is the old one', () => {
  const world = closed(brushWorld(['line', 'lasso']));
  assert.equal(world.course.line.length, kept);
  const h = stateHash(world);
  settle(world);
  assert.deepEqual(wet(world), []);
  assert.equal(stateHash(world), h);
});

test('with it the segment before the loop is wet at once, and the colour runs RUN_HOPS segments a tick to the oldest end', () => {
  const world = closed(brushWorld());
  assert.deepEqual(wet(world), [kept - 1]);
  const seen = [];
  for (let i = 0; i < TAIL; i++) {
    stepRun(world, TICK);
    seen.push(wet(world).length);
  }
  assert.deepEqual(seen.slice(0, 3), [1 + RUN_HOPS, 1 + 2 * RUN_HOPS, 1 + 3 * RUN_HOPS]);
  assert.deepEqual(wet(world), Array.from({ length: kept }, (_, i) => i), 'it ends at the oldest segment, every one wet');
  assert.equal(seen.at(-1), kept);
});

test('a segment turns wet once: a stone beside the tail is hit once by each segment in reach, never twice', () => {
  const world = closed(brushWorld());
  const x = FROM + 20 * LINE_STEP;
  const stone = gnd(world, 'stone', x, ROW - RUN_R - GROUND_R + 2, 1e6);
  settle(world);
  const reach = world.course.line.filter((s) => Math.hypot((s.x1 + s.x2) / 2 - x, ROW - stone.y) <= RUN_R + GROUND_R).length;
  const hits = (1e6 - stone.hp) / RUN_DMG;
  assert.ok(reach > 1 && hits === reach, `${hits} hits, ${reach} segments in reach`);
  settle(world);
  assert.equal(1e6 - stone.hp, hits * RUN_DMG);
});

test('a stone under the tail breaks, a lantern does not, a shard breaks with no returned shot', () => {
  const world = closed(brushWorld());
  const stone = gnd(world, 'stone', FROM + 10 * LINE_STEP, ROW, GROUND_HP.stone);
  const lantern = gnd(world, 'checkpoint', FROM + 14 * LINE_STEP, ROW, null);
  const shard = gnd(world, 'shard', FROM + 20 * LINE_STEP, ROW, GROUND_HP.shard);
  settle(world);
  const events = drain(world);
  assert.deepEqual(ofType(events, 'groundKill').map((e) => e.kind).sort(), ['shard', 'stone']);
  assert.deepEqual([stone.hp, lantern.hp, shard.hp], [0, null, 0]);
  assert.equal(world.bullets.length, 0);
  assert.equal(ofType(events, 'shardBounce').length, 0);
});

test('every RUN_MARK_EVERY-th wet segment leaves a mark on the land under it and says runBurst', () => {
  const world = closed(brushWorld());
  const before = world.course.marks.length;
  settle(world);
  const want = Math.floor(kept / RUN_MARK_EVERY);
  assert.equal(world.course.marks.length - before, want);
  const bursts = ofType(drain(world), 'runBurst');
  assert.equal(bursts.length, want);
  assert.ok(bursts.every((e) => e.y === ROW));
  assert.ok(want > 3);
});

test('a craft that flies into wet ink is cut (a kill and a brushCut); one that touches it after WET_SECS is not', () => {
  const world = closed(brushWorld());
  const craft = world.aliens[0];
  const s = world.course.line[kept - 1];
  Object.assign(craft, { x: (s.x1 + s.x2) / 2, y: ROW });
  drain(world);
  stepRun(world, TICK);
  const events = drain(world);
  assert.deepEqual([craft.hp <= 0, ofType(events, 'kill').length, ofType(events, 'brushCut').length], [true, 1, 1]);
  const late = closed(brushWorld());
  for (let t = 0; t < Math.ceil(WET_SECS / TICK) + 2; t++) stepRun(late, TICK);
  const c2 = late.aliens[0];
  Object.assign(c2, { x: (s.x1 + s.x2) / 2, y: ROW });
  const hp = c2.hp;
  drain(late);
  stepRun(late, TICK);
  assert.deepEqual([c2.hp, ofType(drain(late), 'brushCut').length], [hp, 0]);
});

test('wet ink and dry ink alike stop an enemy bullet', () => {
  const world = closed(brushWorld());
  const s = world.course.line[kept - 1];
  const b = bullet(world, (s.x1 + s.x2) / 2, ROW);
  lineStops(world, TICK);
  assert.equal(b.life, 0);
  const dry = closed(brushWorld(['line', 'lasso']));
  const t = dry.course.line[kept - 1];
  const b2 = bullet(dry, (t.x1 + t.x2) / 2, ROW);
  lineStops(dry, TICK);
  assert.equal(b2.life, 0);
});

test('a loop that is the whole line starts no run and wets nothing', () => {
  const world = closed(brushWorld(), { tail: 0 });
  assert.equal(world.course.line.length, 0);
  stepRun(world, TICK);
  assert.deepEqual(drain(world).filter((e) => e.type === 'runBurst' || e.type === 'brushCut'), []);
});

test('a bite in the tail, before the run or while it runs, stops it at the gap: the older ink stays dry', () => {
  const GAP = 20;
  const before = closed(brushWorld());
  before.course.line.splice(GAP, 1);
  settle(before);
  assert.deepEqual(wet(before), Array.from({ length: kept - 1 - GAP }, (_, i) => GAP + i));
  const during = closed(brushWorld());
  for (let i = 0; i < 4; i++) stepRun(during, TICK);
  during.course.line.splice(GAP, 1);
  settle(during);
  assert.deepEqual(wet(during), Array.from({ length: kept - 1 - GAP }, (_, i) => GAP + i));
});

test('the ship dies while a run is going: the run goes on, and after the respawn clears the line no cut or burst is left', () => {
  const world = closed(brushWorld());
  Object.assign(world.ship, { lives: 1, invuln: 0 });
  hitShip(world);
  step(world);
  const at = wet(world).length;
  step(world, 3);
  assert.ok(wet(world).length > at, 'the colour runs on over a dead ship');
  step(world, Math.ceil(RESPAWN_DELAY / TICK) + 3);
  assert.equal(world.course.line.length, 0);
  drain(world);
  step(world, 5);
  assert.deepEqual(drain(world).filter((e) => e.type === 'runBurst' || e.type === 'brushCut'), []);
});

test('the run draws no rng', () => {
  const world = closed(brushWorld());
  gnd(world, 'crate', FROM + 8 * LINE_STEP, ROW, 1, { drop: 'bomb' }); // a held drop: the usual random drop would draw
  const s = world.rng.s;
  settle(world);
  assert.equal(world.rng.s, s);
});
