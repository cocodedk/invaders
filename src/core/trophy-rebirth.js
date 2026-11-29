import { targets, drip } from './damage.js';
import { hurtable, reachOf } from './course-shots.js';
import { hurtGround } from './course-ground.js';
import { inView } from './course-kinds.js';

// The Cinder Phoenix's trophy (world 22): while the 'rebirth' power runs in the slot, the next hit that would cost a life does not (hitShip: no
// life, INVULN s of blinking, the power ends and the reserve takes over; from the reserve it protects nothing). The glider bursts into flame
// instead: stepRebirth, right after the collisions of that tick, hurts every enemy within REBIRTH_R px for REBIRTH_DMG (an air craft, a wreck
// or a boss part by damage.js, a ground object by hurtGround).

export const REBIRTH_R = 320; // px: how far the burst reaches from the glider
export const REBIRTH_DMG = 3; // hp the burst takes off every enemy in reach

const gap = (t, p, w, h) => Math.hypot(Math.max(Math.abs(t.x - p.x) - w / 2, 0), Math.max(Math.abs(t.y - p.y) - h / 2, 0));

export function stepRebirth(world) {
  const s = world.ship;
  if (!s.reborn) return;
  s.reborn = false;
  for (const t of targets(world)) {
    if (inView(t) && (t.part ? gap(t, s, t.w, t.h) : Math.hypot(t.x - s.x, t.y - s.y)) <= REBIRTH_R) drip(world, t, REBIRTH_DMG);
  }
  for (const g of world.course?.ground ?? []) {
    if (!hurtable(g)) continue;
    const r = reachOf(g);
    if (gap(g, s, 2 * r.x, 2 * r.y) <= REBIRTH_R) hurtGround(world, g, REBIRTH_DMG);
  }
}
