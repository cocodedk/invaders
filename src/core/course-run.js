import { TRAIN_N, TRAIN_GAP } from './course-train.js';
import { ALIEN_R, inView } from './kinds.js';
import { hurtAlien } from './aliens.js';
import { GROUND_HP, GROUND_R, canHurt, hurtGround } from './course-ground.js';
import { BOXES, rowAt, mid } from './course-kinds.js';
import { segDist2, dist2 } from './math.js';
import { emit } from './util.js';
import { canKindle, kindle } from './course-kindle.js';

// Your brush (world 22, Leg 4 on): with the ability 'brush', a loop that closes with a tail of ink left behind it (course-lasso.js) sends its
// colour back down that tail. startRun wets the segment just before the loop, the newest of the tail; stepRun then moves the colour, each tick,
// from every segment that has just turned wet (its `w` is 0) to the RUN_HOPS before it, toward the oldest end, while the chain is unbroken (each
// segment starts where the one before it ended). It stops at a bite, at the oldest segment, and at a segment already wet: a run never goes
// forward and a segment turns wet once. A wet segment is { x1, y1, x2, y2, t, w, n }: w its age wet (s, aged by dt as t is), n its place in its
// run (1 for the first). The run draws no rng, and a dead ship's ink goes on running; a respawn clears the line, so a run never spans a death.
//   the wash   while a segment's w is under WET_SECS it washes: every ground object that shots can hurt (a lantern never) within RUN_R px of the segment's
//              middle, from its edge (GROUND_R for a round one, the box for a pillar and a thorn piece), takes RUN_DMG hits through hurtGround
//              (score, kills, crate drops; a shard breaks with no throw-back, as no shot hit it), at most once per WET_SECS: the object then has
//              `washed` = WET_SECS (s), which counts down by dt and is deleted at 0, and no wet ink hurts it while it has it. Each wash leaves a
//              colour mark on the land under the object, { x, at, r: RUN_MARK_R }, and says 'runBurst' { x, y } at it. The land is dragged under the
//              wet brush: at the scroll's speed a rope is over a stone for under a second, so the ink, not the moment of the loop, does the work.
//   wet ink    while a segment's w is under WET_SECS, a live air craft (not a dragon's head, nor a part of the Thirty-Feather Bird) whose disc touches it is cut: killed outright (score, combo, drops as
//              any kill), saying 'brushCut' { x, y } beside its 'kill'. Ink still stops enemy shots wet or dry; dry it is ordinary ink.

export const RUN_HOPS = 2; // segments the colour moves a tick: about 1,900 px/s
export const RUN_R = 40; // px: how far from a wet segment the burst reaches a ground object's edge
export const RUN_DMG = GROUND_HP.shard; // hp a wash takes off each ground object in reach: the most a stone, a thorn piece or a shard has, so the rope breaks each of them in one (a pillar takes two)
export const RUN_MARK_R = 60; // px: a mark's radius on the land
export const WET_SLACK = 0.4; // s the ink stays wet after the last kite of a Kite Train has filed through a rope as the head touched it
export const WET_SECS = (TRAIN_N - 1) * TRAIN_GAP + WET_SLACK; // s a segment cuts air craft and washes the ground after it turns wet: a whole train's string files through it

// Is the ground object g within the burst's reach of the point m?
function reaches(g, m) {
  if (!BOXES.includes(g.kind)) return (g.x - m.x) ** 2 + (g.y - m.y) ** 2 <= (RUN_R + GROUND_R) ** 2;
  const [dx, dy] = [Math.max(Math.abs(g.x - m.x) - g.w / 2, 0), Math.max(Math.abs(g.y - m.y) - g.h / 2, 0)];
  return dx * dx + dy * dy <= RUN_R ** 2;
}

// Segment s turns wet as the n-th of its run.
const wetten = (s, n) => Object.assign(s, { w: 0, n });

// The point m washes what stands in its reach and has not been washed these WET_SECS (a wet segment's middle, a called dragon's part).
export function washAt(world, m) {
  const { course } = world;
  for (const g of course.ground) {
    if (!canHurt(g) || g.washed !== undefined || !inView(g) || !reaches(g, m)) continue;
    if (canKindle(course, g)) {
      kindle(world, g); // with 'light' a heap kindles (course-kindle.js)
      continue;
    }
    hurtGround(world, g, RUN_DMG);
    if (g.hp > 0) g.washed = WET_SECS;
    course.marks.push({ x: g.x, at: rowAt(course, g.y), r: RUN_MARK_R });
    emit(world, 'runBurst', { x: g.x, y: g.y });
  }
}

// Does the guard point p, with its reach, touch the disc of radius r round o (an air craft's or a bullet's)?
export const touches = (p, o, r) => dist2(p, o) <= (ALIEN_R + r) ** 2;

// The guard point p stops the enemy bullets it touches (a laser passes) and settles them: a stop is not a dodge.
export function stopBullets(world, p) {
  for (const b of world.bullets) {
    if (b.life <= 0 || b.pattern === 'laser' || !touches(p, b, b.r)) continue;
    b.life = 0;
    b.near = true;
  }
}

// A live air craft is cut: killed outright (score, combo, drops as any kill), with 'brushCut' beside its 'kill'.
export function cutAlien(world, a) {
  hurtAlien(world, a, a.hp);
  emit(world, 'brushCut', { x: a.x, y: a.y });
}

// A loop has just closed and rubbed itself out of the line: the newest segment left, if any, starts the run.
export function startRun(world) {
  const { course } = world;
  const s = course.line.at(-1);
  if (course.abilities.includes('brush') && s && s.w === undefined) wetten(s, 1);
}

const joined = (a, b) => a.x1 === b.x2 && a.y1 === b.y2; // does a start where b ended?

export function stepRun(world, dt) {
  const { line } = world.course;
  for (const g of world.course.ground) {
    if (g.washed === undefined) continue;
    g.washed -= dt;
    if (g.washed <= 0) delete g.washed;
  }
  if (line.length === 0) return;
  const front = []; // the segments that turned wet since the last tick
  let anyWet = false;
  for (let i = 0; i < line.length; i++) {
    const s = line[i];
    if (s.w === undefined) continue;
    anyWet = true;
    if (s.w === 0) front.push(i);
    s.w += dt;
  }
  if (!anyWet) return; // no ink ever wetted: nothing hops, washes or cuts
  for (const i of front) {
    for (let h = 1; h <= RUN_HOPS && i - h >= 0; h++) {
      const [from, to] = [line[i - h + 1], line[i - h]];
      if (to.w !== undefined || !joined(from, to)) break;
      wetten(to, from.n + 1);
    }
  }
  const wet = line.filter((s) => s.w < WET_SECS);
  for (const s of wet) washAt(world, mid(s));
  for (const a of world.aliens) {
    if (a.hp <= 0 || (a.path === 'dragon' && a.i === 0) || a.path === 'bird') continue; // a dragon's head and the Thirty-Feather Bird are never cut
    if (wet.some((l) => segDist2(l.x1, l.y1, l.x2, l.y2, a.x, a.y) <= ALIEN_R ** 2)) cutAlien(world, a);
  }
}
