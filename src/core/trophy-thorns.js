import { ALIEN_R, EPS } from './kinds.js';
import { targets, drip } from './damage.js';
import { hurtable, reachOf } from './course-shots.js';
import { hurtGround } from './course-ground.js';
import { inView } from './course-kinds.js';
import { THORNS_T } from './trophy.js';

// A thorn hedge's trophy (world 22): while the 'thorns' power runs, a ring of brambles THORNS_R px round the glider hurts every enemy body it
// touches at THORNS_DPS a second, through the paths a shot hurts by: damage.js drip for an air craft, a wreck or a boss part (so a part that
// takes no damage takes none), the same burn for a ground object that stands. A body touches the ring when its edge is within THORNS_R.

export const THORNS_R = 120; // px: the ring's radius, from the glider's centre
export const THORNS_DPS = 6; // damage a second to each body it touches

const near = (t, s, reach) => Math.hypot(t.x - s.x, t.y - s.y) <= THORNS_R + reach;
// How far a part or a ground box reaches from its centre toward the glider: its half diagonal is the safe bound, the box's own edge is tested.
function boxNear(t, s, w, h) {
  const dx = Math.max(Math.abs(t.x - s.x) - w / 2, 0);
  const dy = Math.max(Math.abs(t.y - s.y) - h / 2, 0);
  return dx * dx + dy * dy <= THORNS_R ** 2;
}

export function stepThorns(world, dt) {
  const s = world.ship;
  if (!s.alive || s.power?.kind !== THORNS_T) return;
  for (const t of targets(world)) {
    if (!inView(t)) continue;
    if (t.part ? boxNear(t, s, t.w, t.h) : near(t, s, ALIEN_R)) drip(world, t, THORNS_DPS * dt);
  }
  for (const g of world.course?.ground ?? []) {
    if (!hurtable(g)) continue;
    const r = reachOf(g);
    if (!boxNear(g, s, 2 * r.x, 2 * r.y)) continue;
    g.burn = (g.burn ?? 0) + THORNS_DPS * dt;
    while (g.burn >= 1 - EPS && g.hp > 0) {
      g.burn -= 1;
      hurtGround(world, g, 1);
    }
  }
}
