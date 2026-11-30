import { WIDTH } from '../../src/core/kinds.js';
import { ROLE } from '../../src/core/levels-2.js';
import { PATH_NAMES } from '../../src/core/course-air.js';
import { startCheck, RESPAWN_Y } from '../../src/core/course-check.js';
import { GATE_DY_MAX, stopAt } from '../../src/core/course-hold.js';
import { isBirdHold } from '../../src/core/course-bird.js';
import { GROUND_R } from '../../src/core/course-ground.js';
import { bandAt } from '../../src/core/course-terrain.js';
import { SPAWN_Y, BAND_MIN, RESPAWN_SAFE, WALL_SLOPE_MAX, END_RUN, BOXES, SHARD, CRANE } from '../../src/core/course-kinds.js';
import { curtains, hedges, openThorns, AIR_PATTERNS } from './course-fair-wood.js';
import { flats } from './course-fair-flats.js';
import { highlands } from './course-fair-highlands.js';
import { harbour, DRAGON_PATH, DRAGON_PATTERN } from './course-fair-harbour.js';
import { kilns, PHOENIX_PATH, PHOENIX_PATTERN } from './course-fair-kilns.js';
import { page } from './course-fair-page.js';
import { rowsOf, courseRows, blocksOf, widestGap } from './course-fair-rows.js';

// The data rules of a course (world 22), as one pure check. unfair(level) walks the level's `course` and returns what breaks them,
// each as 'rule: what', so [] is a fair course. A level's data (a leg of the journey) runs it; the tests prove it on a course made
// to satisfy every rule and on that course with one rule broken at a time (course-fair.test.js).
//   sorted   the spawns are in order of `at`
//   role, path, pattern, cross   an air craft (an air entry, a hold's flight) has a role letter, a path and a pattern that exist;
//            a crossing starts beyond a side edge
//   curtain  a Smudge's curtain can be flown round before the line is held (course-fair-wood.js, which also names the patterns an air entry may fire)
//   thorn, shoot  a thorn piece is a box wide enough for the ship to pass where one broke, and a hedge that closes the band can be shot through in time
//            (course-fair-wood.js; the band rule below counts the hedges that leave a way round, as it counts a pillar, and not the ones that close it)
//   hp       a turret, a crate and a gate have hp above 0
//   pillar   it has a width and a height, and its height is at most -2 * SPAWN_Y, so it comes up whole above the screen (R19)
//   walls    the keyframes are in order of `at`; slope: no edge moves faster than WALL_SLOPE_MAX px a px of scroll (R21)
//   band     at every row the widest gap the walls, the pillars and the hedges that leave a way round leave is at least BAND_MIN
//   buried   no turret, crate, stone, checkpoint, pillar or thorn piece stands in rock (a ground object counts from its edge, GROUND_R)
//   quiet    nothing but a stone (HARMLESS) comes up in the stretch of the start and of every checkpoint: the respawn's window, the rows after the record's
//            dist up to RESPAWN_SAFE s of scroll more; open: the walls leave the whole width open
//            along it (R20)
//   length   the course is at least as long as every hold's stop, and exactly that plus END_RUN when the last entry is a hold: the leg ends on it,
//            runs on END_RUN px of scroll past its stop once the gates have fallen, and clears there
//   flock, shard, ring   the Mirror Flats' rules (course-fair-flats.js)
//   train, alone, gust   the Kite Highlands' rules (course-fair-highlands.js)
//   dragon, fresh, crane   the Harbour of Bells' rules (course-fair-harbour.js)
//   phoenix, bird, stack   the Kiln Downs' rules (course-fair-kilns.js)
//   page     Leg 7's rules (course-fair-page.js)
//   period, target, gate, reach   a hold's period is above 0, it has a gate (but a hold with elder: 'bird', Leg 7's, has none), its gates are in [0, GATE_DY_MAX] (on the screen when the scroll stops, and
//            clear of the HUD's panels: a gate's top edge at the stop is at HUD_BOTTOM or below) and in the band

export const HARMLESS = ['stone']; // the kinds that never ram or fire, so they may stand in a quiet stretch

const need = (ok, rule, what) => (ok ? [] : [`${rule}: ${what}`]);
const pillars = ({ spawns }) => spawns.filter((e) => e.kind === 'pillar');
const boxes = ({ spawns }) => spawns.filter((e) => BOXES.includes(e.kind));
const inside = (course, at, x, r) => { // does the disc at x on row `at` lie within the band?
  const { left, right } = bandAt(course, at);
  return x - r >= left && x + r <= right;
};
const wide = (course, at) => bandAt(course, at).left <= 0 && bandAt(course, at).right >= WIDTH; // is the band open to the whole width?

const sorted = ({ spawns }) =>
  spawns.flatMap((e, i) => need(i === 0 || e.at >= spawns[i - 1].at, 'sorted', `#${i} (at ${e.at}) comes before #${i - 1}`));

const crafts = ({ spawns }) => spawns.flatMap((e, i) => {
  if (e.kind === 'air') return [[e, `air #${i}`]];
  return e.kind === 'hold' ? e.flights.map((f, j) => [f, `hold #${i} flight ${j}`]) : [];
});
const craft = (course) => crafts(course).flatMap(([c, name]) => [
  ...need(Object.hasOwn(ROLE, c.role), 'role', `${name} is '${c.role}'`),
  ...need(PATH_NAMES.includes(c.path), 'path', `${name} is '${c.path}'`),
  ...need(AIR_PATTERNS.includes(c.pattern) || (c.path === DRAGON_PATH && c.pattern === DRAGON_PATTERN) || (c.path === PHOENIX_PATH && c.pattern === PHOENIX_PATTERN), 'pattern', `${name} is '${c.pattern}'`), // a dragon breathes the heavy shot
  ...need(c.path !== 'cross' || c.x < 0 || c.x > WIDTH, 'cross', `${name} starts at x ${c.x}, on the screen`),
]);

const targets = ({ spawns }) => spawns.flatMap((e, i) => {
  if (e.kind === 'turret' || e.kind === 'crate') return [[e, `${e.kind} #${i}`]];
  return e.kind === 'hold' ? e.targets.map((t, j) => [t, `hold #${i} gate ${j}`]) : [];
});
const hp = (course) => targets(course).flatMap(([t, name]) => need(t.hp > 0, 'hp', `${name} has hp ${t.hp}`));

const pillar = (course) => pillars(course).flatMap((p) =>
  need(p.w > 0 && p.h > 0 && p.h <= -2 * SPAWN_Y, 'pillar', `at ${p.at}: w ${p.w}, h ${p.h}, h at most ${-2 * SPAWN_Y}`));

function walls({ walls: keys = [] }) {
  return keys.flatMap(([at, left, right], i) => {
    if (i === 0) return [];
    const [at0, left0, right0] = keys[i - 1];
    if (at <= at0) return [`walls: keyframe ${i} (at ${at}) is not past keyframe ${i - 1} (at ${at0})`];
    const slope = Math.max(Math.abs(left - left0), Math.abs(right - right0)) / (at - at0);
    return need(slope <= WALL_SLOPE_MAX, 'slope', `the walls move ${slope.toFixed(2)} px a px between ${at0} and ${at}`);
  });
}

// The pillars and the pieces of the hedges that leave a way round stand in the band; a hedge that closes it is shot through instead (hedges).
function band(course) {
  const blocks = blocksOf([...pillars(course), ...openThorns(course)]);
  const row = courseRows(course).find((at) => widestGap(course, blocks, at) < BAND_MIN);
  return need(row === undefined, 'band', `under ${BAND_MIN} px open at ${row}`);
}

const GROUND_KINDS = ['turret', 'crate', 'stone', 'checkpoint', SHARD, CRANE]; // the ground objects with a place of their own (a gate is checked with its hold)
function buried(course) {
  const ground = course.spawns
    .filter((e) => GROUND_KINDS.includes(e.kind))
    .flatMap((e) => need(inside(course, e.at, e.x, GROUND_R), 'buried', `${e.kind} at ${e.at} stands in rock`));
  const piers = boxes(course).filter((p) => p.w > 0 && p.h > 0).flatMap((p) => {
    const row = rowsOf(Math.ceil(p.at - p.h / 2), Math.floor(p.at + p.h / 2)).find((at) => !inside(course, at, p.x, p.w / 2));
    return need(row === undefined, 'buried', `${p.kind} at ${p.at} stands in rock at ${row}`);
  });
  return [...ground, ...piers];
}

// A checkpoint is reached when its row `at` comes down to RESPAWN_Y, which is the record's dist: at + onLine. A respawn rebuilds the ground from
// the rows after that dist, so the stretch is the respawn's own window: the spawn rows (record, record + speed * RESPAWN_SAFE], RESPAWN_SAFE s of
// scroll (the owner's word, 2026-11-29: the lantern's calm was 6 s and burned a weapon). The start is checkpoint 0 (course-check.js startCheck,
// dist 0), so the same code gives its stretch.
const stretchesOf = (level) => { // [name, lo, hi] of the start's and each checkpoint's stretch, the spawn rows (lo, hi]
  const { speed, spawns } = level.course;
  const onLine = RESPAWN_Y - SPAWN_Y;
  const reached = spawns.filter((e) => e.kind === 'checkpoint').map((e) => [`the checkpoint at ${e.at}`, e.at + onLine]); // [name, the record's dist]
  return [['the start', startCheck(level).dist], ...reached].map(([name, dist]) => [name, dist, dist + speed * RESPAWN_SAFE]);
};
export const namedStretches = stretchesOf;
export const quietStretches = (level) => stretchesOf(level).map(([, lo, hi]) => [lo, hi]);
function quiet(level) {
  const { spawns } = level.course;
  return stretchesOf(level).flatMap(([name, lo, hi]) => {
    const noisy = spawns.filter((e) => e.at > lo && e.at <= hi && !HARMLESS.includes(e.kind)).map((e) => `quiet: ${e.kind} at ${e.at} comes up in the stretch of ${name}, (${lo}, ${hi}]`);
    const shut = rowsOf(lo, hi).find((at) => !wide(level.course, at));
    return [...noisy, ...need(shut === undefined, 'open', `the walls leave less than the width open at ${shut}, in the stretch of ${name}`)];
  });
}

function ending({ length, spawns }) {
  return spawns.flatMap((e, i) => {
    if (e.kind !== 'hold') return [];
    const stop = stopAt(e);
    return [
      ...need(length >= stop, 'length', `${length} clears before hold #${i} stops the scroll at ${stop}`),
      ...need(i < spawns.length - 1 || length === stop + END_RUN, 'length', `the leg ends on hold #${i}, so its length is its stop ${stop} plus the run-out ${END_RUN}, not ${length}`),
    ];
  });
}

function holds(course) {
  return course.spawns.flatMap((e, i) => (e.kind !== 'hold' ? [] : [
    ...need(e.period > 0, 'period', `hold #${i} has period ${e.period}`),
    // A hold needs a gate to break: without one it never stops the scroll and the land's end (landEnd) has no highest target. The bird hold is the one
    // exception: its elder is its target, and the hold breaks when the bird falls.
    ...need(e.targets.length > 0 || isBirdHold(e), 'target', `hold #${i} has no gate`),
    ...need(!isBirdHold(e) || (i === course.spawns.length - 1 && course.spawns.filter(isBirdHold).length === 1), 'bird', `the bird hold #${i} is not the course's only bird hold and its last entry (course.felled is one flag for the whole course)`),
    ...e.targets.flatMap((t, j) => [
      ...need(t.dy >= 0 && t.dy <= GATE_DY_MAX, 'gate', `hold #${i} gate ${j} has dy ${t.dy}, outside [0, ${GATE_DY_MAX}]`),
      ...need(inside(course, e.at + t.dy, t.x, GROUND_R), 'reach', `hold #${i} gate ${j} at x ${t.x} is not inside the band`),
    ]),
  ]));
}

export function unfair(level) {
  const c = level.course;
  return [...sorted(c), ...craft(c), ...hp(c), ...pillar(c), ...walls(c), ...band(c), ...buried(c), ...quiet(level), ...ending(c), ...holds(c), ...curtains(level), ...hedges(c), ...flats(c), ...highlands(c), ...harbour(c), ...kilns(c), ...page(c)];
}
