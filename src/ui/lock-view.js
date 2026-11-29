// The missiles' lock sweep (world 22, ship.lock = { t, ids }): a faint column over the ship, as wide as the lock's reach, with pencil edges, and
// a turning ring on every target locked so far (lockables names them by the key the lock holds). The ring is one cached sprite; the column is
// two plain fills and two lines, no gradient.
import { cached, rgba } from './sprites.js';
import { TAU } from '../core/math.js';
import { LOCK_HALF_W, lockables } from '../core/missiles.js';
import { ARSENAL, RETICLE_R, RETICLE_SPIN, SWEEP_ALPHA } from './arsenal-kit.js';

const TICKS = 4; // corners on a ring

export const reticleSprite = () => cached('arsenalReticle', RETICLE_R * 2 + 8, RETICLE_R * 2 + 8, (g, w) => {
  g.translate(w / 2, w / 2);
  for (const [colour, width] of [[ARSENAL.edge, 6], [ARSENAL.reticle, 3.4]]) {
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, 0, RETICLE_R - 6, 0, TAU);
    g.stroke();
    for (let i = 0; i < TICKS; i++) {
      const a = (i * TAU) / TICKS;
      g.beginPath();
      g.moveTo(Math.cos(a) * (RETICLE_R - 12), Math.sin(a) * (RETICLE_R - 12));
      g.lineTo(Math.cos(a) * RETICLE_R, Math.sin(a) * RETICLE_R);
      g.stroke();
    }
  }
});

export function drawLock(ctx, world, t) {
  const s = world.ship;
  if (!s.lock || !s.alive) return;
  ctx.fillStyle = rgba(ARSENAL.reticleSweep, SWEEP_ALPHA);
  ctx.fillRect(s.x - LOCK_HALF_W, 0, LOCK_HALF_W * 2, s.y);
  ctx.strokeStyle = rgba(ARSENAL.reticle, 0.6);
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(s.x - LOCK_HALF_W, 0);
  ctx.lineTo(s.x - LOCK_HALF_W, s.y);
  ctx.moveTo(s.x + LOCK_HALF_W, 0);
  ctx.lineTo(s.x + LOCK_HALF_W, s.y);
  ctx.stroke();
  ctx.setLineDash([]);
  if (!s.lock.ids.length) return;
  const sprite = reticleSprite();
  const side = sprite.width;
  for (const target of lockables(world)) {
    if (!s.lock.ids.includes(target.key)) continue;
    ctx.save();
    ctx.translate(target.x, target.y);
    ctx.rotate(t * RETICLE_SPIN);
    ctx.drawImage(sprite, -side / 2, -side / 2);
    ctx.restore();
  }
}
