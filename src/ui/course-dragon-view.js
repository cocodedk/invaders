// World 22, Leg 5: the Margin Dragons alive (aliens/index.js hands every craft on the 'dragon' path here instead of drawing it as a role). UI only,
// art only: nothing here writes the world, the hit boxes are the core's discs, and a part is never drawn more than LIFE_MAX_PX from where the core puts
// it (SWAY_PX + RECOIL_PX stay within it). A part's pose is a pure function of its own state and the time t, bar one memory (the hp it had when last
// seen, for the recoil), so a replay or a frozen frame draws the same dragon.
//   heading   the way the part flies, from its own path a moment either side (the path is the core's: dragonPos, orbitPos)
//   sway      the body slides to and fro across its way, each part a little later than the one before: a serpent's wave
//   lag       the whiskers and the spine fins trail a turn: swung back by LAG_GAIN times the turning rate, up to LAG_MAX, and flutter a little
//   jaw       the head's jaw opens through the BREATH_WIND s before a breath (head.cool counts down to it), shut otherwise
//   recoil    a hit throws the part back along its way by RECOIL_PX and it settles over RECOIL_SECS
// A ribbon of paper joins each part to the next (the gaps between parts show it), the coil's pencil circle is drawn from the lock until the last
// part has flown it, and the parts are drawn tail first so the head is on top. Cached sprites and plain strokes: no gradient and no shadow blur a frame.
import { TAU } from '../core/math.js';
import { COIL_R, DRAGON_N, ELDER_N, BREATH_WIND, dragonPos, orbitPos, coilTimes } from '../core/course-dragon.js';
import { PAL } from './wander-kit.js';
import { DRAGON_SIZE, JAW_STEPS, partKind, headSprite, bodySprite } from './course-sprites-dragon.js';

export const SWAY_PX = 5; // px: how far a part slides across its way
export const SWAY_RATE = 2.2; // rad/s of the wave
export const SWAY_PHASE = 0.7; // rad between one part's wave and the next's
export const RECOIL_PX = 6; // px: a hit's kick, at its first moment
export const RECOIL_SECS = 0.25; // s: its time constant
export const HEAD_SPAN = 0.2; // s either side of now that the heading is taken over (it smooths the path's corners)
export const LAG_SPAN = 0.1; // s either side of now that the turning rate is taken over
export const LAG_GAIN = 0.4; // s: rad of lag per rad/s of turning
export const LAG_MAX = 0.7; // rad: the most the whiskers and fins trail
export const FLUTTER = 0.1; // rad: how much they flutter at rest
export const FLUTTER_RATE = 5; // rad/s
export const TAPER = 0.35; // how much smaller the tail's end is than the head's body
export const FIN_LEN = 14; // px: a spine fin's length; FIN_BASE: half its base; FIN_ANGLE: rad from forward at which it points (back and out)
export const FIN_BASE = 4;
export const FIN_ANGLE = 2;
export const WHISKERS = [{ at: 5, len: 44, sweep: 2.1 }, { at: 3, len: 32, sweep: 2.6 }]; // per side: where it leaves the snout (y), its length, its angle from forward
export const WHISKER_NOSE = 36; // px: how far forward of the head's middle they leave
export const RIBBON = { width: 22, edge: 3, max: 110 }; // px: the joining paper's width, its pencil edge, the longest gap it joins
export const CIRCLE = { alpha: 0.4, width: 2.5, dash: [14, 10] }; // the coil's pencil circle

const seen = new WeakMap(); // part -> { hp, at }: when it last lost hp

const wrap = (a) => a - TAU * Math.round(a / TAU);
const pathAt = (a, u) => (a.orbit ? orbitPos(u, a.orbit) : dragonPos(u, a.x0, a.aim));
function headingAt(a, u) {
  const [p, q] = [pathAt(a, u + HEAD_SPAN), pathAt(a, u - HEAD_SPAN)];
  return Math.atan2(p.y - q.y, p.x - q.x);
}

function kickOf(a, t) {
  let m = seen.get(a);
  if (!m) seen.set(a, (m = { hp: a.hp, at: -Infinity }));
  if (a.hp < m.hp) m.at = t;
  m.hp = a.hp;
  return t >= m.at ? RECOIL_PX * Math.exp(-(t - m.at) / RECOIL_SECS) : 0;
}

// Where and how a part is drawn at time t: { x, y, heading, lag, jaw }. Exported for tests.
export function dragonPose(a, t) {
  const heading = headingAt(a, a.t);
  const turn = wrap(headingAt(a, a.t + LAG_SPAN) - headingAt(a, a.t - LAG_SPAN)) / (2 * LAG_SPAN);
  const lag = Math.max(-LAG_MAX, Math.min(LAG_MAX, -turn * LAG_GAIN)) || 0;
  const [dx, dy] = [Math.cos(heading), Math.sin(heading)];
  const sway = SWAY_PX * Math.sin(t * SWAY_RATE - a.i * SWAY_PHASE + a.group);
  const back = kickOf(a, t);
  const jaw = a.i === 0 && a.cool !== undefined ? Math.max(0, Math.min(1, 1 - a.cool / BREATH_WIND)) : 0;
  return { x: a.x - dy * sway - dx * back, y: a.y + dx * sway - dy * back, heading, lag, jaw };
}

export function whiskers(ctx, lag, flutter) { // two a side, from the snout, trailing back and out, curling with the lag
  ctx.strokeStyle = PAL.kiteLine;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const s of [-1, 1]) {
    for (const { at, len, sweep } of WHISKERS) {
      const ang = s * sweep + lag + flutter;
      const mid = s * (sweep - 0.7) + lag * 0.5;
      ctx.moveTo(WHISKER_NOSE, s * at);
      ctx.quadraticCurveTo(WHISKER_NOSE + Math.cos(mid) * len * 0.6, s * at + Math.sin(mid) * len * 0.6, WHISKER_NOSE + Math.cos(ang) * len, s * at + Math.sin(ang) * len);
    }
  }
  ctx.stroke();
}

export function fins(ctx, lag, flutter) { // a spiked fin each side of the back, pointing back and out, trailing the turn
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = PAL.kiteLine;
  ctx.fillStyle = PAL.tail;
  for (const s of [-1, 1]) {
    const ang = s * FIN_ANGLE + lag + flutter;
    ctx.beginPath();
    ctx.moveTo(4, s * 13);
    ctx.lineTo(-4, s * 13);
    ctx.lineTo(Math.cos(ang) * FIN_LEN, s * 13 + Math.sin(ang) * FIN_LEN);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawPart(ctx, a, p, t) {
  const kind = partKind(a);
  const flutter = FLUTTER * Math.sin(t * FLUTTER_RATE + a.i * 1.3 + a.id);
  const size = kind === 'head' ? 1 : 1 - (TAPER * a.i) / ((a.elder ? ELDER_N : DRAGON_N) - 1);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.heading);
  ctx.scale(size, size);
  ctx.drawImage(kind === 'head' ? headSprite(Math.round(p.jaw * (JAW_STEPS - 1))) : bodySprite(kind), -DRAGON_SIZE / 2, -DRAGON_SIZE / 2);
  if (kind === 'head') whiskers(ctx, p.lag, flutter);
  else if (kind !== 'tail') fins(ctx, p.lag, flutter);
  ctx.restore();
}

function ribbon(ctx, live, poses) { // paper from each part to the next, a pencil edge under a paper stroke
  const links = new Map(live.map((a, k) => [a.id, [a, poses[k]]]));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [colour, width] of [[PAL.kiteLine, RIBBON.width + 2 * RIBBON.edge], [PAL.kiteShade, RIBBON.width]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    let prev = null;
    for (const [a, p] of links.values()) {
      const joined = prev && prev[0].group === a.group && prev[0].i === a.i - 1 && Math.hypot(p.x - prev[1].x, p.y - prev[1].y) < RIBBON.max;
      if (joined) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
      prev = [a, p];
    }
    ctx.stroke();
  }
}

function coils(ctx, live) { // the pencil circle of each dragon that has locked and has a part still to fly its coil
  const done = new Set();
  ctx.save();
  ctx.strokeStyle = PAL.pencil;
  ctx.globalAlpha = CIRCLE.alpha;
  ctx.lineWidth = CIRCLE.width;
  ctx.setLineDash(CIRCLE.dash);
  for (const a of live) {
    if (!a.aim || a.orbit || done.has(a.group) || a.t > coilTimes(a.x0, a.aim).t2) continue;
    done.add(a.group);
    ctx.beginPath();
    ctx.arc(a.aim.x, a.aim.y, COIL_R, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

// Every dragon part of `aliens` (the live ones), at time t.
export function drawDragons(ctx, aliens, t) {
  const live = aliens.filter((a) => a.path === 'dragon' && a.hp > 0).toSorted((p, q) => p.group - q.group || p.i - q.i);
  if (live.length === 0) return;
  coils(ctx, live);
  const poses = live.map((a) => dragonPose(a, t));
  ribbon(ctx, live, poses);
  const order = live.map((a, k) => k).toSorted((j, k) => live[k].i - live[j].i);
  for (const k of order) drawPart(ctx, live[k], poses[k], t);
}
