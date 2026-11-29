import { SPAWN_Y } from './course-kinds.js';
import { fillMeter } from './super-meter.js';

// World 22: wherever an enemy dies the ground there wakes green. A kill leaves a mark on the course's ground, as a seed's burst does
// (course.marks, { x, at, r, kind }; the view paints the change from them), but a smaller one. awardKill (an alien) and hurtGround (a ground
// target) call courseDeath; outside a course it does nothing, so worlds 1-21 are untouched.
export const KILL_KIND = 'kill'; // a kill's mark says so, so the view stamps it green on every land (a seed's mark has no kind)
export const KILL_MARK_R = 60; // px: the green a death leaves, less than a seed's burst (SEED_R)

function bloomAt(world, x, y) {
  const course = world.course;
  if (!course) return;
  course.marks.push({ x, at: SPAWN_Y + course.dist - y, r: KILL_MARK_R, kind: KILL_KIND });
}

// A death at (x, y) in world 22: the ground there wakes green and, when it scored, the super's meter takes one (super-meter.js).
export function courseDeath(world, x, y, scored) {
  bloomAt(world, x, y);
  if (scored) fillMeter(world);
}
