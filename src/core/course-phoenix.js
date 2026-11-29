import { ROLES, EPS } from './kinds.js';
import { FREE_ZONE } from './ship.js';
import { ROLE } from './levels-2.js';
import { addBullets } from './aliens.js';
import { dropTrophy, REBIRTH_T } from './trophy.js';
import { clamp } from './math.js';
import { emit } from './util.js';
import { SPAWN_Y, SHOT_SECS, inView } from './course-kinds.js';
import { RAIN_R, BULLET_LIFE } from './patterns.js';
import { dropAsh } from './course-ash.js';
import { aimPoint } from './stealth.js';

// The Cinder Phoenixes (world 22, Leg 6): PHOENIX_N parts of grey fire-bird, one air entry with the path 'phoenix'. They sit in world.aliens like any
// air craft ({ id, role, hp, mode: 'path', path: 'phoenix', t, x0, aim, group, i, ... }): group is the id of the body (the bird's), i the part's place
// (0 the body, 1 and 2 the wings, 3 and 4 the tail plumes). Every part shares the body's clock t, and every place is a pure function of t, x0 and aim,
// so no rng is drawn:
//   the body   falls straight down from above the top edge at cx (x0 kept PHOENIX_SIDE px inside the free zone) for FALL_SECS, flies one
//              figure-eight swoop round that point for SWOOP_SECS, and there takes the ship's place, `aim` { x, y }, clamped into FREE_ZONE
//              (one 'phoenixLock' { x, y, ax, ay }, the view draws the stoop's pencil line from it). It rears there for STOOP_WARN s, then dives
//              straight through the aim at STOOP_V and off the screen; it never curves after the lock.
//   the parts  face the heading (the swoop's tangent, then the way to the aim; down before the swoop): the wings sit WING_DX px either side across it,
//              the tail plumes TAIL_GAP and twice that px behind the body.
//   the ash    only the body sheds, and only in view: ASH_WIND s after it is in view, then every ASH_COOL s, ASH_N 'rain' shots ASH_SPACING px
//              apart straight down, within MAX_BULLETS ('fire' says so). body.cool is the s to the next fan.
//   the hits   the body has PHOENIX_HP, a wing or plume PHOENIX_PLUME_HP; a shot is spent on the first part it meets. The body at 0 (scored by
//              hurtAlien, PHOENIX_SCORE) folds every part (hp 0, no kill) with one 'phoenixFold' { x, y, reborn }, one drop where it fell (none
//              for a reborn one) and an ash heap (course-ash.js). A bird that leaves with its body alive drops nothing: its parts are retired (hp 0, left).

export const PHOENIX_N = 5; // parts, the body included
export const WING_DX = 70; // px each wing sits from the body, across the heading
export const TAIL_GAP = 60; // px the first tail plume trails the body; the second trails twice that
export const PHOENIX_VY = 300; // px/s the bird falls at before the swoop
export const FALL_SECS = 1.3; // s it falls before the swoop starts
export const SWOOP_RX = 360; // px: half the width of the swoop's figure-eight
export const SWOOP_RY = 110; // px: half its height
export const SWOOP_SECS = 3; // s the figure-eight takes
export const PHOENIX_SIDE = SWOOP_RX; // px: the swoop's centre keeps this far inside the free zone's sides
export const LOCK_T = FALL_SECS + SWOOP_SECS; // s after spawning that the body takes the ship's place
export const STOOP_WARN = 0.8; // s it rears at the swoop's end, the aim shown, before the dive
export const STOOP_V = 900; // px/s the dive flies at
export const ASH_N = 3; // 'rain' shots a fan
export const ASH_SPACING = 40; // px between two shots of a fan
export const ASH_WIND = 1; // s from the body being in view to its first fan
export const ASH_COOL = 1.5; // s between one fan and the next
export const PHOENIX_HP_SECS = 2; // s of steady fire that fold the body
export const PHOENIX_HP = Math.round(PHOENIX_HP_SECS / SHOT_SECS);
export const PHOENIX_PLUME_HP = 3; // hp of a wing or a tail plume
export const PHOENIX_SCORE = ROLES.armored.score; // points for a body shot down (a hurtAlien kill): the role the kit gives it is armored

const CENTRE_Y = SPAWN_Y + PHOENIX_VY * FALL_SECS; // the swoop's centre row
const centreX = (x0) => clamp(x0, FREE_ZONE.x0 + PHOENIX_SIDE, FREE_ZONE.x1 - PHOENIX_SIDE);
const DOWN = { x: 0, y: 1 };
const unit = (dx, dy) => {
  const d = Math.hypot(dx, dy);
  return d < EPS ? DOWN : { x: dx / d, y: dy / d };
};

// Where the ship is at the lock, as the aim: kept inside the free zone.
export const aimOf = ({ x, y }) => ({ x: clamp(x, FREE_ZONE.x0, FREE_ZONE.x1), y: clamp(y, FREE_ZONE.y0, FREE_ZONE.y1) });

const rearPoint = (x0) => ({ x: centreX(x0), y: CENTRE_Y });
const swoopAngle = (u) => (2 * Math.PI * u) / SWOOP_SECS;

// The body at its clock t (the 'phoenix' path): `aim` is null until the lock, and the body rears at the swoop's end whatever it is.
export function phoenixPos(t, x0, aim = null, y0 = null) {
  const cx = centreX(x0);
  if (t <= FALL_SECS && y0 !== null) return { x: x0 + ((cx - x0) * t) / FALL_SECS, y: y0 + ((CENTRE_Y - y0) * t) / FALL_SECS }; // a reborn bird climbs from its heap
  if (t <= FALL_SECS) return { x: cx, y: SPAWN_Y + PHOENIX_VY * t };
  const u = t - FALL_SECS;
  if (u <= SWOOP_SECS) return { x: cx + SWOOP_RX * Math.sin(2 * swoopAngle(u)), y: CENTRE_Y + SWOOP_RY * Math.sin(swoopAngle(u)) };
  const from = rearPoint(x0);
  const dive = u - SWOOP_SECS - STOOP_WARN;
  if (aim === null || dive <= 0) return from;
  const dir = unit(aim.x - from.x, aim.y - from.y);
  return { x: from.x + dir.x * STOOP_V * dive, y: from.y + dir.y * STOOP_V * dive };
}

// The unit way the bird faces at its clock t.
export function heading(t, x0, aim = null, y0 = null) {
  const u = t - FALL_SECS;
  if (u <= 0) return y0 === null ? DOWN : unit(0, CENTRE_Y - y0);
  if (u <= SWOOP_SECS) return unit(2 * SWOOP_RX * Math.cos(2 * swoopAngle(u)), SWOOP_RY * Math.cos(swoopAngle(u)));
  const from = rearPoint(x0);
  return aim === null ? DOWN : unit(aim.x - from.x, aim.y - from.y);
}

// Where part i is at the body's clock t: the body on its path, a wing across the heading, a plume behind the body.
export function partPos(i, t, x0, aim = null, y0 = null) {
  const b = phoenixPos(t, x0, aim, y0);
  if (i === 0) return b;
  const h = heading(t, x0, aim, y0);
  if (i <= 2) return { x: b.x + (i === 1 ? 1 : -1) * h.y * WING_DX, y: b.y - (i === 1 ? 1 : -1) * h.x * WING_DX };
  const back = TAIL_GAP * (i - 2);
  return { x: b.x - h.x * back, y: b.y - h.y * back };
}

// A phoenix of the course entry `e`: the body first, every part on the same clock.
export function spawnPhoenix(world, e) {
  const group = world.nextId;
  const role = ROLE[e.role];
  const born = e.reborn ? { reborn: true, y0: e.y0 } : {}; // risen from ash (course-ash.js): climbs from y0, scores and drops nothing
  for (let i = 0; i < PHOENIX_N; i++) {
    const hp = i === 0 ? PHOENIX_HP : PHOENIX_PLUME_HP;
    world.aliens.push({
      id: world.nextId++, role, ...partPos(i, 0, e.x, null, e.y0), hp, maxHp: hp, mode: 'path', path: 'phoenix', t: 0, x0: e.x, aim: null, pattern: e.pattern, group, i, ...born,
      ...(i === 0 ? { cool: ASH_WIND } : {}),
    });
  }
}

// The body has reached the lock: the whole group takes the ship's place, one shared record each.
function lock(world, body, all) {
  const aim = aimOf(aimPoint(world));
  for (const a of all) if (a.group === body.group) a.aim = { ...aim };
  emit(world, 'phoenixLock', { x: body.x, y: body.y, ax: aim.x, ay: aim.y });
}

// The body sheds ash: its cool counts down in view only, and at 0 ASH_N rain shots fall from it, side by side. No rng.
export function shed(world, body, dt) {
  if (!inView(body)) return;
  body.cool -= dt;
  if (body.cool > EPS) return;
  body.cool += ASH_COOL;
  addBullets(world, Array.from({ length: ASH_N }, (_, k) => ({
    pattern: 'rain', x: body.x + (k - (ASH_N - 1) / 2) * ASH_SPACING, y: body.y, vx: 0, vy: world.scale.bulletSpeed, r: RAIN_R, life: BULLET_LIFE,
  })));
  emit(world, 'fire', { side: 'enemy', id: body.id, role: body.role, x: body.x, y: body.y, pattern: 'rain' });
}

// The body has died (not left): every part folds with it, once, one pickup where it fell and the ash it leaves (neither for a reborn bird).
function fold(world, body, all) {
  for (const a of all) if (a.group === body.group) a.hp = 0;
  const reborn = body.reborn === true;
  emit(world, 'phoenixFold', { x: body.x, y: body.y, reborn });
  if (!reborn) dropTrophy(world, REBIRTH_T, body.x, body.y);
  if (!reborn) dropAsh(world, body.x, body.y); // a reborn bird rises once: no second heap
}

const leftTop = (a) => a.t > LOCK_T && a.y < SPAWN_Y; // a dive that aims up leaves through the top

// One tick of every phoenix, `dt` being the enemy time: a body that has just died folds its bird, then the parts fly on, the body locks and sheds.
// `gone` says whether a part has left the screen for good (course-air.js): it is retired with hp 0 and left set.
export function stepPhoenixes(world, dt, gone) {
  const all = world.aliens.filter((a) => a.path === 'phoenix' && a.elder !== true); // the elder flies by course-elder-phoenix.js
  if (all.length === 0) return;
  for (const body of all) if (body.i === 0 && body.hp <= 0 && !body.left) fold(world, body, all);
  for (const a of all) {
    if (a.hp <= 0) continue;
    a.t += dt;
    if (a.i === 0 && a.aim === null && a.t >= LOCK_T) lock(world, a, all);
    Object.assign(a, partPos(a.i, a.t, a.x0, a.aim, a.y0));
    if (gone(a) || leftTop(a)) Object.assign(a, { hp: 0, left: true });
    else if (a.i === 0) shed(world, a, dt);
  }
}
