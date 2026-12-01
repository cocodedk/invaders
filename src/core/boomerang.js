import { dist2, angleTo } from './math.js';
import { bolt, SHIP_R } from './ship.js';
import { EPS } from './kinds.js';

// World 22's boomerang: while the 'boomerang' power runs, each trigger pull (at BOOMERANG_COOLDOWN, ship-gun.js) throws one spinning blade
// straight up. It pierces as the trident does (`trident`, `pierced`: collide.js, course-shots.js, boss-hit.js hurt each thing once), flies
// out for BOOMERANG_OUT s, or until it reaches the top of the screen (so a throw from high up is not lost off it), then turns (`back`, its `pierced` cleared, so it can hurt each thing again on the way home) and flies at the
// glider wherever it is, and is spent when it reaches it, or at the end of its life. `boom` is the seconds it has flown (the view spins it
// by that). Its fields are flat, so it clones and hashes as a shot does.
export const BOOMERANG_COOLDOWN = 0.5; // s between two throws
export const BOOMERANG_SPEED = 900; // px/s
export const BOOMERANG_OUT = 0.45; // s out before it turns
export const BOOMERANG_LIFE = 3; // s
export const BOOMERANG_R = 22; // px: the blade's reach
export const BOOMERANG_DMG = 2;

export const isBoomerang = (s) => s.boom !== undefined;
export const boomerangShot = (at) => ({ ...bolt(at.x, at.y, 0, -BOOMERANG_SPEED), r: BOOMERANG_R, dmg: BOOMERANG_DMG, life: BOOMERANG_LIFE, trident: true, pierced: [], boom: 0, back: false });

// One tick, after the ship has moved: every blade's clock, its turn, its flight home and its catch.
export function stepBoomerangs(world, dt) {
  const ship = world.ship;
  for (const s of world.shots) {
    if (!isBoomerang(s) || s.life <= 0) continue;
    s.boom += dt;
    if (!s.back && (s.boom >= BOOMERANG_OUT - EPS || s.y <= 0)) {
      s.back = true;
      s.pierced = [];
    }
    if (!s.back) continue;
    if (dist2(s, ship) <= (BOOMERANG_R + SHIP_R) ** 2) { // computed here: SHIP_R comes through the ship.js <-> ship-gun.js cycle, not ready at load
      s.life = 0;
      continue;
    }
    const a = angleTo(s, ship);
    s.vx = Math.cos(a) * BOOMERANG_SPEED;
    s.vy = Math.sin(a) * BOOMERANG_SPEED;
  }
}
