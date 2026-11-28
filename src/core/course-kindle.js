import { emit } from './util.js';
import { awardPoints } from './scoring.js';

// Your light (world 22, Leg 6): with the ability 'light', colour that reaches an ash heap (a loop round it, course-lasso.js; wet ink or a called
// dragon's wash over it, course-run.js washAt) kindles it instead of breaking it. The heap goes (hp 0, so course.js drops it; no ground score),
// KINDLE_SCORE is scored once (with the combo), course.kindled counts it (never rolled back) and 'kindle' { x, y, freed } says so: freed is true
// when a firebird already flies, so the new one rises gold and flies off. Seeds and shots (hurtGround) still just put a heap out. No rng is drawn.

export const KINDLE_SCORE = 400; // points for kindling a heap, before the combo
export const LIGHT = 'light'; // the ability

// A firebird takes the kindle at (x, y): the stub Task 5 (course-firebird.js) fills. Returns whether one did.
export function lightFire() {
  return false;
}

export const canKindle = (course, g) => g.kind === 'ash' && g.hp > 0 && course.abilities.includes(LIGHT);

// The heap g is kindled. Returns whether a firebird took it.
export function kindle(world, g) {
  const { course } = world;
  const freed = Boolean(course.fire);
  g.hp = 0;
  awardPoints(world, KINDLE_SCORE);
  course.kindled++;
  emit(world, 'kindle', { x: g.x, y: g.y, freed });
  return lightFire(world, g.x, g.y);
}
