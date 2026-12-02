// World 22, Leg 7: the Thirty-Feather Bird's eyes glow (course-bird-view.js draws them over the head): the cached violet glow, drawn 'lighter' over each
// eye, faint while it glides and flaring to full as the wind-up before a fan peaks, so the bird is seen to gather itself before it fires. Fading out as
// the reveal's gold comes in. Art only.
import { glow } from './sprites.js';
import { PAL } from './wander-kit.js';
import { EYE } from './course-sprites-bird-body.js';

export const EYE_GLOW = { rest: 0.35, r: 9, rWind: 18 }; // its alpha at rest (1 at the wind-up's top), and its radius in px at rest and at the top

// The eyes of the figure f (course-bird-view.js drawFigure's: its head's place, unit, scale, gold), at wind-up k (0 at rest to 1).
export function drawEyes(ctx, f, k) {
  const head = f.parts[1];
  const alpha = (EYE_GLOW.rest + (1 - EYE_GLOW.rest) * k) * (1 - f.gold);
  if (!head || alpha <= 0) return;
  const r = (EYE_GLOW.r + (EYE_GLOW.rWind - EYE_GLOW.r) * k) * f.scale;
  const img = glow(PAL.violet);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  for (const s of [-1, 1]) {
    const o = f.unit({ x: s * EYE.dx, y: EYE.dy });
    ctx.drawImage(img, head.x + o.x - r, head.y + o.y - r, 2 * r, 2 * r);
  }
  ctx.restore();
}
