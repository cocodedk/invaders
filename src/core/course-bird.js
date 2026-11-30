import { MID_X } from './kinds.js';
import { ROLE } from './levels-2.js';
import { SHOT_SECS } from './course-kinds.js';
import { pathCraft } from './course-flock.js';

// The Thirty-Feather Bird (world 22, Leg 7), the finale of the Last Page: a hold with `elder: 'bird'` and no gates (`targets: []`) brings it on the
// tick the scroll stops, and the hold breaks when its body falls (course-hold.js). Its parts sit in world.aliens with the path 'bird', each carrying
// `elder: true` and its place `i` in the group (the body i = 0). It circles BIRD_ORBIT, over the band.

export const BIRD_ORBIT_Y = 380; // px: the screen row the bird circles round, over the band and below the HUD
export const BIRD_ORBIT = { x: MID_X, y: BIRD_ORBIT_Y };
export const FEATHERS = 30; // feathers on the bird: one falls each time the body loses BIRD_HP / FEATHERS
export const BIRD_HP_SECS = 40; // s of steady fire that fell the bird
export const BIRD_HP = FEATHERS * Math.round(BIRD_HP_SECS / SHOT_SECS / FEATHERS); // hp of the body: a whole number of feathers

export const isBirdHold = (e) => e.elder === 'bird';

// The bird of the hold, on the tick the scroll stops: its body on the orbit.
export function spawnBird(world) {
  pathCraft(world, world.nextId, 0, { role: ROLE.a, path: 'bird', pos: { ...BIRD_ORBIT }, hp: BIRD_HP, t: 0, x0: BIRD_ORBIT.x, pattern: 'rain' }, { elder: true });
}

// One tick of the bird (`all`, its parts of world.aliens), `dt` being the enemy time: for now its body stands still on the orbit.
export function stepBird(world, all, dt) {}
