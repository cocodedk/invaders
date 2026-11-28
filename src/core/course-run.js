import { ALIEN_R } from './kinds.js';
import { hurtAlien } from './aliens.js';
import { GROUND_HP, GROUND_R, GROUND_SCORE, hurtGround } from './course-ground.js';
import { BOXES, SPAWN_Y, inView } from './course-kinds.js';
import { segDist2 } from './math.js';
import { emit } from './util.js';

// Your brush (world 22, Leg 4 on): with the ability 'brush', a loop that closes with a tail of ink left behind it (course-lasso.js) sends its
// colour back down that tail. startRun wets the segment just before the loop, the newest of the tail; stepRun then moves the colour, each tick,
// from every segment that has just turned wet (its `w` is 0) to the RUN_HOPS before it, toward the oldest end, while the chain is unbroken (each
// segment starts where the one before it ended). It stops at a bite, at the oldest segment, and at a segment already wet: a run never goes
// forward and a segment turns wet once. A wet segment is { x1, y1, x2, y2, t, w, n }: w its age wet (s, aged by dt as t is), n its place in its
// run (1 for the first). The run draws no rng, and a dead ship's ink goes on running; a respawn clears the line, so a run never spans a death.
//   the burst  the tick a segment turns wet, every ground object that shots can hurt (a lantern never) within RUN_R px of the segment's middle,
//              from its edge (GROUND_R for a round one, the box for a pillar and a thorn piece), takes RUN_DMG hits through hurtGround
//              (score, kills, crate drops; a shard breaks with no throw-back, as no shot hit it). Every RUN_MARK_EVERY-th segment of a run also
//              leaves a colour mark on the land under it, { x, at, r: RUN_MARK_R }, as a seed's burst does, and says 'runBurst' { x, y }.
//   wet ink    while a segment's w is under WET_SECS, a live air craft whose disc touches it is cut: killed outright (score, combo, drops as
//              any kill), saying 'brushCut' { x, y } beside its 'kill'. Ink still stops enemy shots wet or dry; dry it is ordinary ink.

export const RUN_HOPS = 2; // segments the colour moves a tick: about 1,900 px/s
export const RUN_R = 40; // px: how far from a wet segment the burst reaches a ground object's edge
export const RUN_DMG = GROUND_HP.stone; // hp a burst takes off each ground object in reach: enough that a stone the rope crosses breaks
export const RUN_MARK_EVERY = 6; // every this-many-th wet segment of a run leaves a mark and a 'runBurst'
export const RUN_MARK_R = 60; // px: a mark's radius on the land
export const WET_SECS = 2; // s a segment cuts air craft after it turns wet

const mid = (s) => ({ x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 });

// Is the ground object g within the burst's reach of the point m?
function reaches(g, m) {
  if (!BOXES.includes(g.kind)) return (g.x - m.x) ** 2 + (g.y - m.y) ** 2 <= (RUN_R + GROUND_R) ** 2;
  const [dx, dy] = [Math.max(Math.abs(g.x - m.x) - g.w / 2, 0), Math.max(Math.abs(g.y - m.y) - g.h / 2, 0)];
  return dx * dx + dy * dy <= RUN_R ** 2;
}

// Segment s turns wet as the n-th of its run: it bursts.
function wetten(world, s, n) {
  const { course } = world;
  Object.assign(s, { w: 0, n });
  const m = mid(s);
  for (const g of course.ground) {
    if (Object.hasOwn(GROUND_SCORE, g.kind) && g.hp > 0 && inView(g) && reaches(g, m)) hurtGround(world, g, RUN_DMG);
  }
  if (n % RUN_MARK_EVERY !== 0) return;
  course.marks.push({ x: m.x, at: SPAWN_Y + course.dist - m.y, r: RUN_MARK_R });
  emit(world, 'runBurst', m);
}

// A loop has just closed and rubbed itself out of the line: the newest segment left, if any, starts the run.
export function startRun(world) {
  const { course } = world;
  const s = course.line.at(-1);
  if (course.abilities.includes('brush') && s && s.w === undefined) wetten(world, s, 1);
}

const joined = (a, b) => a.x1 === b.x2 && a.y1 === b.y2; // does a start where b ended?

export function stepRun(world, dt) {
  const { line } = world.course;
  const front = line.flatMap((s, i) => (s.w === 0 ? [i] : [])); // the segments that turned wet since the last tick
  for (const s of line) if (s.w !== undefined) s.w += dt;
  for (const i of front) {
    for (let h = 1; h <= RUN_HOPS && i - h >= 0; h++) {
      const [from, to] = [line[i - h + 1], line[i - h]];
      if (to.w !== undefined || !joined(from, to)) break;
      wetten(world, to, from.n + 1);
    }
  }
  for (const a of world.aliens) {
    if (a.hp <= 0) continue;
    const s = line.find((l) => l.w < WET_SECS && segDist2(l.x1, l.y1, l.x2, l.y2, a.x, a.y) <= ALIEN_R ** 2);
    if (!s) continue;
    hurtAlien(world, a, a.hp);
    emit(world, 'brushCut', { x: a.x, y: a.y });
  }
}
