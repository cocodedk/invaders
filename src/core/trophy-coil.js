import { ALIEN_R } from './kinds.js';
import { targets, drip } from './damage.js';
import { hurtable, reachOf } from './course-shots.js';
import { hurtGround } from './course-ground.js';
import { inView } from './course-kinds.js';
import { hurtBullet } from './course-cut.js';
import { COIL_T } from './trophy.js';

// The Margin Dragon's trophy (world 22): while the 'coil' power runs, a paper dragon coils round the glider on a ring of RING_R px. Its body
// is COIL_SEGS segments of COIL_SEG_R px, trailing the head round the ring (ship.coilA is the head's angle, ship.biteCool the wait). Every
// enemy bullet a segment touches breaks, whatever its hit points: the turret's heavy shot, the ash rain and a dragon's breath too (a cut, as a
// gun shot's is). The head bites the nearest enemy within BITE_R of it every BITE_COOL s for BITE_DMG, through the paths a shot hurts by (an air
// craft, a wreck or a boss part by damage.js, a ground object by hurtGround). With nothing in reach it waits. The coil ends with the power.

export const RING_R = 110; // px: the ring's radius, from the glider's centre
export const COIL_SEGS = 8; // segments in the body, the head included
export const COIL_SEG_R = 24; // px: each segment's radius
export const COIL_STEP = 0.5; // rad: the angle between two segments
export const COIL_SPIN = 3; // rad/s: how fast the head circles
export const BITE_R = 180; // px: how far from the head it bites
export const BITE_COOL = 0.5; // s between two bites
export const BITE_DMG = 2;

// The segments' centres, the head first.
export const coilSegments = (ship, a = ship.coilA) =>
  Array.from({ length: COIL_SEGS }, (_, i) => ({ x: ship.x + Math.cos(a - i * COIL_STEP) * RING_R, y: ship.y + Math.sin(a - i * COIL_STEP) * RING_R }));

const gap = (t, p, w, h) => Math.hypot(Math.max(Math.abs(t.x - p.x) - w / 2, 0), Math.max(Math.abs(t.y - p.y) - h / 2, 0));

// The nearest thing the head can bite: { t, ground } or null.
function prey(world, head) {
  let best = null;
  let bestD = BITE_R;
  const consider = (t, d, ground) => {
    if (d <= bestD) { best = { t, ground }; bestD = d; }
  };
  for (const t of targets(world)) if (inView(t)) consider(t, t.part ? gap(t, head, t.w, t.h) : Math.hypot(t.x - head.x, t.y - head.y) - ALIEN_R, false);
  for (const g of world.course?.ground ?? []) {
    if (!hurtable(g)) continue;
    const r = reachOf(g);
    consider(g, gap(g, head, 2 * r.x, 2 * r.y), true);
  }
  return best;
}

export function stepCoil(world, dt) {
  const s = world.ship;
  if (!s.alive || s.power?.kind !== COIL_T) {
    s.coilA = 0;
    s.biteCool = 0;
    return;
  }
  s.coilA += COIL_SPIN * dt;
  const segs = coilSegments(s);
  for (const b of world.bullets) {
    if (b.life > 0 && segs.some((p) => Math.hypot(b.x - p.x, b.y - p.y) <= COIL_SEG_R + b.r)) hurtBullet(world, b, Infinity, COIL_T);
  }
  s.biteCool = Math.max(0, s.biteCool - dt);
  if (s.biteCool > 0) return;
  const bite = prey(world, segs[0]);
  if (!bite) return;
  s.biteCool = BITE_COOL;
  if (bite.ground) hurtGround(world, bite.t, BITE_DMG);
  else drip(world, bite.t, BITE_DMG);
}
