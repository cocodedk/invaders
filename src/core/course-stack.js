import { segDist2 } from './math.js';
import { emit } from './util.js';
import { STACK, inView } from './course-kinds.js';
import { catchInk, EMBER_SAFE } from './course-ember.js';

// Kiln stacks (world 22, Leg 6): a brick chimney in the band, a ground object { kind: 'stack', at, x, y, hp, w, h, puffs } that is a box (it rams
// while it stands, the shots wear it down in BREAK_SECS.stack, a broken one rams and puffs no more). Its plume is a pure function of the scroll
// past it (dist - at) and the level's scroll speed, so nothing about it is hashed: every STACK_PERIOD px of scroll the mouth glows for PLUME_WARN s
// (glow rises 0 to 1), then a spark plume of radius PLUME_R round the stack's top stands for PLUME_SECS s (lit). Ink inside a lit plume catches as at
// a phoenix's touch (catchInk: the ink older than it is ash, the coal eats toward the glider); a segment within EMBER_SAFE of the pen or wet does not.
// A plume never hurts the ship, and 'stackPuff' { x, y } (the plume's centre) is said once as each puff begins, while the stack is on the screen.
// The scroll stands still at a hold or a respawn, and so does the plume (the scroll is the clock).

export const STACK_W = 90; // px: a stack's box
export const STACK_H = 180;
export const STACK_PERIOD = 900; // px of scroll from one puff to the next
export const PLUME_WARN = 1; // s the mouth glows before the puff
export const PLUME_R = 110; // px: the plume's radius (under half BAND_MIN, so it never spans the band)
export const PLUME_SECS = 0.8; // s a puff stands

const standing = (g) => g.kind === STACK && g.hp > 0;
const top = (g) => ({ x: g.x, y: g.y - g.h / 2 });

// The plume of the stack g at the scroll in `course`, `speed` px/s: { glow, lit, r }. glow is how far the warning has gone (0 when none), lit whether
// the plume stands, r the reach to draw and to test (PLUME_R while it glows or stands, else 0).
export function plumeOf(course, g, speed) {
  const d = course.dist - g.at;
  if (d < 0) return { glow: 0, lit: false, r: 0 };
  const warn = PLUME_WARN * speed;
  const p = d % STACK_PERIOD;
  if (p < warn) return { glow: p / warn, lit: false, r: PLUME_R };
  const lit = p < warn + PLUME_SECS * speed;
  return { glow: 0, lit, r: lit ? PLUME_R : 0 };
}

// How many puffs have begun by now: a spawned stack starts its count here.
const puffsOf = (course, g, speed) => {
  const d = course.dist - g.at - PLUME_WARN * speed;
  return d < 0 ? 0 : Math.floor(d / STACK_PERIOD) + 1;
};

// The index of the oldest dry segment inside the plume and clear of the pen, or -1.
function inPlume(line, pen, c) {
  const reach2 = PLUME_R ** 2;
  return line.findIndex((s) => s.w === undefined && segDist2(s.x1, s.y1, s.x2, s.y2, c.x, c.y) <= reach2
    && !(pen && segDist2(s.x1, s.y1, s.x2, s.y2, pen.x, pen.y) <= EMBER_SAFE ** 2));
}

// One tick of the stacks (course.js): count the puffs begun, say each one the screen can see, and let a lit plume catch the ink.
export function stepStacks(world) {
  const { course } = world;
  const { speed } = world.level.course;
  for (const g of course.ground) {
    if (!standing(g)) continue;
    const n = puffsOf(course, g, speed);
    if (n !== (g.puffs ?? n)) {
      g.puffs = n;
      if (inView(g)) emit(world, 'stackPuff', top(g));
    }
    g.puffs = n;
    if (!plumeOf(course, g, speed).lit) continue;
    const k = inPlume(course.line, course.pen, top(g));
    if (k >= 0) catchInk(course, k);
  }
}
