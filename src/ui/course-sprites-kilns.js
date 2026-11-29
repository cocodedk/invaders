// Leg 6's things on the ground and its night (world 22, the Kiln Downs at firefly night), drawn plain like the rest and baked once (cached):
//   the night   one cached sprite the size of the screen: a warm indigo wash over the whole land with a faint gold cast under it, a little thicker toward the
//               edges, drawn under every threat; a soft gold glow rides under the glider (its lantern) and lightens the wash round it;
//               a few firefly motes drift over it, each a cached gold glow placed from its index, the scroll and t (a pure function, no dice)
//   the stack   a brick chimney, a box w x h like a pillar, its dark mouth at the top; the mouth glows live as plumeOf says (the warning), and a lit
//               plume is a hot gold flare, with the plume's dotted reach drawn as one cached ring
//   the mouth   the Great Kiln's gate: a round brick dome with its mouth, glowing while the hold stands (awake), cold grey brick after
// The mouth is a round object inside GROUND_R (course-sprites.js round). No path, no gradient and no shadow blur a frame.
import { cached, glow, addGlow, hash, W, H, rgba } from './sprites.js';
import { TAU } from '../core/math.js';
import { PLUME_R } from '../core/course-stack.js';
import { GROUND_R } from '../core/course-ground.js';
import { PAL } from './wander-kit.js';
import { round, PILLAR_PAD, SHADOW_DX, SHADOW_DY } from './course-sprites.js';

export const NIGHT_ALPHA = 0.56; // the indigo's strength at the screen's corners
export const NIGHT_CENTRE = 0.42; // and in the middle: the whole land is washed, so it reads as night
export const NIGHT_MIN_WASH = 0.35; // the least the wash may be anywhere, and the most (never gloomy), pinned by the test
export const NIGHT_MAX_WASH = 0.65;
export const NIGHT_MIN_CHROMA = 60; // blue over green by at least this much: a colour, not a grey
export const NIGHT_CAST = 0.2; // the gold cast under the indigo
export const GLIDER_GLOW_R = 170; // px: the soft gold glow under the glider
export const GLIDER_GLOW_ALPHA = 0.3;
export const FIREFLIES = 14; // motes on the screen
export const FIREFLY_R = 16; // px: a mote's glow
export const FIREFLY_RATE = 0.9; // rad/s: how fast one wanders on its circle
export const FIREFLY_WANDER = 40; // px: how far
export const FIREFLY_BLINK = 2.2; // rad/s of the blink
export const FIREFLY_DRIFT = 0.25; // how much of the scroll a mote follows (it floats over the land)
export const MOUTH_GLOW_R = 70; // px: a stack's mouth at its fullest warning
export const FLARE_R = 140; // px: a lit plume's flare
export const FLARE_ALPHA = 0.8;
export const RING_DASH = [3, 12]; // px drawn, px gap: the dotted reach
const SHADOW = 'rgba(40,40,50,0.18)';
const MOUTH_H = 16; // px: the dark mouth on a stack's top
const RING_PAD = 4;

export function paintNight(g) {
  const [cx, cy] = [W / 2, H / 2];
  g.fillStyle = rgba(PAL.lamp, NIGHT_CAST);
  g.fillRect(0, 0, W, H);
  const grad = g.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(cx, cy));
  grad.addColorStop(0, rgba(PAL.night, NIGHT_CENTRE));
  grad.addColorStop(1, rgba(PAL.night, NIGHT_ALPHA));
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
}

export const nightSprite = () => cached('kilnNight', W, H, paintNight);

// The motes, as [x, y, alpha] from the mote's index, the scroll and the time; the screen's own, so they hang over it as the land slides.
export function fireflies(dist, t) {
  const out = [];
  for (let i = 0; i < FIREFLIES; i++) {
    const [hx, hy, hp] = [hash(i * 3 + 1), hash(i * 3 + 2), hash(i * 3 + 3)];
    const a = t * FIREFLY_RATE + hp * TAU;
    const y = (hy * H + dist * FIREFLY_DRIFT) % H;
    out.push([hx * W + Math.cos(a) * FIREFLY_WANDER, y + Math.sin(a * 1.3) * FIREFLY_WANDER, 0.5 + 0.5 * Math.sin(t * FIREFLY_BLINK + hp * TAU)]);
  }
  return out;
}

export function drawNight(ctx, course, t, ship) {
  ctx.drawImage(nightSprite(), 0, 0);
  if (ship?.alive) addGlow(ctx, glow(PAL.lamp), ship.x, ship.y, GLIDER_GLOW_R, GLIDER_GLOW_ALPHA);
  for (const [x, y, a] of fireflies(course.dist, t)) addGlow(ctx, glow(PAL.fireflyGold), x, y, FIREFLY_R, a);
}

// A stack w x h: the box exactly that, in a sprite that holds its outline and shadow, laid like a pillar; brick courses and a dark mouth on top.
export const stackSprite = (w, h, standing = true) => cached(`kilnStack${w}x${h}${standing ? '' : 'Broken'}`, w + 2 * PILLAR_PAD + SHADOW_DX, h + 2 * PILLAR_PAD + SHADOW_DY, (g) => {
  g.translate(PILLAR_PAD + w / 2, PILLAR_PAD + h / 2);
  g.fillStyle = SHADOW;
  g.fillRect(-w / 2 + SHADOW_DX, -h / 2 + SHADOW_DY, w, h);
  g.fillStyle = standing ? PAL.brick : PAL.stoneLight;
  g.fillRect(-w / 2, -h / 2, w, h);
  g.strokeStyle = PAL.brickDark;
  g.lineWidth = 2;
  g.strokeRect(-w / 2, -h / 2, w, h);
  g.beginPath();
  for (let y = -h / 2 + MOUTH_H; y < h / 2; y += MOUTH_H) {
    g.moveTo(-w / 2, y);
    g.lineTo(w / 2, y);
  }
  g.stroke();
  g.fillStyle = standing ? PAL.brickDark : PAL.stoneDark;
  g.fillRect(-w / 2 + 8, -h / 2 + 4, w - 16, MOUTH_H);
});

// The dotted ring of the plume's reach, centred in its sprite: PLUME_R, as plumeOf's r is tested.
export const reachSprite = () => cached('kilnReach', 2 * (PLUME_R + RING_PAD), 2 * (PLUME_R + RING_PAD), (g) => {
  g.setLineDash(RING_DASH);
  g.strokeStyle = rgba(PAL.brickDark, 0.55);
  g.lineWidth = 2;
  g.beginPath();
  g.arc(PLUME_R + RING_PAD, PLUME_R + RING_PAD, PLUME_R, 0, TAU);
  g.stroke();
});

// A stack in its own frame (the context at its centre): the box, then the mouth's glow and the reach as the plume (plumeOf's { glow, lit, r }) says.
export function drawStack(ctx, g, plume) {
  const { w, h } = g;
  const up = g.hp > 0;
  const sprite = stackSprite(w, h, up);
  ctx.drawImage(sprite, -PILLAR_PAD - w / 2, -PILLAR_PAD - h / 2);
  if (!up) return;
  if (plume.r > 0) ctx.drawImage(reachSprite(), -PLUME_R - RING_PAD, -h / 2 - PLUME_R - RING_PAD);
  if (plume.glow > 0) addGlow(ctx, glow(PAL.lamp), 0, -h / 2, MOUTH_GLOW_R * plume.glow, plume.glow);
  if (plume.lit) addGlow(ctx, glow(PAL.flame), 0, -h / 2, FLARE_R, FLARE_ALPHA);
}

// The Great Kiln's mouth, a round gate: a brick dome with an arched mouth, lit gold while the hold stands, a cold grey after.
export const kilnMouthSprite = (awake) => round(awake ? 'kilnMouthAwake' : 'kilnMouthAsleep', (g) => {
  g.fillStyle = SHADOW;
  g.beginPath();
  g.arc(SHADOW_DX, SHADOW_DY, GROUND_R * 0.9, 0, TAU);
  g.fill();
  g.fillStyle = awake ? PAL.brick : PAL.stone;
  g.strokeStyle = awake ? PAL.brickDark : PAL.stoneDark;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, GROUND_R * 0.9, 0, TAU);
  g.fill();
  g.stroke();
  g.fillStyle = awake ? PAL.lamp : PAL.stoneDark;
  g.beginPath();
  g.arc(0, GROUND_R * 0.15, GROUND_R * 0.45, Math.PI, 0);
  g.lineTo(GROUND_R * 0.45, GROUND_R * 0.45);
  g.lineTo(-GROUND_R * 0.45, GROUND_R * 0.45);
  g.closePath();
  g.fill();
  g.stroke();
});
