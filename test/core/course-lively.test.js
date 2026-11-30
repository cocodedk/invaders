import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEIGHT, WIDTH } from '../../src/core/kinds.js';
import { SPAWN_Y, RESPAWN_SAFE } from '../../src/core/course-kinds.js';
import { HOLD_Y } from '../../src/core/course-hold.js';
import { quietStretches } from './course-fair-kit.js';
import { stoneless, bareGround, pacing, respawnCalms, RESPAWN_CALM_MAX, ACTION_GAP_MAX, GROUND_GAP_MAX, LIVELY, ON_LINE, ENTRY_GAP } from './course-lively-kit.js';
import { levelById } from '../../src/core/levels.js';
import { aloneGaps, lonely, hunt } from './course-lively-hunt.js';
import { LONE } from './course-fair-creature.js';
import { courseLevel, FAIR_COURSE, FAIR_CP_AT, air, col, checkpoint } from './course-kit.js';

// The pacing rules (world 22): a leg listed in LIVELY keeps them. A leg's data task adds its id.

const MAX_STONES = 400; // enough stones to cover any stretch in the hand-built courses
const withStones = (ats) => {
  const data = structuredClone(FAIR_COURSE);
  data.spawns = [...data.spawns, ...ats.map((at) => ({ kind: 'stone', at, x: 1000 }))].sort((a, b) => a.at - b.at);
  return courseLevel(data);
};
const bare = () => { // the fair course less every stone
  const data = structuredClone(FAIR_COURSE);
  data.spawns = data.spawns.filter((e) => e.kind !== 'stone');
  return courseLevel(data);
};
const covering = (lo, hi) => { // stones so that one is on the screen from the lantern's arrival at lo, and after a respawn too
  const ats = [lo - ENTRY_GAP]; // on the screen from the arrival (dist lo) on
  for (let at = lo + ON_LINE + 1; at < hi + SPAWN_Y + HEIGHT && ats.length < MAX_STONES; at += HEIGHT - ENTRY_GAP) ats.push(at);
  return ats;
};

const arrivals = (level) => quietStretches(level).map(([lo, hi]) => [lo - ON_LINE, hi]); // from the lantern's arrival, as stoneless counts

test('quietStretches gives the start and every checkpoint the respawn window: (record, record + speed * RESPAWN_SAFE]', () => {
  const level = bare();
  const { speed } = level.course;
  const record = FAIR_CP_AT + ON_LINE;
  assert.deepEqual(quietStretches(level), [[0, speed * RESPAWN_SAFE], [record, record + speed * RESPAWN_SAFE]]);
});

test('stoneless fails a stretch with no stone', () => {
  const out = stoneless(bare());
  assert.equal(out.length, 2);
  assert.ok(out.every((s) => s.startsWith('stones:')));
});

test('stoneless fails a stretch whose stones leave a dist with none on the screen', () => {
  const level = bare();
  const ats = arrivals(level).flatMap(([lo, hi]) => covering(lo, hi));
  assert.deepEqual(stoneless(withStones(ats)), []);
  assert.equal(stoneless(withStones(ats.slice(1))).length, 1);
});

test('stoneless fails a stretch whose only cover is a stone a respawn does not bring back', () => {
  const level = bare();
  const stretches = arrivals(level);
  const ats = stretches.flatMap(([lo, hi]) => covering(lo, hi));
  const [lo] = stretches[1];
  const old = lo + ON_LINE - HEIGHT / 2; // spawned before the record's dist, so gone after a respawn
  const swapped = ats.filter((at) => at < lo || at > lo + ON_LINE + HEIGHT).concat(old, lo + ON_LINE + HEIGHT * 3);
  assert.equal(stoneless(withStones(swapped)).length, 1);
});

test('stoneless fails a checkpoint whose lantern comes down over bare ground', () => {
  const level = bare();
  const ats = arrivals(level).flatMap(([lo, hi], i) => covering(lo, hi).filter((at) => i === 0 || at > lo + ENTRY_GAP));
  assert.equal(stoneless(withStones(ats)).length, 1);
});

test('every lively leg has a stone on the screen all through its quiet stretches', () => {
  assert.equal(LIVELY.length, 7);
  for (const id of LIVELY) {
    assert.deepEqual(stoneless(levelById(id)), [], id);
    assert.deepEqual(bareGround(levelById(id)), [], id);
    assert.deepEqual(pacing(levelById(id)), [], id);
    const calms = respawnCalms(levelById(id));
    assert.equal(calms.length, levelById(id).course.spawns.filter((e) => e.kind === 'checkpoint').length, id); // a death at each of the leg's lanterns
    for (const c of calms) assert.ok(c.secs <= RESPAWN_CALM_MAX, `${id} lantern ${c.at}: ${c.secs} s`);
  }
});

test('a fast-shooting hunter meets no quiet stretch longer than ACTION_GAP_MAX in any lively leg', () => {
  for (const id of LIVELY) assert.deepEqual(hunt(levelById(id)), [], id);
});

test('after a lone creature comes up, a hunter never waits longer than ACTION_GAP_MAX for the next fight (Legs 3-6)', () => {
  assert.equal(Object.keys(LONE).length, 4);
  for (const id of Object.keys(LONE)) {
    assert.ok(lonely(levelById(id)).length >= 2, id + ' has its lone creatures');
    assert.deepEqual(aloneGaps(levelById(id)), [], id);
  }
});

test('aloneGaps fails a lone creature that the hunter brings down with nothing to fight for longer than ACTION_GAP_MAX after it, and passes when a flight follows', () => {
  const spec = { path: 'hang', first: 1, grant: null };
  const rows = (...ats) => ats.map((at) => air({ at, x: 40, path: 'hang', pattern: 'aimed' }));
  const course = (ats) => courseLevel({ speed: PACE_SPEED, length: 9000, starts: [], walls: [[0, 0, WIDTH]], spawns: rows(...ats) });
  assert.equal(aloneGaps(course([300]), spec).length, 1);
  const followed = Array.from({ length: 12 }, (_, i) => 300 + (i * GAP_ROWS) / 2); // a craft every half gap, to the end of the window
  assert.deepEqual(aloneGaps(course(followed), spec), []);
});

// bareGround: a course of turrets at the given rows, speed 100, and a hold whose stop is at `stop` (none if null).
const SPEED = 100;
const LIMIT = GROUND_GAP_MAX * SPEED;
const GAP_AT = LIMIT + HEIGHT; // the row spacing that leaves a bare gap of exactly the limit
const stretch = (rows, stop = null, extra = []) => {
  const spawns = [...rows.map((at) => ({ kind: 'turret', at, x: 500, hp: 3 })), ...extra].sort((a, b) => a.at - b.at);
  if (stop !== null) spawns.push({ kind: 'hold', at: stop - HOLD_Y + SPAWN_Y, targets: [{ dy: 0, x: 900, hp: 5 }] });
  return courseLevel({ speed: SPEED, length: 1e6, starts: [], walls: [], spawns });
};
const SEEN_AT = LIMIT + SPAWN_Y; // a turret first on the screen at the limit: the start's stretch is exactly the limit

test('bareGround passes a ground target at each edge of its allowed gaps', () => {
  assert.deepEqual(bareGround(stretch([SEEN_AT, SEEN_AT + GAP_AT, SEEN_AT + 2 * GAP_AT])), []);
});

test('bareGround fails a start with no ground target for longer than the limit', () => {
  assert.equal(bareGround(stretch([SEEN_AT + 1])).length, 1);
});

test('bareGround fails two ground targets with a bare screen between them', () => {
  const out = bareGround(stretch([SEEN_AT, SEEN_AT + GAP_AT + 1]));
  assert.equal(out.length, 1);
  assert.ok(out[0].startsWith('ground:'));
});

test('bareGround counts a stone, a crate and the other kinds in GROUND_SCORE, and not a checkpoint', () => {
  const kinds = ['stone', 'crate', 'pillar', 'shard'];
  const rows = kinds.map((kind, i) => ({ kind, at: SEEN_AT + i * GAP_AT, x: 500 }));
  assert.deepEqual(bareGround(stretch([], null, rows)), []);
  const cp = { kind: 'checkpoint', at: SEEN_AT + GAP_AT / 2, x: 500 };
  assert.equal(bareGround(stretch([SEEN_AT, SEEN_AT + GAP_AT + 1], null, [cp])).length, 1);
});

test('bareGround ignores rows past the hold\'s stop and fails the bare run up to it', () => {
  const stop = SEEN_AT + 2 * GAP_AT + HOLD_Y - SPAWN_Y; // its gate is the third target
  const level = stretch([SEEN_AT, SEEN_AT + GAP_AT, stop * 3], stop);
  assert.deepEqual(bareGround(level), []);
  assert.equal(bareGround(stretch([SEEN_AT], stop + GAP_AT * 2)).length, 1);
});

// pacing: an open course at speed 100 whose air craft come at the given rows; it ends at the last row plus a run-out
const PACE_SPEED = 100;
const PACE_START = 100; // the first craft is in view (at + 80 rows) within ACTION_GAP_MAX of the first tick of play: the start's quiet stretch is counted
const GAP_ROWS = ACTION_GAP_MAX * PACE_SPEED;
const SHOT_AT_ONCE = { x: col(0.5), path: 'swoop' }; // the clear kit's gun brings it down above the top edge, before it is ever in view
const flights = (rows, craft = { x: 40, path: 'hang' }) => courseLevel({ // a hang craft over the left edge stays in view, out of the gun's line
  speed: PACE_SPEED, length: Math.max(...rows) + PACE_SPEED, starts: [], walls: [[0, 0, WIDTH]],
  spawns: rows.map((at) => air({ at, ...craft, pattern: 'aimed' })),
});

test('pacing finds the empty stretch after one early air craft', () => {
  const out = pacing(flights([PACE_START, PACE_START + 8 * GAP_ROWS]));
  assert.equal(out.length, 1);
  assert.ok(out[0].secs > ACTION_GAP_MAX);
});

test('pacing does not count an air craft that is shot down before it is in view', () => {
  const out = pacing(flights([PACE_START * 4, PACE_START * 4 + 8 * GAP_ROWS], SHOT_AT_ONCE)); // old rule: the craft's own ticks split the empty run
  assert.equal(out.length, 1);
  assert.ok(out[0].from < PACE_START);
});

test('pacing finds none when the air craft come closer than ACTION_GAP_MAX', () => {
  const close = Array.from({ length: 12 }, (_, i) => PACE_START + (i * GAP_ROWS) / 3);
  assert.deepEqual(pacing(flights(close)), []);
});

test('pacing counts a live turret in view as something to fight', () => {
  const last = PACE_START + 8 * GAP_ROWS;
  const level = flights([PACE_START, last]);
  const turrets = Array.from({ length: 4 }, (_, i) => ({ kind: 'turret', at: SPAWN_Y + PACE_START + i * HEIGHT * 0.9, x: col(0.5), hp: 999 }));
  level.course.spawns = [...level.course.spawns, ...turrets].sort((a, b) => a.at - b.at);
  assert.deepEqual(pacing(level), []);
  assert.equal(pacing(flights([PACE_START, last])).length, 1);
});

test('pacing counts a quiet stretch: the empty run starts at the first tick of play, not after the start\'s respawn window', () => {
  const out = pacing(flights([PACE_START * 4, PACE_START * 4 + 8 * GAP_ROWS], SHOT_AT_ONCE));
  assert.ok(out[0].from < PACE_SPEED * RESPAWN_SAFE, `began at ${out[0].from}`);
});

test('respawnCalms times the calm after a death at a lantern, and fails one with nothing to fight', () => {
  const level = courseLevel({
    speed: PACE_SPEED, length: 6000, starts: [], walls: [[0, 0, WIDTH]],
    spawns: [checkpoint(300), air({ at: 5000, ...SHOT_AT_ONCE, pattern: 'aimed' })],
  });
  const [calm, ...rest] = respawnCalms(level);
  assert.equal(rest.length, 0);
  assert.ok(calm.secs > RESPAWN_CALM_MAX, `${calm.secs} s`);
});
