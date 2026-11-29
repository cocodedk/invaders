import { rand } from './rng.js';
import { angleTo, TAU } from './math.js';
import { LASER_WARN, LASER_BEAM } from './patterns-2.js';

export { stepBullet, laserSegment, laserHits, LASER_WARN, LASER_BEAM } from './patterns-2.js';

// The enemy bullet library. emitPattern(pattern, from, target, p, rng) returns fresh bullets
//   { pattern, x, y, vx, vy, r, life, warn?, turn? }
// fired from `from` (an alien) with `target` (the ship) as the aim. p = { speed, count?, spread? }:
// speed in px/s (scaled(d).bulletSpeed), count the number of bullets, spread the fan's total width
// in radians or the rain's width in px. `rng` is the core { s } state (world.rng); only the
// patterns that scatter draw from it. Every bullet has a bright core and a dark rim, r is both.

export const BULLET_LIFE = 6; // s; long enough to cross the screen at the slowest speed, short enough to be culled
const HOMING_TURN = Math.PI / 3; // 60 degrees a second
const HOMING_LIFE = 4;
export const RAIN_R = 7; // px: a rain shot's radius
export const LASER_R = 9; // half of the 18 px beam
export const BULLET_R = 8; // px: the plain enemy bullet's radius (aimed, fan, ring, spiral)
export const HEAVY_R = 16; // px: big next to the small bullets, so it reads as heavy
export const HEAVY_SPEED = 0.5; // x the pattern speed: slow
export const HEAVY_LIFE = 10; // s: slow, so long a life that it can cross the whole screen
export const CURTAIN_W = 480; // px: the width of the Smudge's curtain (world 22), outermost bullet centre to outermost
export const CURTAIN_GAP = 20; // px between two bullet centres: under SHIP_R + BULLET_R, so one bullet cut is no way through and two side by side are
export const CURTAIN_N = Math.floor(CURTAIN_W / CURTAIN_GAP) + 1; // bullets in a curtain
export const CURTAIN_SPEED = 0.5; // x the pattern speed: slow
export const CURTAIN_LIFE = 9; // s: slow, so long a life that it can cross the whole screen from where it hangs

function shot(pattern, from, angle, speed, r, life) {
  return { pattern, x: from.x, y: from.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r, life };
}

const countOf = (p, fallback) => Math.max(1, Math.floor(p.count ?? fallback));
const each = (n, make) => Array.from({ length: n }, (_, i) => make(i));

const EMIT = {
  aimed: (from, target, p) => [shot('aimed', from, angleTo(from, target), p.speed, BULLET_R, BULLET_LIFE)],

  // count bullets across `spread` radians, centred on the aim; one bullet is just an aimed shot.
  fan: (from, target, p) => {
    const n = countOf(p, 5);
    const spread = p.spread ?? 0.8;
    const aim = angleTo(from, target);
    return each(n, (i) => shot('fan', from, n > 1 ? aim + (i / (n - 1) - 0.5) * spread : aim, p.speed, BULLET_R, BULLET_LIFE));
  },

  // count bullets evenly round the circle, the whole ring turned by a random fraction of one gap.
  ring: (from, target, p, rng) => {
    const n = countOf(p, 12);
    const base = rand(rng) * (TAU / n);
    return each(n, (i) => shot('ring', from, base + (i * TAU) / n, p.speed, BULLET_R, BULLET_LIFE));
  },

  // One burst whose angle and speed both climb along the list, so it winds outward like a pinwheel.
  spiral: (from, target, p, rng) => {
    const n = countOf(p, 14);
    const base = rand(rng) * TAU;
    return each(n, (i) =>
      shot('spiral', from, base + (i * TAU) / n, p.speed * (0.55 + (0.45 * i) / Math.max(n - 1, 1)), BULLET_R, BULLET_LIFE));
  },

  // Straight down from a scatter of x around the emitter, each at a slightly different speed.
  rain: (from, target, p, rng) => {
    const spread = p.spread ?? 360;
    return each(countOf(p, 5), () => {
      const x = from.x + (rand(rng) - 0.5) * spread;
      return { pattern: 'rain', x, y: from.y, vx: 0, vy: p.speed * (0.85 + 0.3 * rand(rng)), r: RAIN_R, life: BULLET_LIFE };
    });
  },

  // A warning line that does not move: vx, vy hold the unit aim, fixed now. See laserHits.
  laser: (from, target) => {
    const aim = angleTo(from, target);
    return [{
      pattern: 'laser', x: from.x, y: from.y, vx: Math.cos(aim), vy: Math.sin(aim),
      r: LASER_R, life: LASER_WARN + LASER_BEAM, warn: LASER_WARN,
    }];
  },

  // Slow, and turns toward the ship at up to 60 degrees a second (stepBullet) for 4 s.
  homing: (from, target, p) => {
    const b = shot('homing', from, angleTo(from, target), p.speed * 0.7, 10, HOMING_LIFE);
    b.turn = HOMING_TURN;
    return [b];
  },

  // The heavy shot (world 22 only: a course's turrets fire it, and it takes several hits to break, course-cut.js): one aimed
  // bullet, big and slow. It needs no rng.
  heavy: (from, target, p) => [shot('heavy', from, angleTo(from, target), p.speed * HEAVY_SPEED, HEAVY_R, HEAVY_LIFE)],

  // The Smudge's curtain (world 22 only, course-air.js hang): a straight row of CURTAIN_N small slow bullets, CURTAIN_GAP apart and centred on the
  // emitter, all falling straight down. Small shots like the plain ones (one hit point, course-cut.js), so the gun can shoot a hole in one, and
  // one line stroke covers one (CURTAIN_W is at most LINE_INK). It needs no rng and does not aim.
  curtain: (from, target, p) =>
    each(CURTAIN_N, (i) => ({
      pattern: 'curtain', x: from.x + (i - (CURTAIN_N - 1) / 2) * CURTAIN_GAP, y: from.y, vx: 0, vy: p.speed * CURTAIN_SPEED, r: BULLET_R, life: CURTAIN_LIFE,
    })),

  // One big slow star: 0.6x speed, radius 18, so long a life that it can cross the whole screen.
  shuriken: (from, target, p) => [shot('shuriken', from, angleTo(from, target), p.speed * 0.6, 18, 10)],
};

export function emitPattern(pattern, from, target, p, rng) {
  const emit = EMIT[pattern];
  if (!emit) throw new Error(`unknown pattern: ${pattern}`);
  return emit(from, target, p, rng);
}
