// The sound wave's arcs and the guided missiles (world 22: shots-wander.js leaves both to this file). Each is one cached sprite a shot, no
// gradient and no shadow blur in a frame: the arc is a curved band (curving forward, nose up) stretched to its width, fading as it ages; the
// missile is a slim body with a tail of fire, turned to its flight.
import { cached, rgba } from './sprites.js';
import { TAU, clamp } from '../core/math.js';
import { SONIC_LIFE } from '../core/sonic.js';
import { isArc } from '../core/kinds.js';
import { ARSENAL } from './arsenal-kit.js';

export const ARC_W = 256; // px, the arc sprite
export const ARC_H = 56;
export const MISSILE_SPRITE = [30, 64]; // px: w, h; the missile's tip is HEAD from the top
export const MISSILE_HEAD = 20;
const ARC_BANDS = [[0, 9, ARSENAL.edge, 0.55], [0, 6, ARSENAL.sonic, 0.95], [1, 3, ARSENAL.sonicCore, 1]]; // [row, width, colour, alpha]: the edge, the body, the core

export const arcSprite = () => cached('arsenalArc', ARC_W, ARC_H, (g) => {
  g.lineCap = 'round';
  for (const [row, w, colour, a] of ARC_BANDS) {
    for (const k of [0, 1, 2]) { // three nested bows
      g.strokeStyle = rgba(colour, a / (1 + k * 0.5));
      g.lineWidth = w;
      g.beginPath();
      g.ellipse(ARC_W / 2, ARC_H - 6 + row, ARC_W / 2 - 8 - k * 14, ARC_H - 12 - k * 14, 0, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
    }
  }
});

export const missileSprite = () => cached('arsenalMissile', ...MISSILE_SPRITE, (g, w) => {
  const mid = w / 2;
  g.fillStyle = rgba(ARSENAL.missileFire, 0.85); // the tail
  g.beginPath();
  g.moveTo(mid - 5, MISSILE_HEAD + 18);
  g.lineTo(mid, MISSILE_SPRITE[1] - 2);
  g.lineTo(mid + 5, MISSILE_HEAD + 18);
  g.fill();
  g.fillStyle = ARSENAL.edge; // the body, with its pencil edge
  g.beginPath();
  g.ellipse(mid, MISSILE_HEAD + 10, 7.4, 17, 0, 0, TAU);
  g.fill();
  g.fillStyle = ARSENAL.missile;
  g.beginPath();
  g.ellipse(mid, MISSILE_HEAD + 10, 5.2, 15, 0, 0, TAU);
  g.fill();
  g.fillStyle = ARSENAL.sonicCore;
  g.fillRect(mid - 1.2, MISSILE_HEAD - 2, 2.4, 8);
});

// The arcs and the missiles among shots.
export function drawArsenalShots(ctx, shots) {
  const arc = arcSprite();
  const mis = missileSprite();
  for (const p of shots) {
    if (isArc(p)) {
      const w = p.r * 2;
      ctx.globalAlpha = clamp((p.life / SONIC_LIFE) * 1.6, 0, 1);
      ctx.drawImage(arc, p.x - w / 2, p.y - ARC_H * (w / ARC_W) - ARC_H * 0.2, w, ARC_H * (w / ARC_W) + ARC_H * 0.4);
      ctx.globalAlpha = 1;
    } else if (p.pattern === 'missile') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx) + Math.PI / 2);
      ctx.drawImage(mis, -MISSILE_SPRITE[0] / 2, -MISSILE_HEAD);
      ctx.restore();
    }
  }
}
