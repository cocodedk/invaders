// World 22, Leg 6: the firebirds the player kindled come back. When the last hold has broken (lastHoldBroken, a pure read of the world), each of the
// course.kindled firebirds (up to RETURN_FIRE_MAX) circles overhead in colour through the flood and the run-out: the firebird's own drawing
// (course-fire-view.js bird) on an ellipse above the glider, the birds spread evenly round it, wings beating. UI only, art only: nothing here writes the world.
import { lastHoldBroken } from '../core/course-hold.js';
import { MID_X } from '../core/kinds.js';
import { TAU } from '../core/math.js';
import { CREST_STEPS, WING_STEPS } from './course-sprites-phoenix.js';
import { orbitAngle } from './course-return-view.js';
import { bird, FIREBIRD, FIRE_SCALE, FIRE_FLAP } from './course-fire-view.js';

export const RETURN_FIRE_Y = 250; // screen y of the circle's middle: above the glider's lane, over the dragons' circle
export const RETURN_FIRE_RX = 560; // px, the circle's half-width
export const RETURN_FIRE_RY = 110; // px, its half-height
export const RETURN_FIRE_SPEED = 300; // px/s the birds fly round at
export const RETURN_FIRE_MAX = 8; // birds drawn at most, however many were kindled

// Bird k of n at time t: where it is and which way it heads (along the ellipse).
export function returnFirebird(k, n, t) {
  const a = orbitAngle(t, RETURN_FIRE_SPEED, RETURN_FIRE_RX, RETURN_FIRE_RY, k, n);
  return {
    x: MID_X + RETURN_FIRE_RX * Math.cos(a), y: RETURN_FIRE_Y + RETURN_FIRE_RY * Math.sin(a),
    heading: Math.atan2(RETURN_FIRE_RY * Math.cos(a), -RETURN_FIRE_RX * Math.sin(a)),
  };
}

export function drawReturnFire(ctx, world, t) {
  const n = Math.min(world.course?.kindled ?? 0, RETURN_FIRE_MAX);
  if (n <= 0 || !lastHoldBroken(world)) return;
  for (let k = 0; k < n; k++) {
    const { x, y, heading } = returnFirebird(k, n, t);
    const lift = 0.5 + 0.5 * Math.sin((t + k / n) * FIRE_FLAP * TAU);
    bird(ctx, x, y, heading, FIRE_SCALE, CREST_STEPS - 1, Math.round(lift * (WING_STEPS - 1)), FIREBIRD);
  }
}
