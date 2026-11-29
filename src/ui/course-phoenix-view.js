// World 22, Leg 6: the Cinder Phoenixes alive (aliens/index.js hands every craft on the 'phoenix' path here instead of drawing it as a role). UI only, art
// only: nothing here writes the world, the hit boxes are the core's discs, and a part is never drawn more than LIFE_MAX_PX from where the core puts it
// (SWAY_PX + FLINCH_PX stay within it). A part's pose is a pure function of its own state and the time t, bar one memory (the hp it had when last seen, for
// the flinch), so a replay or a frozen frame draws the same bird.
//   heading   the way the bird faces, from the core's own path (heading, elderHeading's twin below)
//   wings     each stroke is a slow lift (FLAP_LIFT_SHARE of it, the span seen shorter, the fingers closing) and a quick downbeat; while it rears they stay up
//   crest     calm until the lock, then flares through STOOP_WARN to its widest and burns on through the dive (aim is set at the lock)
//   sway      a part slides a little across its way, each a little later than the one before
//   flinch    a hit throws the part back along its way by FLINCH_PX and it settles over FLINCH_SECS
// The stoop's pencil line runs from the bird to its aim from the lock until the dive. The parts are drawn tail first, then wings, then the body on top.
// Cached sprites and plain strokes: no gradient and no shadow blur a frame.
import { heading, LOCK_T, STOOP_WARN } from '../core/course-phoenix.js';
import { elderPos } from '../core/course-elder-phoenix.js';
import { TAU } from '../core/math.js';
import { PAL } from './wander-kit.js';
import { CREST_STEPS, WING_STEPS, PHOENIX_SIZE, partKind, bodySprite, wingSprite, plumeSprite } from './course-sprites-phoenix.js';

export const SWAY_PX = 4; // px: how far a part slides across its way
export const SWAY_RATE = 1.8; // rad/s of the slide
export const SWAY_PHASE = 0.6; // rad between one part's slide and the next's
export const FLINCH_PX = 7; // px: a hit's kick, at its first moment
export const FLINCH_SECS = 0.25; // s: its time constant
export const FLAP_RATE = 1.4; // strokes a second
export const FLAP_LIFT_SHARE = 0.75; // the share of a stroke that is the slow lift; the rest is the downbeat
export const ELDER_SPAN = 0.05; // s either side of now that the elder's heading is taken over
export const PLUME_TAPER = 0.85; // how much smaller the second plume is than the first
export const TAIL_RIBBON = { widths: [20, 12], edge: 2.5 }; // px: the streaming tail's width where it leaves the body and where it leaves the first plume, and its pencil edge
export const STOOP_LINE = { alpha: 0.45, width: 2.5, dash: [14, 10], mark: 26 }; // the stoop's pencil line, and the ring round where it lands

const seen = new WeakMap(); // part -> { hp, at }: when it last lost hp

function kickOf(a, t) {
  let m = seen.get(a);
  if (!m) seen.set(a, (m = { hp: a.hp, at: -Infinity }));
  if (a.hp < m.hp) m.at = t;
  m.hp = a.hp;
  return t >= m.at ? FLINCH_PX * Math.exp(-(t - m.at) / FLINCH_SECS) : 0;
}

function headingOf(a) {
  if (a.elder) {
    const [p, q] = [elderPos(a.t + ELDER_SPAN, a.orbit), elderPos(a.t - ELDER_SPAN, a.orbit)];
    return Math.atan2(p.y - q.y, p.x - q.x);
  }
  const h = heading(a.t, a.x0, a.aim, a.y0);
  return Math.atan2(h.y, h.x);
}

// The wing's lift at its clock: 0 flat to 1 lifted, rising for FLAP_LIFT_SHARE of a stroke and falling at the downbeat; held at 1 through the rear.
function liftOf(a, t) {
  if (a.aim && a.t < LOCK_T + STOOP_WARN) return 1;
  const phase = (((t * FLAP_RATE + a.group * 0.37) % 1) + 1) % 1;
  return phase < FLAP_LIFT_SHARE ? phase / FLAP_LIFT_SHARE : 1 - (phase - FLAP_LIFT_SHARE) / (1 - FLAP_LIFT_SHARE);
}

// How far the crest has flared, 0 to 1: from the lock through the warning, then at its widest.
const flareOf = (a) => (a.aim ? Math.max(0, Math.min(1, (a.t - LOCK_T) / STOOP_WARN)) : 0);

export const wingStep = (lift) => Math.round(lift * (WING_STEPS - 1));
const crestStep = (flare) => Math.round(flare * (CREST_STEPS - 1));

// Where and how a part is drawn at time t: { x, y, heading, lift, flare }. Exported for tests.
export function phoenixPose(a, t) {
  const heading = headingOf(a);
  const [dx, dy] = [Math.cos(heading), Math.sin(heading)];
  const sway = SWAY_PX * Math.sin(t * SWAY_RATE - a.i * SWAY_PHASE + a.group);
  const back = kickOf(a, t);
  return { x: a.x - dy * sway - dx * back, y: a.y + dx * sway - dy * back, heading, lift: liftOf(a, t), flare: flareOf(a) };
}

function drawPart(ctx, a, p) {
  const kind = partKind(a);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.heading);
  if (kind === 'wing' && a.i % 2 === 0) ctx.scale(1, -1); // the second wing of a pair is the first turned over
  if (kind === 'plume') {
    const k = PLUME_TAPER ** (a.i - (a.elder ? 5 : 3));
    ctx.scale(k, k);
  }
  const img = kind === 'body' ? bodySprite(crestStep(p.flare)) : kind === 'wing' ? wingSprite(wingStep(p.lift)) : plumeSprite();
  ctx.drawImage(img, -PHOENIX_SIZE / 2, -PHOENIX_SIZE / 2);
  ctx.restore();
}

function stoops(ctx, live) { // the pencil line from each bird that has locked and not yet dived to where it will land
  ctx.save();
  ctx.strokeStyle = PAL.pencil;
  ctx.globalAlpha = STOOP_LINE.alpha;
  ctx.lineWidth = STOOP_LINE.width;
  ctx.setLineDash(STOOP_LINE.dash);
  for (const a of live) {
    if (a.i !== 0 || !a.aim || a.t >= LOCK_T + STOOP_WARN) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(a.aim.x, a.aim.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(a.aim.x, a.aim.y, STOOP_LINE.mark, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

// The tail as one stream: from the body through the first plume to the second, a paper ribbon under a pencil edge that tapers (TAIL_RIBBON), drawn
// before the parts so the plumes' fans and the body sit on it. A bird whose tail parts are gone has none.
function tails(ctx, order) {
  const groups = new Map();
  for (const [a, p] of order) {
    const first = a.elder ? 5 : 3;
    if (a.i === 0 || a.i === first || a.i === first + 1) (groups.get(a.group) ?? groups.set(a.group, {}).get(a.group))[a.i === 0 ? 0 : a.i - first + 1] = p;
  }
  ctx.save();
  ctx.lineCap = 'round';
  for (const chain of groups.values()) {
    for (const k of [1, 2]) {
      if (!chain[k - 1] || !chain[k]) continue;
      for (const [colour, extra] of [[PAL.kiteLine, 2 * TAIL_RIBBON.edge], [PAL.kiteShade, 0]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = TAIL_RIBBON.widths[k - 1] + extra;
        ctx.beginPath();
        ctx.moveTo(chain[k - 1].x, chain[k - 1].y);
        ctx.lineTo(chain[k].x, chain[k].y);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

const LAYER = { plume: 0, wing: 1, body: 2 };

// Every phoenix part of `aliens` (the live ones), at time t.
export function drawPhoenixes(ctx, aliens, t) {
  const live = aliens.filter((a) => a.path === 'phoenix' && a.hp > 0);
  if (live.length === 0) return;
  stoops(ctx, live);
  const order = live.map((a) => [a, phoenixPose(a, t)]).toSorted(([p], [q]) => LAYER[partKind(p)] - LAYER[partKind(q)] || p.group - q.group || p.i - q.i);
  tails(ctx, order);
  for (const [a, p] of order) drawPart(ctx, a, p);
}
