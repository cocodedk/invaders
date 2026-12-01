import { segDist2 } from './math.js';
import { emit } from './util.js';
import { inView } from './kinds.js';
import { mid, LINE_STEP } from './course-kinds.js';
import { LASSO_RECHARGE } from './course-lasso.js';
import { SHIP_SPEED } from './ship.js';

// The ember (world 22, Leg 6): a phoenix's body that passes within SINGE_R of a dry segment of the line (the ship's ink, course-line.js) sets it
// alight, at most once per SINGE_COOL s a bird ('singe' { x, y }, the segment's middle). The ink older than that segment is ash at once, and the
// coal sits on the oldest segment left: it is the field `c`, that segment's age as a coal (s), hashed only when present (state-hash.js).
// Every LINE_STEP / EMBER_V s the coal eats the oldest segment and moves to the next, toward the glider. It goes out ('emberOut' { x, y }, the
// segment it was eating) when the next segment does not join on (a bite, a crane's wipe) or is wet (the brush's colour meets it head-on); it goes
// with its ink when a loop closes over it or the ink ages out. If it eats the newest segment ('emberPen' { x, y } at the pen) the whole line is
// gone and the lasso rests LASSO_RECHARGE s, as a closed loop leaves it: the glider is not hurt, the owner's ruling. No rng is drawn.
//   fairness  EMBER_V is at most half SHIP_SPEED, so a glider that flies on outruns the coal; no segment within EMBER_SAFE px of the pen catches.

export const EMBER_V = 0.4 * SHIP_SPEED; // px/s the coal eats along the line, under half the ship's top key speed
export const EMBER_SAFE = 150; // px from the pen inside which no segment catches
export const SINGE_R = 70; // px from a phoenix's body to a segment that it sets alight
export const SINGE_COOL = 1.2; // s a bird rests after it sets the line alight
export const EMBER_STEP_SECS = LINE_STEP / EMBER_V; // s the coal takes to eat one segment

const joined = (a, b) => a.x2 === b.x1 && a.y2 === b.y1;
const isBody = (a) => a.path === 'phoenix' && a.i === 0 && a.hp > 0 && inView(a);

// Segment k is set alight: the ink older than it is gone and the coal sits on it. Returns false when k is not a segment of the line.
export function catchInk(course, k) {
  const { line } = course;
  if (!(k >= 0 && k < line.length)) return false;
  line.splice(0, k);
  line[0].c ??= 0;
  return true;
}

// Can the coal take the segment `s`? It is dry and clear of the pen (EMBER_SAFE: the glider that flies on outruns the coal).
export const catchable = (s, pen) => s.w === undefined && !(pen && segDist2(s.x1, s.y1, s.x2, s.y2, pen.x, pen.y) <= EMBER_SAFE ** 2);

// The dry segment nearest the body within SINGE_R that is clear of the pen, as its index, or -1.
function nearest(line, pen, a) {
  let best = -1;
  let bestD = SINGE_R ** 2;
  line.forEach((s, k) => {
    if (!catchable(s, pen)) return;
    const d = segDist2(s.x1, s.y1, s.x2, s.y2, a.x, a.y);
    if (d <= bestD) [best, bestD] = [k, d];
  });
  return best;
}

function eat(world, dt) {
  const { course } = world;
  const { line, pen } = course;
  if (line.length === 0 || line[0].c === undefined) return;
  line[0].c += dt;
  while (line.length > 0 && line[0].c >= EMBER_STEP_SECS) {
    const [gone, next] = line;
    const left = gone.c - EMBER_STEP_SECS;
    line.shift();
    if (!next) {
      course.lassoCool = LASSO_RECHARGE;
      emit(world, 'emberPen', pen ? { x: pen.x, y: pen.y } : mid(gone));
    } else if (next.w !== undefined || !joined(gone, next)) {
      emit(world, 'emberOut', mid(gone));
    } else {
      next.c = left;
    }
  }
}

export function stepEmber(world, dt) {
  const { course } = world;
  if (!course.abilities.includes('line')) return;
  eat(world, dt);
  for (const a of world.aliens) {
    if (a.path !== 'phoenix') continue;
    if (a.singe > 0) a.singe = Math.max(0, a.singe - dt);
    if (a.singe > 0 || !isBody(a)) continue;
    const k = nearest(course.line, course.pen, a);
    if (k < 0) continue;
    const at = mid(course.line[k]);
    catchInk(course, k);
    a.singe = SINGE_COOL;
    emit(world, 'singe', at);
  }
}
