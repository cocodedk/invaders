// World 22, Leg 5: a called dragon drawn (aliens/index.js hands course.ally here). UI only, art only: nothing here writes the world. The ally is the
// dragon's own cached sprites (course-sprites-dragon.js) with colour flooding down them from the head to the tail: each part is grey paper until the
// front reaches it (FLOOD_STEP s a part, FLOOD_FADE s to take the colour), then harbour vermilion and lamp gold in turn down the body. At the call the
// head rears (larger, jaws wide, settling over REAR_SECS); it follows with its whiskers and fins fluttering; when its time is up it climbs away freed,
// in colour, drawn the same. Tinted sprites are baked once (cached) from the grey ones with 'source-atop': no gradient and no shadow blur a frame.
import { DRAGON_N } from '../core/course-dragon.js';
import { PAL } from './wander-kit.js';
import { cached } from './sprites.js';
import { DRAGON_SIZE, JAW_STEPS, partKind, headSprite, bodySprite } from './course-sprites-dragon.js';
import { whiskers, fins, TAPER, RIBBON, FLUTTER, FLUTTER_RATE } from './course-dragon-view.js';

export const ALLY_COLOURS = [PAL.vermilion, PAL.gold]; // harbour vermilion, lamp gold: part i takes colour i % 2
export const TINT_ALPHA = 0.62; // how strongly the colour covers the paper (the pencil still shows through)
export const FLOOD_STEP = 0.15; // s between the front reaching one part and the next
export const FLOOD_FADE = 0.4; // s a part takes to turn from paper to colour
export const FLOOD_SECS = (DRAGON_N - 1) * FLOOD_STEP; // s the front takes to run a young dragon's length
export const REAR_SECS = 0.6; // s the head takes to settle after the call
export const REAR_SCALE = 1.35; // how much larger the head is at the call

const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const floodOf = (i, t) => clamp01((t - i * FLOOD_STEP) / FLOOD_FADE); // 0 paper, 1 colour
export const tintOf = (i) => ALLY_COLOURS[i % ALLY_COLOURS.length];
export const rearOf = (t) => 1 + (REAR_SCALE - 1) * clamp01(1 - t / REAR_SECS);

// The heading of part i of `parts`: from the part behind it to the one before it (the ends use their one neighbour).
export function headingOf(parts, i) {
  const [front, back] = [parts[Math.max(0, i - 1)], parts[Math.min(parts.length - 1, i + 1)]];
  return Math.atan2(front.y - back.y, front.x - back.x);
}

const tinted = (key, base, colour) => cached(`ally-${key}-${colour}`, DRAGON_SIZE, DRAGON_SIZE, (g) => {
  g.drawImage(base, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = TINT_ALPHA;
  g.fillStyle = colour;
  g.fillRect(0, 0, DRAGON_SIZE, DRAGON_SIZE);
});
const spriteOf = (kind, step, colour) => (kind === 'head' ? tinted(`head${step}`, headSprite(step), colour) : tinted(kind, bodySprite(kind), colour));
const greyOf = (kind, step) => (kind === 'head' ? headSprite(step) : bodySprite(kind));

function ribbon(ctx, parts, t) { // colour joining each part to the next, up to the front of the flood
  const reached = parts.filter((p, i) => floodOf(i, t) > 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = 1;
  for (let i = 1; i < reached.length; i++) {
    const [p, q] = [reached[i - 1], reached[i]];
    for (const [colour, width] of [[PAL.kiteLine, RIBBON.width + 2 * RIBBON.edge], [tintOf(i), RIBBON.width]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
  }
}

function drawPart(ctx, ally, i, t) {
  const { parts } = ally;
  const kind = partKind({ i, elder: parts.length > DRAGON_N });
  const rear = i === 0 ? rearOf(ally.t) : 1;
  const step = i === 0 && rear > 1 ? JAW_STEPS - 1 : 0;
  const size = (kind === 'head' ? 1 : 1 - (TAPER * i) / (parts.length - 1)) * rear;
  const flood = floodOf(i, ally.t);
  const flutter = FLUTTER * Math.sin(t * FLUTTER_RATE + i * 1.3);
  ctx.save();
  ctx.translate(parts[i].x, parts[i].y);
  ctx.rotate(headingOf(parts, i));
  ctx.scale(size, size);
  const at = -DRAGON_SIZE / 2;
  if (flood < 1) {
    ctx.globalAlpha = 1;
    ctx.drawImage(greyOf(kind, step), at, at);
  }
  ctx.globalAlpha = flood;
  if (flood > 0) ctx.drawImage(spriteOf(kind, step, tintOf(i)), at, at);
  ctx.globalAlpha = 1;
  if (kind === 'head') whiskers(ctx, 0, flutter);
  else if (kind !== 'tail') fins(ctx, 0, flutter);
  ctx.restore();
}

// The ally (course.ally, or null) at time t, tail first so the head is on top.
export function drawAlly(ctx, ally, t) {
  if (!ally || ally.parts.length < 2) return;
  ribbon(ctx, ally.parts, ally.t);
  for (let i = ally.parts.length - 1; i >= 0; i--) drawPart(ctx, ally, i, t);
}
