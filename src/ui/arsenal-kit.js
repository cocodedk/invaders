// World 22's arsenal on screen: the numbers and colours its view files share (arsenal-view.js draws them all, in a course, under the ship).
// Colours are warm or teal and green, never the violet of what hurts (PAL.violet), and a test keeps their hue away from it.
import { PAL } from './wander-kit.js';

export const FLAME_PARTICLES = 24; // puffs a lit flame draws at most
export const FLAME_RATE = 2.4; // puffs' trips from the muzzle to the cone's end, a second
export const STEALTH_ALPHA = 0.4; // how faint a stealthed ship is drawn
export const DECOY_ALPHA = 0.5; // and the decoy it left behind
export const SHIMMER_RATE = 3; // rad/s the stealth ripple breathes at
export const SUPER_SPARKS = 8; // sparks orbiting the ship while the super runs
export const SUPER_R = 70; // px: their orbit
export const SUPER_RATE = 3.2; // rad/s they turn at
export const RETICLE_R = 34; // px: a lock's ring
export const RETICLE_SPIN = 2; // rad/s
export const SWEEP_ALPHA = 0.1; // the lock column's fill

export const ARSENAL = {
  sonic: '#2fb8a0', sonicCore: '#e4fff6', // the arc: teal with a white core
  flameHot: '#fff0a0', flameMid: '#ffa832', flameCool: '#e8452a', // the cone: white-yellow, orange, red
  missile: '#a8c820', missileFire: '#ffd45a', // the missile's body and its tail
  reticle: '#7fa80f', reticleSweep: '#b6d84a', // the lock ring and the column
  shimmer: '#6fd8d0', // the stealth ripple and the decoy's ring: pale teal
  super: '#ffd45a', superRing: '#ffffff',
  edge: PAL.pencil, // the pencil edge that keeps a sprite readable on parchment
};
