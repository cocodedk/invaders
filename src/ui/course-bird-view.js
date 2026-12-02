// World 22, Leg 7: the Thirty-Feather Bird alive (aliens/index.js hands every part on the 'bird' path here), and its reveal. UI only, art only: nothing
// here writes the world, the hit boxes are the core's discs, and a part is never drawn more than LIFE_MAX_PX from where the core puts it (SWAY_PX + FLINCH_PX
// + WIND_PX stay within it). The bird faces the glider (down the screen) and never turns, as the core lays it out (course-bird.js). A pose is a pure function
// of the parts and the time t, bar two memories: the hp a part had when last seen (the flinch) and the feathers the body had (the ones falling away).
//   sway      a part slides a little across its way, each a little later than the one before
//   breath    the breast swells and settles, scaled about its own middle
//   flinch    a hit throws the part back (up the screen) by FLINCH_PX and it settles over FLINCH_SECS; a hit on the body shakes every part
//   wings     a slow glide's beat (GLIDE_LIFT of a full lift) and, through the last BIRD_FAN_WIND before a fan, a full lift, the wings drawn back by WIND_PX
//   one wing  each wing is its stretches from the shoulder to its outermost living part; a broken part between is a torn stretch, never a gap
//   feathers  the FEATHERS slots are the flight feathers (secondaries along each wing's trailing edge, primaries splayed at its tip, the tail's fan); the
//             body's feathersLeft(hp) of them are drawn, a kind of Hush in turn, the rest bare quills (lost in the order FALL_STRIDE gives), so a worn
//             bird looks plucked; a torn stretch holds only quills, and nothing grows past a wing's end or on a broken tail
// The reveal (drawBirdReveal, drawn by view.js with the fx): once the bird hold has broken (the flood takes the parts), the bird is drawn whole again from
// where it fell (fx.birdFall, the 'birdFall' event's place), the grey draining into the glider's gold as the run-out scrolls REVEAL_PX, its feathers
// growing back in gold, its scowl fading into a calm face (calmHeadSprite), and it turns and flies up beside the glider. Cached sprites only: no gradient
// and no shadow blur a frame.
import { BIRD_N, BIRD_ORBIT, BIRD_FAN_WIND, BIRD_WING_DX, FEATHERS, feathersLeft, isBirdHold, birdParts } from '../core/course-bird.js';
import { lastHoldBroken, stopAt } from '../core/course-hold.js';
import { END_RUN } from '../core/course-kinds.js';
import { WIDTH } from '../core/kinds.js';
import { TAU, clamp } from '../core/math.js';
import { PAL } from './wander-kit.js';
import { makeKick, place, tinted } from './course-creature-kit.js';
import { drawEyes } from './course-bird-eyes.js';
import { BIRD_SIZE, FEATHER_SIZE, FEATHER_LEN, FEATHER_KINDS, WING_STEPS, WING_PARTS, backY, bodySprite, headSprite, calmHeadSprite, stretchSprite, tornSprite, tailSprite,
  featherSprite, quillSprite } from './course-sprites-bird.js';

export const SWAY_PX = 3; // px: how far a part slides across its way
const SWAY = { px: SWAY_PX, rate: 1.3, phase: 0.7 }; // its px, its rad/s and the rad between one part's slide and the next's
export const FLINCH_PX = 6; // px: a hit's kick, at its first moment
export const FLINCH_SECS = 0.25; // s: its time constant
export const WIND_PX = 3; // px a wing is drawn back at the top of the wind-up
export const GLIDE_LIFT = 0.35; // the lift of the glide's beat at its top, of a full lift
export const GLIDE_RATE = 0.45; // beats a second
const BREATH = { amp: 0.04, rate: 0.5 }; // the breast's swell, of its size, and breaths a second
const FALL_STRIDE = 7; // feather j is drawn while (j * FALL_STRIDE) % FEATHERS < feathersLeft: prime to FEATHERS, so the gaps scatter over the bird
export const FALL_SECS = 1.2; // s a lost feather takes to fade as it falls
const FALL = { vy: 220, spin: 3 }; // and the px/s it drops, the rad/s it turns
const FEATHER_FOLD = 0.25; // how much shorter a wing's feathers are seen when it is fully lifted
const GOLD_ALPHA = 0.7; // how strongly the reveal's gold covers the paper
export const REVEAL_PX = END_RUN * 0.75; // px of the run-out over which the grey drains to gold, so it is whole before the leg clears
const REVEAL_SCALE = 0.45; // the revealed bird's size beside the glider, of its size in the fight
const BESIDE = { dx: 230, dy: -40, margin: 130 }; // px: where it flies beside the glider, and how far it keeps from the screen's sides
const HEADING = Math.PI / 2; // the way the bird faces: down the screen
const NOMINAL = birdParts(0).map((p, i, all) => ({ x: p.x - all[0].x, y: p.y - all[0].y })); // each part's place from the body
const TAIL = BIRD_N - 1; // the tail fan's part
export const wingPart = (side, k) => 2 * k + (side > 0 ? 0 : 1); // the part of stretch k (1 by the shoulder) of the wing on side +1 (right) or -1
const SIDE = Object.fromEntries([1, -1].flatMap((s) => Array.from({ length: WING_PARTS }, (_, k) => [wingPart(s, k + 1), s]))); // wing part -> its side
const stretchOf = (i) => Math.floor(i / 2);

// The FEATHERS slots, from the left wing's tip over the tail to the right wing's tip: [part, x, y, angle, length] about that part's place, (x, y) the
// quill's root, the angle the way it points from root to tip (the bird faces +y, so a flight feather points back, toward -y).
const row = (part, xs, a0, da, len) => xs.map((x, j) => [part, x, backY(stretchOf(part) * BIRD_WING_DX + x) + 8, a0 + da * j, len[j] ?? len[0]]);
const RIGHT = [
  ...row(wingPart(1, 1), [-40, -14, 12], -0.85, 0.04, [1]), ...row(wingPart(1, 2), [-42, -16, 10], -0.72, 0.04, [0.95, 0.9, 0.85]), // secondaries, laid back along the trailing edge
  ...row(wingPart(1, 3), [-58, -50, -44, -38, -34], -0.6, 0.13, [0.85, 0.8, 0.75, 0.7, 0.66]), // primaries, splayed from the wrist
];
const mirror = ([part, x, y, a, len]) => [part + 1, -x, y, Math.PI - a, len];
const TAIL_FAN = Array.from({ length: 8 }, (_, j) => [TAIL, -21 + 6 * j, 14, -2.3 + 0.2 * j, 0.78]); // the tail's fan
export const SLOTS = [...RIGHT.map(mirror).toReversed(), ...TAIL_FAN, ...RIGHT];

const kick = makeKick(FLINCH_PX, FLINCH_SECS);
export const windOf = (body) => clamp(1 - (body.cool ?? Infinity) / BIRD_FAN_WIND, 0, 1); // 0 at rest to 1 as the fan comes
export const liftOf = (body, t) => Math.max(windOf(body), GLIDE_LIFT * (0.5 - 0.5 * Math.cos(TAU * GLIDE_RATE * t)));
const wingStep = (lift) => Math.round(lift * (WING_STEPS - 1));

// Where part `a` is drawn at time t ({ x, y }), `body` its group's body. Exported for tests.
export function birdPose(a, body, t) {
  const back = Math.min(FLINCH_PX, kick(a, t) + (a === body ? 0 : kick(body, t)));
  const p = place(a, t, HEADING, SWAY, () => back);
  if (SIDE[a.i]) p.y -= WIND_PX * windOf(body);
  return p;
}

const gold = tinted('birdGold', BIRD_SIZE, GOLD_ALPHA);
const goldFeather = tinted('birdGoldFeather', FEATHER_SIZE, GOLD_ALPHA);
const featherOf = (j) => { const kind = FEATHER_KINDS[j % FEATHER_KINDS.length]; return [featherSprite(kind), goldFeather, kind]; }; // slot j's feather
const QUILL = () => [quillSprite(), goldFeather, 'quill'];
function blit(ctx, [img, tint, key, base = img], x, y, f, sx = 1, sy = 1) { // a sprite about (x, y) in the figure's frame f, gold (base's tint) at f.gold
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(f.rot);
  ctx.scale(f.scale * sx, f.scale * sy);
  const at = -(tint === gold ? BIRD_SIZE : FEATHER_SIZE) / 2;
  if (f.gold < 1) ctx.drawImage(img, at, at);
  if (f.gold > 0) {
    ctx.globalAlpha = f.gold;
    ctx.drawImage(tint(key, base, PAL.gold), at, at);
  }
  ctx.restore();
}

const anchorOf = (f, part) => f.parts[part] ?? { x: f.parts[0].x + f.unit(NOMINAL[part]).x, y: f.parts[0].y + f.unit(NOMINAL[part]).y };
// How far out each wing reaches: its outermost living stretch, 0 for none.
const reachOf = (f, side) => Math.max(0, ...Array.from({ length: WING_PARTS }, (_, k) => (f.parts[wingPart(side, k + 1)] ? k + 1 : 0)));
// What slot j holds in the figure f: 'feather', 'quill' or null (past its wing's end, or on a broken tail).
function holds(f, j) {
  const part = SLOTS[j][0];
  if (part === TAIL ? !f.parts[TAIL] : stretchOf(part) > reachOf(f, SIDE[part])) return null;
  return f.parts[part] && (j * FALL_STRIDE) % FEATHERS < f.feathers ? 'feather' : 'quill';
}

// Where slot j is in the figure f: its part's place (the body's, offset, when that part is torn) plus the slot's offset, turned and scaled with the figure.
function slotAt(f, j) {
  const [part, x, y, a, len] = SLOTS[j];
  const anchor = anchorOf(f, part);
  const fold = SIDE[part] ? 1 - FEATHER_FOLD * f.lift : 1; // a lifted wing's feathers are seen shorter
  const o = f.unit({ x: x * fold + (Math.cos(a) * FEATHER_LEN * len * fold) / 2, y: y + (Math.sin(a) * FEATHER_LEN * len * fold) / 2 });
  return { x: anchor.x + o.x, y: anchor.y + o.y, a, len: len * fold };
}

// The bird as a figure f: { parts (each part's place or null), lift, wind (its eyes' flare), breath, feathers (how many), rot, scale, gold, unit (offset -> screen offset) }.
export function drawFigure(ctx, f) {
  const fig = { rot: 0, scale: 1, gold: 0, ...f };
  for (let j = 0; j < FEATHERS; j++) {
    const what = holds(fig, j);
    if (!what) continue;
    const s = slotAt(fig, j);
    blit(ctx, what === 'feather' ? featherOf(j) : QUILL(), s.x, s.y, { ...fig, rot: fig.rot + s.a }, s.len, 1);
  }
  if (fig.parts[TAIL]) blit(ctx, [tailSprite(), gold, 'tail'], fig.parts[TAIL].x, fig.parts[TAIL].y, fig);
  const step = wingStep(fig.lift);
  for (const side of [1, -1]) {
    for (let k = 1; k <= reachOf(fig, side); k++) {
      const i = wingPart(side, k);
      const p = anchorOf(fig, i);
      blit(ctx, fig.parts[i] ? [stretchSprite(k, step), gold, `stretch${k}-${step}`] : [tornSprite(k), gold, `torn${k}`], p.x, p.y, fig, side, 1);
    }
  }
  if (fig.parts[0]) blit(ctx, [bodySprite(), gold, 'body'], fig.parts[0].x, fig.parts[0].y, fig, fig.breath, fig.breath);
  if (fig.parts[1]) blit(ctx, [headSprite(), gold, 'calmHead', calmHeadSprite()], fig.parts[1].x, fig.parts[1].y, fig); // the gold face is calm: the scowl fades with the grey
  drawEyes(ctx, fig, fig.wind ?? 0);
}

const turned = (rot, scale) => ({ x, y }) => ({ x: scale * (x * Math.cos(rot) - y * Math.sin(rot)), y: scale * (x * Math.sin(rot) + y * Math.cos(rot)) });
// The whole bird at (x, y), turned by rot and scaled: its parts at the core's offsets from the body.
export function wholeBird(x, y, rot, scale, rest) {
  const unit = turned(rot, scale);
  return { parts: NOMINAL.map((o) => ({ x: x + unit(o).x, y: y + unit(o).y })), rot, scale, unit, feathers: FEATHERS, breath: 1, ...rest };
}

const shed = new WeakMap(); // body -> { left, on, falls: [{ j, at }] }: the feathers it had when last seen, which slots had a feather on a living part then, and the ones falling
function falling(ctx, body, f, t) {
  const left = feathersLeft(body.hp);
  const full = { ...f, feathers: FEATHERS };
  const on = Array.from({ length: FEATHERS }, (_, j) => holds(full, j) === 'feather'); // a feather that was on a living part this frame
  const m = shed.get(body) ?? { left, on, falls: [] };
  for (let j = 0; j < FEATHERS; j++) if (m.on[j] && (j * FALL_STRIDE) % FEATHERS >= left && (j * FALL_STRIDE) % FEATHERS < m.left) m.falls.push({ j, at: t });
  m.left = left;
  m.on = on;
  m.falls = m.falls.filter((d) => t >= d.at && t - d.at < FALL_SECS);
  shed.set(body, m);
  for (const { j, at } of m.falls) {
    const s = slotAt(f, j);
    const age = t - at;
    ctx.globalAlpha = 1 - age / FALL_SECS;
    blit(ctx, featherOf(j), s.x, s.y + FALL.vy * age, { ...f, rot: s.a + FALL.spin * age, gold: 0 }, s.len, 1);
  }
  ctx.globalAlpha = 1;
}

// Every bird of `aliens` (the live parts on the 'bird' path), at time t.
export function drawBird(ctx, aliens, t) {
  const live = aliens.filter((a) => a.path === 'bird' && a.hp > 0);
  for (const body of live.filter((a) => a.i === 0)) {
    const parts = Array(BIRD_N).fill(null);
    for (const a of live) if (a.group === body.group) parts[a.i] = birdPose(a, body, t);
    const f = { parts, unit: (o) => o, lift: liftOf(body, t), wind: windOf(body), breath: 1 + BREATH.amp * Math.sin(TAU * BREATH.rate * t), feathers: feathersLeft(body.hp), rot: 0, scale: 1, gold: 0 };
    drawFigure(ctx, f);
    falling(ctx, body, f, t);
  }
}

const ease = (k) => k * k * (3 - 2 * k);
// The reveal, { k, x, y } or null: null until the leg's last hold, a bird hold, has broken; then k runs 0 to 1 (grey to gold) over REVEAL_PX of the
// run-out and the bird eases from `from` (where it fell) to beside the glider.
export function revealOf(world, from = BIRD_ORBIT) {
  const spawns = world.level?.course?.spawns;
  const e = spawns?.findLast((s) => s.kind === 'hold');
  if (!e || !isBirdHold(e) || !lastHoldBroken(world)) return null;
  const k = clamp((world.course.dist - stopAt(e)) / REVEAL_PX, 0, 1);
  const ship = world.ship ?? from;
  const to = { x: clamp(ship.x + BESIDE.dx, BESIDE.margin, WIDTH - BESIDE.margin), y: ship.y + BESIDE.dy };
  const s = ease(k);
  return { k, x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s };
}

export function drawBirdReveal(ctx, world, fx, t) {
  const r = revealOf(world, fx?.birdFall);
  if (!r) return;
  const s = ease(r.k);
  drawFigure(ctx, wholeBird(r.x, r.y, Math.PI * s, 1 + (REVEAL_SCALE - 1) * s, { lift: liftOf({}, t), gold: r.k, feathers: Math.round(FEATHERS * r.k) })); // its feathers come back in gold
}
