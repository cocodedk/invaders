// World 22, Leg 5: the dragons the player called come back. When the last hold has broken (lastHoldBroken, a pure read of the world), each of the
// course.called dragons circles overhead in colour through the flood and the run-out: the ally's own drawing (course-ally-view.js) fed parts on an
// ellipse above the glider, the dragons on circles of their own (each smaller than the last, flying round in turn). UI only, art only: nothing here writes the world.
import { DRAGON_N, DRAGON_GAP } from '../core/course-dragon.js';
import { lastHoldBroken } from '../core/course-hold.js';
import { MID_X } from '../core/kinds.js';
import { TAU } from '../core/math.js';
import { drawAlly, FLOOD_SECS, FLOOD_FADE } from './course-ally-view.js';

export const RETURN_Y = 330; // screen y of the circle's middle: well above the glider's lane
export const RETURN_RX = 640; // px, the circle's half-width
export const RETURN_RY = 170; // px, its half-height
export const RETURN_SHRINK = 0.3; // each further dragon flies a circle this much smaller (a share of the first's), so they cross rather than run on end
export const RETURN_SPEED = 330; // px/s the head flies round at
const WHOLE = FLOOD_SECS + FLOOD_FADE + 1; // an age at which every part is in colour and the head has settled

// The angle on a return circle (an ellipse of half sizes rx, ry) of bird or dragon k of n at time t, flying round at speed px/s: the one angle both returns share.
export const orbitAngle = (t, speed, rx, ry, k, n) => t * (speed / ((rx + ry) / 2)) + (k * TAU) / n;

// Where dragon k of n has its parts at time t: the head ahead, part i DRAGON_GAP s behind the one before it along the ellipse.
export function returnParts(k, n, t) {
  return Array.from({ length: DRAGON_N }, (_, i) => {
    const a = orbitAngle(t - i * DRAGON_GAP, RETURN_SPEED, RETURN_RX, RETURN_RY, k, n);
    const s = Math.max(RETURN_SHRINK, 1 - k * RETURN_SHRINK); // a ring never shrinks away: a fourth dragon shares the third's
    return { x: MID_X + s * RETURN_RX * Math.cos(a), y: RETURN_Y + s * RETURN_RY * Math.sin(a) };
  });
}

export function drawReturn(ctx, world, t) {
  const n = world.course?.called ?? 0;
  if (n <= 0 || !lastHoldBroken(world)) return;
  for (let k = 0; k < n; k++) drawAlly(ctx, { t: WHOLE, parts: returnParts(k, n, t) }, t);
}
