// World 22, Leg 6: the ash, the coal and the firebird drawn. UI only, art only: nothing here writes the world.
//   the heap     (course.ground kind 'ash', drawn about its own centre by course-objects.js) a small grey cone of paper. While it stirs (the last REBIRTH_WARN s
//                of its rise countdown) an ember glows in it, more as the rise nears, and it twitches; in the last RISE_SECS a bird unfolds upward out of it:
//                a phoenix body in grey, climbing RISE_PX, growing and coming into being, its wings opening, before the core's reborn bird takes its place.
//   the coal     (a line segment's field c, course-ember.js) a red ember with a gold heart on that segment's old end, which the line is being eaten from; it flickers.
//   the firebird (course.fire, course-firebird.js) the phoenix's own sprites tinted gold (body) and kiln-rose (wings, tail), flapping, flying the way its trail
//                runs; the trail is the ring of flame, a soft rose flame with a gold heart on every RING_STEP-th place, fainter and smaller toward the old end.
//                Freed (its time is up, trail empty) it has no ring: it climbs away in colour, wings up.
// A pose is a pure function of the state and t. Cached sprites: no gradient and no shadow blur a frame.
import { cached, soft, glow, addGlow } from './sprites.js';
import { path, circle, ellipse } from './aliens/kit.js';
import { PAL } from './wander-kit.js';
import { REBIRTH_WARN, ASH_FLOOR_Y } from '../core/course-ash.js';
import { PLUME_TAPER } from './course-phoenix-view.js';
import { WING_DX, TAIL_GAP } from '../core/course-phoenix.js';
import { PHOENIX_SIZE, CREST_STEPS, WING_STEPS, bodySprite, wingSprite, plumeSprite } from './course-sprites-phoenix.js';
import { TAU } from '../core/math.js';

export const ASH_SIZE = 96; // px, the cone's canvas edge
export const ASH_TWITCH_PX = 3; // px a stirring heap shakes, at its fullest
export const ASH_TWITCH_RATE = 31; // rad/s of the shake
export const ASH_GLOW_R = 64; // px: the stirring ember's glow, at its fullest
export const ASH_GLOW_ALPHA = 0.55;
export const ASH_SMOULDER_ALPHA = 0.18; // the glow of a heap waiting on the floor, before it stirs
export const RISE_SECS = 0.7; // s before the heap rises that the bird starts to unfold
export const RISE_PX = 110; // px the unfolding bird climbs above the heap
export const RISE_SCALE = 0.6; // the unfolding bird's size at its fullest, of a phoenix's
export const COAL_R = 15; // px: the coal's body
export const COAL_FLICKER = 0.25; // how much the coal swells and shrinks, of its radius
export const COAL_RATE = 21; // rad/s of the flicker
export const COAL_GLOW_R = 46; // px
export const EMBER_RED = '#e0361f';
export const KILN_ROSE = PAL.kilnRose;
export const FIRE_SCALE = 0.7; // the firebird's size, of a phoenix's
export const FIRE_FLAP = 2.4; // strokes a second
export const RING_STEP = 3; // a flame on every this-many places of the trail
export const RING_R = [14, 34]; // px: a flame's radius at the old end of the trail and at the new
export const RING_ALPHA = [0.25, 0.9]; // and its alpha
export const TINT_ALPHA = 0.7; // how strongly the gold and the rose cover the paper
const UP = -Math.PI / 2; // a sprite faces +x: turned this it faces up the screen

const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const stirOf = (g) => clamp01(1 - g.rise / REBIRTH_WARN); // 0 asleep, 1 about to rise
export const unfoldOf = (g) => clamp01(1 - g.rise / RISE_SECS); // 0 not yet, 1 risen

export function paintAsh(g) { // a cone of grey paper about the middle: its shadow, a shaded half, a pencilled outline and a few cracks that hold the ember
  ellipse(g, 6, 24, 38, 12);
  g.fillStyle = 'rgba(40,40,50,0.16)';
  g.fill();
  const cone = [[-34, 22], [-14, -8], [-4, -26], [6, -24], [16, -6], [34, 22]];
  path(g, cone);
  g.fillStyle = PAL.kite;
  g.fill();
  path(g, [[-4, -26], [6, -24], [16, -6], [34, 22], [4, 22]]);
  g.fillStyle = PAL.kiteShade;
  g.fill();
  path(g, cone);
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = 2.2;
  g.lineJoin = 'round';
  g.stroke();
  for (const [x, y] of [[-12, 10], [8, 2], [16, 14]]) circle(g, x, y, 2.5), (g.fillStyle = PAL.kiteLine), g.fill();
}

export const ashSprite = () => cached('ashHeap', ASH_SIZE, ASH_SIZE, (g) => {
  g.translate(ASH_SIZE / 2, ASH_SIZE / 2);
  paintAsh(g);
});

const tinted = (key, base, colour) => cached(`fire-${key}`, PHOENIX_SIZE, PHOENIX_SIZE, (g) => {
  g.drawImage(base, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = TINT_ALPHA;
  g.fillStyle = colour;
  g.fillRect(0, 0, PHOENIX_SIZE, PHOENIX_SIZE);
});

const PLAIN = { body: bodySprite, wing: wingSprite, plume: plumeSprite }; // the phoenix's own grey paper
// The firebird's: the body gold, the wings and the tail kiln-rose.
export const firebirdSprites = () => ({
  body: (step) => tinted(`body${step}`, bodySprite(step), PAL.gold),
  wing: (step) => tinted(`wing${step}`, wingSprite(step), KILN_ROSE),
  plume: () => tinted('plume', plumeSprite(), KILN_ROSE),
});

// A bird at (x, y) facing heading, its wings lifted to wing step `lift`, in the sprite set: the tail, the wings either side across the heading, the body on top.
export function bird(ctx, x, y, heading, scale, crest, lift, set) {
  const at = -PHOENIX_SIZE / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.scale(scale, scale);
  for (const k of [2, 1]) { // the farther plume first, each a little smaller than the last, as the phoenix's own tail
    ctx.save();
    ctx.translate(-TAIL_GAP * k, 0);
    ctx.scale(PLUME_TAPER ** (k - 1), PLUME_TAPER ** (k - 1));
    ctx.drawImage(set.plume(), at, at);
    ctx.restore();
  }
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(0, side * WING_DX);
    if (side > 0) ctx.scale(1, -1);
    ctx.drawImage(set.wing(lift), at, at);
    ctx.restore();
  }
  ctx.drawImage(set.body(crest), at, at);
  ctx.restore();
}

// The heap, about its own centre.
export function drawAsh(ctx, g, t) {
  const stir = stirOf(g);
  const twitch = ASH_TWITCH_PX * stir * Math.sin(t * ASH_TWITCH_RATE);
  const at = -ASH_SIZE / 2;
  ctx.drawImage(ashSprite(), at + twitch, at);
  if (stir > 0 || g.y >= ASH_FLOOR_Y) addGlow(ctx, glow(PAL.vermilion), twitch, -4, ASH_GLOW_R * (0.4 + 0.6 * stir), ASH_SMOULDER_ALPHA + (ASH_GLOW_ALPHA - ASH_SMOULDER_ALPHA) * stir);
  const up = unfoldOf(g);
  if (up <= 0) return;
  ctx.globalAlpha = up;
  bird(ctx, 0, -RISE_PX * up, UP, RISE_SCALE * up, 0, Math.round(up * (WING_STEPS - 1)), PLAIN);
  ctx.globalAlpha = 1;
}

// The coal, on the old end of the line's oldest segment, when it has one.
export function drawCoal(ctx, course, t) {
  const s = course.line[0];
  if (!s || s.c === undefined) return;
  const r = COAL_R * (1 + COAL_FLICKER * Math.sin(t * COAL_RATE + s.c * 5));
  addGlow(ctx, glow(EMBER_RED), s.x1, s.y1, COAL_GLOW_R, 0.8);
  ctx.drawImage(soft(EMBER_RED), s.x1 - r, s.y1 - r, r * 2, r * 2);
  ctx.drawImage(soft(PAL.lamp), s.x1 - r / 2, s.y1 - r / 2, r, r);
}

function ring(ctx, trail) { // one flame on every RING_STEP-th place, the new end the biggest and brightest
  const n = trail.length;
  for (let k = 0; k < n; k += RING_STEP) {
    const u = n > 1 ? k / (n - 1) : 1;
    const r = RING_R[0] + (RING_R[1] - RING_R[0]) * u;
    ctx.globalAlpha = RING_ALPHA[0] + (RING_ALPHA[1] - RING_ALPHA[0]) * u;
    ctx.drawImage(soft(KILN_ROSE), trail[k].x - r, trail[k].y - r, r * 2, r * 2);
    ctx.drawImage(soft(PAL.gold), trail[k].x - r / 2, trail[k].y - r / 2, r, r);
  }
  ctx.globalAlpha = 1;
}

// The firebird (course.fire, or null) at time t.
export function drawFire(ctx, fire, t) {
  if (!fire) return;
  const { trail } = fire;
  ring(ctx, trail);
  const last = trail[trail.length - 1];
  const prev = trail[trail.length - 2];
  const heading = prev ? Math.atan2(last.y - prev.y, last.x - prev.x) : UP;
  const lift = prev ? 0.5 + 0.5 * Math.sin(t * FIRE_FLAP * TAU) : 1; // freed, it climbs wings up
  bird(ctx, fire.x, fire.y, heading, FIRE_SCALE, CREST_STEPS - 1, Math.round(lift * (WING_STEPS - 1)), firebirdSprites());
}
