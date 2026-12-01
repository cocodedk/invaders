import { WIDTH, HEIGHT } from './kinds.js';

// World 22's ricochet: while the 'ricochet' power runs, each trigger pull fires two bolts RICOCHET_DEG either side of straight up
// (ship-gun.js), each with `bounces` and a longer life. A bolt with bounces left that has crossed an edge of the screen is mirrored back
// inside and turned (bounce, as world-step.js steps the shots), one bounce spent per edge; with none left it flies off and is dropped as any shot is.
export const RICOCHET_DEG = 25; // degrees off straight up
export const RICOCHET_DEGS = [-RICOCHET_DEG, RICOCHET_DEG];
export const RICOCHET_BOUNCES = 3;
export const RICOCHET_LIFE = 3; // s: a bolt's life, its bounces counted in

export const ricochetShot = (shot) => Object.assign(shot, { bounces: RICOCHET_BOUNCES, life: RICOCHET_LIFE }); // a gun bolt made a ricochet

export function bounce(b) {
  if (b.x < 0 || b.x > WIDTH) {
    b.x = b.x < 0 ? -b.x : 2 * WIDTH - b.x;
    b.vx = -b.vx;
    b.bounces--;
  }
  if (b.bounces > 0 && (b.y < 0 || b.y > HEIGHT)) {
    b.y = b.y < 0 ? -b.y : 2 * HEIGHT - b.y;
    b.vy = -b.vy;
    b.bounces--;
  }
}
