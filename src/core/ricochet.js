import { WIDTH, HEIGHT } from './kinds.js';

// World 22's ricochet: while the 'ricochet' power runs, each trigger pull fires two bolts RICOCHET_DEG either side of straight up
// (ship-gun.js), each with `bounces` and a longer life. A bolt with bounces left that has crossed an edge of the screen is mirrored back
// inside and turned (bounce, as world-step.js steps the shots), one bounce spent per edge; with none left it flies off and is dropped as any shot is.
export const RICOCHET_DEG = 25; // degrees off straight up
export const RICOCHET_DEGS = [-RICOCHET_DEG, RICOCHET_DEG];
export const RICOCHET_BOUNCES = 3;
export const RICOCHET_LIFE = 3; // s: a bolt's life, its bounces counted in

export const ricochetShot = (shot) => Object.assign(shot, { bounces: RICOCHET_BOUNCES, life: RICOCHET_LIFE }); // a gun bolt made a ricochet

const AXES = [['x', 'vx', WIDTH], ['y', 'vy', HEIGHT]]; // the side edges first, then the top and the bottom

export function bounce(b) {
  for (const [p, v, max] of AXES) {
    if (b.bounces <= 0 || (b[p] >= 0 && b[p] <= max)) continue;
    b[p] = b[p] < 0 ? -b[p] : 2 * max - b[p];
    b[v] = -b[v];
    b.bounces--;
  }
}
