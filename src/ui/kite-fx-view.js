// A freed kite (fx kind 'kite', world 22 Leg 4): a solid diamond in the paint's colour with a dark outline and a cross-spar, turning gently.
// Opaque and plain (no glow), so it reads on parchment; it never squashes thin, so it stays visible as it turns.
import { GRAPHITE } from '../fx/react-road.js';

export const KITE_FADE = 2; // it stays fully solid until its life is under 1 / KITE_FADE
export const KITE_WIDTH = 0.7; // its width as a share of its height
export const KITE_TURN = 3; // radians a second it sways
export const KITE_SWAY = 0.35; // radians it sways either way

export function drawKite(ctx, p) {
  const [h, w] = [p.size, p.size * KITE_WIDTH];
  ctx.save();
  ctx.globalAlpha = Math.min(1, (p.life / p.max) * KITE_FADE);
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin((p.max - p.life) * KITE_TURN) * KITE_SWAY);
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.lineTo(w, -h * 0.2);
  ctx.lineTo(0, h);
  ctx.lineTo(-w, -h * 0.2);
  ctx.closePath();
  ctx.fillStyle = p.color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = GRAPHITE;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.lineTo(0, h);
  ctx.moveTo(-w, -h * 0.2);
  ctx.lineTo(w, -h * 0.2);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}
