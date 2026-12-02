// The flame thrower's cone (world 22, ship.flame on this tick): up to FLAME_PARTICLES puffs, each a cached glow sprite, running from the muzzle
// to the cone's end, swelling and cooling from white-yellow through orange to red as they go, additive. Where each puff is comes from t and
// its index alone (no random numbers), so it needs no state. The cone's edge is two pencil lines so the fire reads on bare parchment too.
import { glow, addGlow, rgba } from './sprites.js';
import { lerp } from '../core/math.js';
import { MUZZLE } from '../core/ship.js';
import { FLAME_RANGE, FLAME_HALF, AFTERBURN_SECS } from '../core/flame.js';
import { ARSENAL, FLAME_PARTICLES, FLAME_RATE } from './arsenal-kit.js';

const PUFF_R0 = 16; // px: a puff's radius at the muzzle
const PUFF_R1 = 100; // and at the cone's end
const STAGES = [ARSENAL.flameHot, ARSENAL.flameMid, ARSENAL.flameCool]; // colour by how far a puff has run
const SPREAD = 0.8; // the share of the cone's width the puffs wander in
const GOLDEN = 0.618; // spreads the puffs' sideways places evenly
const BURN_TONGUES = 3; // flames licking up from a target that burns on
const BURN_R = 26; // px: a tongue's radius
const BURN_RISE = 22; // px a tongue climbs before it starts again
const BURN_RATE = 3; // trips a tongue makes a second

export function drawFlame(ctx, ship, t) {
  if (!ship.flame || !ship.alive) return;
  const x = ship.x;
  const y = ship.y - MUZZLE;
  const reach = Math.tan(FLAME_HALF) * FLAME_RANGE;
  ctx.strokeStyle = rgba(ARSENAL.edge, 0.35);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x - reach, y - FLAME_RANGE);
  ctx.moveTo(x + 6, y);
  ctx.lineTo(x + reach, y - FLAME_RANGE);
  ctx.stroke();
  for (let i = 0; i < FLAME_PARTICLES; i++) {
    const run = (t * FLAME_RATE + (i * GOLDEN) % 1) % 1; // 0 at the muzzle, 1 at the end
    const side = (((i * GOLDEN * 3.7) % 1) * 2 - 1) * SPREAD;
    const r = lerp(PUFF_R0, PUFF_R1, run);
    const stage = STAGES[Math.min(STAGES.length - 1, Math.floor(run * STAGES.length))];
    addGlow(ctx, glow(stage), x + side * reach * run, y - FLAME_RANGE * run, r, 0.95 * (1 - run * 0.55));
  }
}

// Whatever the flame touched burns on (t.burning, flame.js): a few tongues of fire licking up from it, fading as its burning runs out. Where
// each is comes from t and its index alone, as the puffs do.
export function drawBurning(ctx, world, t) {
  const ground = world.course?.ground ?? [];
  for (const list of [world.aliens, ground]) {
    for (const o of list) {
      if (!(o.burning > 0) || o.hp <= 0) continue;
      const k = o.burning / AFTERBURN_SECS;
      for (let i = 0; i < BURN_TONGUES; i++) {
        const run = (t * BURN_RATE + i / BURN_TONGUES) % 1;
        const stage = STAGES[Math.min(STAGES.length - 1, Math.floor(run * STAGES.length))];
        addGlow(ctx, glow(stage), o.x + (i - 1) * BURN_R * 0.6, o.y - run * BURN_RISE, BURN_R * (1 - run * 0.4), k * (1 - run * 0.6));
      }
    }
  }
}
