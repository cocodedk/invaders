// The sound wave's numbers and its arc (world 22's 'sonic' power; what the arc hurts is sonic-hit.js, which imports the heavy modules,
// while this one imports only kinds.js, so ship-gun.js can take it without a cycle through course-kinds.js): each trigger pull sends one arc up the screen (ship-gun.js shoot), a world.shots entry
// { pattern: 'sonic', hit, ... } that no other shot rule touches (collide.js, boss-hit.js, course-cut.js and course-shots.js skip it). It
// pierces (sonic-hit.js).

import { SONIC } from './kinds.js';

export const SONIC_COOLDOWN = 0.4; // s between two arcs
export const SONIC_W0 = 90; // px: an arc's width as it leaves the muzzle
export const SONIC_W1 = 420; // px: its width at the end of its life
export const SONIC_SPEED = 900; // px/s: it climbs straight up
export const SONIC_DMG = 2; // hp it takes off each air craft, boss part and ground target it crosses
export const SONIC_LIFE = 1.2; // s: from the muzzle to well past the top of the screen
export const SONIC_THICK = 30; // px: how deep the bar is, for what it crosses

export const halfWidth = (frac) => (SONIC_W0 + (SONIC_W1 - SONIC_W0) * frac) / 2;

// A fresh arc, flying up from `at`.
export const sonicArc = (at) => ({ pattern: SONIC, x: at.x, y: at.y, vx: 0, vy: -SONIC_SPEED, r: halfWidth(0), life: SONIC_LIFE, dmg: SONIC_DMG, hit: [] });

