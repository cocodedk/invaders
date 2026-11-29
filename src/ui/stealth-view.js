// Stealth and the super in world 22. While ship.stealth runs the real ship is drawn faint (ship-view.js takes STEALTH_ALPHA) and the decoy
// the enemies aim at stands where the ship began, a second glider at DECOY_ALPHA inside a breathing pale ring (one cached glow sprite). While
// ship.super runs the ship sits in a gold glow with SUPER_SPARKS stars orbiting it. All cached sprites, additive, no gradient in a frame.
import { glow, star, addGlow } from './sprites.js';
import { TAU } from '../core/math.js';
import { drawGlider } from './ship-wander.js';
import { ARSENAL, DECOY_ALPHA, SHIMMER_RATE, SUPER_SPARKS, SUPER_R, SUPER_RATE } from './arsenal-kit.js';

const DECOY_RING = 64; // px: the ring's radius at its smallest
const RING_SWELL = 14;

export function drawDecoy(ctx, ship, t) {
  if (!(ship.stealth > 0) || !ship.decoy) return;
  const { x, y } = ship.decoy;
  const swell = RING_SWELL * (0.5 + 0.5 * Math.sin(t * SHIMMER_RATE));
  addGlow(ctx, glow(ARSENAL.shimmer), x, y, DECOY_RING + swell, 0.55);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = DECOY_ALPHA;
  drawGlider(ctx, t, DECOY_ALPHA);
  ctx.restore();
  ctx.globalAlpha = 1;
  if (ship.alive) addGlow(ctx, glow(ARSENAL.shimmer), ship.x, ship.y, DECOY_RING * 0.6 + swell * 0.5, 0.25); // a faint ripple on the real one
}

export function drawSuper(ctx, ship, t) {
  if (!(ship.super > 0) || !ship.alive) return;
  addGlow(ctx, glow(ARSENAL.super), ship.x, ship.y, SUPER_R * 1.5, 0.7);
  const sprite = star(ARSENAL.superRing);
  for (let i = 0; i < SUPER_SPARKS; i++) {
    const a = t * SUPER_RATE + (i * TAU) / SUPER_SPARKS;
    addGlow(ctx, sprite, ship.x + Math.cos(a) * SUPER_R, ship.y + Math.sin(a) * SUPER_R, 16, 0.9);
  }
}
