import { CURTAIN_W } from './patterns.js';
import { hurtBullet } from './course-cut.js';
import { CURTAIN_T } from './trophy.js';
import { powerOn } from './power-end.js';

// The Smudge's trophy (world 22): while the 'curtain' power runs, an ink curtain hangs CURTAIN_AHEAD px above the glider, as wide as the
// Smudge's own (CURTAIN_W) and CURTAIN_H thick, and moves with it. Every enemy bullet that touches it breaks, whatever its hit points: the
// turret's heavy shot and the ash rain too. A break is a cut as a gun shot's is (course-cut.js hurtBullet: the score, the 'cut' event).

export const CURTAIN_AHEAD = 160; // px above the glider's centre
export const CURTAIN_H = 32; // px: how thick the curtain is, enough that no bullet jumps it in a tick

export const curtainY = (ship) => ship.y - CURTAIN_AHEAD;

export function stepCurtain(world) {
  const s = world.ship;
  if (!powerOn(s, CURTAIN_T)) return;
  for (const b of world.bullets) {
    if (b.life <= 0) continue;
    if (Math.abs(b.x - s.x) <= CURTAIN_W / 2 + b.r && Math.abs(b.y - curtainY(s)) <= CURTAIN_H / 2 + b.r) hurtBullet(world, b, Infinity, CURTAIN_T);
  }
}
