import { ALIEN_R, MID_X, EPS } from './kinds.js';
import { SHIP_R, FREE_ZONE } from './ship.js';
import { ROLE } from './levels-2.js';
import { addBullets } from './aliens.js';
import { emitPattern } from './patterns.js';
import { dropTrophy, COIL_T } from './trophy.js';
import { clamp } from './math.js';
import { emit } from './util.js';
import { SPAWN_Y, SHOT_SECS, inView } from './course-kinds.js';
import { aimPoint } from './stealth.js';

// The Margin Dragons (world 22, Leg 5): DRAGON_N parts of grey paper, one air entry with the path 'dragon', built like the Kite Train
// (course-train.js). They sit in world.aliens like any air craft ({ id, role, hp, mode: 'path', path: 'dragon', t, x0, aim, group, i, ... }):
// group is the id of the head (the dragon's), i the part's place (0 the head). Part i flies the head's path DRAGON_GAP s behind the one before:
// its own clock starts at -i * DRAGON_GAP, so its place is a pure function of t, x0 and aim, and no rng is drawn.
//   the path   falls straight down from above the top edge at x0 for DRAGON_LOCK s; then the head takes the ship's place, `aim` { x, y }, clamped
//              so the whole coil lies in FREE_ZONE (one 'coilLock' { x, y, r } says so, the view draws the coil's pencil circle from it),
//              shared by every part; flies straight to the nearest point of the circle, once round it at COIL_R (the coil), and leaves straight
//              out from the circle at its entry point (EXIT_V, away from the centre, so it never crosses the ring or runs down the gap: the entry is in the
//              circle's upper half, so it goes up and out and is retired once past the top or a side edge). The body is shorter than the circle by at least DRAGON_GAP_MIN, so the ring never closes.
//   the breath only the head breathes, and only in view: BREATH_WIND s after it is in view, then every BREATH_COOL s, BREATH_N 'heavy' shots
//              fanned BREATH_SPREAD rad apart at the ship, within MAX_BULLETS; 'dragonBreath' { x, y } and the head's 'fire' say so. head.cool
//              is the s to the next breath (the view opens the jaw as it nears 0).
//   the hits   a body part has DRAGON_SCALE_HP, the head DRAGON_HEAD_HP; a shot is spent on the first part it meets (collide.js). The head at 0
//              folds every part (hp 0, no score, no kill) with one 'dragonFold' { x, y } and one drop, where the head died. A dragon that
//              leaves with its head alive drops nothing: its parts are retired (hp 0, left).

export const DRAGON_N = 14; // parts, the head included
export const DRAGON_GAP = 0.2; // s each part flies behind the one before it
export const DRAGON_LOCK = 1; // s after the head spawns that it takes the ship's place for the coil
export const DRAGON_VY = 300; // px/s the dragon falls at before the lock
export const COIL_R = 170; // px: the coil's radius
export const COIL_V = 240; // px/s along the coil
export const COIL_W = COIL_V / COIL_R; // rad/s
export const COIL_SECS = (2 * Math.PI * COIL_R) / COIL_V; // s the head takes once round
export const COIL_LOOP_MARGIN = 60; // px: a loop this much wider than the coil is the one a player draws round the head
export const APPROACH_V = 400; // px/s the head flies from the lock's end to the coil
export const EXIT_V = 480; // px/s it leaves at, straight out from the coil's circle at the point where it entered: away from the centre, never across the ring or down the gap
export const DRAGON_SLACK = 40; // px the ring's gap has beyond the ship and a part's disc
export const DRAGON_GAP_MIN = 2 * (SHIP_R + ALIEN_R) + DRAGON_SLACK; // px: the least between the head and the tail's centres
export const BREATH_WIND = 1; // s from the head being in view to its first breath
export const BREATH_COOL = 3.5; // s between one breath and the next
export const BREATH_N = 3; // heavy shots a breath
export const BREATH_SPREAD = 0.3; // rad between two shots of a breath
export const DRAGON_SCALE_HP = 3; // hp of a body part
export const DRAGON_HEAD_SECS = 2; // s of steady fire that fold the head
export const DRAGON_HEAD_HP = Math.round(DRAGON_HEAD_SECS / SHOT_SECS);
export const ELDER_N = 18; // parts of the Bell Mole's elder dragon, the head included
export const ELDER_RX = 480; // px: half the width of the ellipse it flies round its gates' centre: wider than the outer belfries' BELFRY_STEP (420), so its body passes under all three
export const ELDER_RY = 180; // px: half its height: the top stays on the screen
export const ELDER_HP = 2 * DRAGON_HEAD_HP; // hp of its head: twice a young dragon's
export const ELDER_W = COIL_V / Math.sqrt((ELDER_RX ** 2 + ELDER_RY ** 2) / 2); // rad/s it circles at: about COIL_V along the ellipse

const LOCK_POINT_Y = SPAWN_Y + DRAGON_VY * DRAGON_LOCK;
const FIT = { x0: FREE_ZONE.x0 + COIL_R, x1: FREE_ZONE.x1 - COIL_R, y0: FREE_ZONE.y0 + COIL_R, y1: FREE_ZONE.y1 - COIL_R };

// Where the coil runs for a ship at (x, y): its centre, kept inside the free zone.
export const coilCentre = ({ x, y }) => ({ x: clamp(x, FIT.x0, FIT.x1), y: clamp(y, FIT.y0, FIT.y1) });

const fallPos = (u, x0) => ({ x: x0, y: SPAWN_Y + DRAGON_VY * u });
const onCoil = (aim, a) => ({ x: aim.x + COIL_R * Math.cos(a), y: aim.y + COIL_R * Math.sin(a) });

// The coil of a part that fell at x0 and locked on `aim`: where it enters the circle (angle th, point entry), where the fall ended, and the part's own
// clocks t1 (it reaches the circle) and t2 (it has been once round it). The view draws the pencil circle until the last part's t2.
export function coilTimes(x0, aim) {
  const th = Math.atan2(LOCK_POINT_Y - aim.y, x0 - aim.x);
  const [from, entry] = [fallPos(DRAGON_LOCK, x0), onCoil(aim, th)];
  const t1 = DRAGON_LOCK + Math.hypot(entry.x - from.x, entry.y - from.y) / APPROACH_V;
  return { th, from, entry, t1, t2: t1 + COIL_SECS };
}

// Where a part is at its own clock t (the 'dragon' path): `aim` is null until the lock, and a part earlier than the lock falls whatever it is.
export function dragonPos(t, x0, aim = null) {
  if (aim === null || t <= DRAGON_LOCK) return fallPos(t, x0);
  const { th, from, entry, t1, t2 } = coilTimes(x0, aim);
  if (t <= t1) {
    const k = (t - DRAGON_LOCK) / (t1 - DRAGON_LOCK);
    return { x: from.x + (entry.x - from.x) * k, y: from.y + (entry.y - from.y) * k };
  }
  if (t <= t2) return onCoil(aim, th + (x0 < MID_X ? 1 : -1) * COIL_W * (t - t1));
  return { x: entry.x + Math.cos(th) * EXIT_V * (t - t2), y: entry.y + Math.sin(th) * EXIT_V * (t - t2) };
}

// Where an elder's part is at its own clock t: it falls down the circle's right edge to the centre's row, then circles it for good.
export function orbitPos(t, { x, y }) {
  const tIn = (y - SPAWN_Y) / DRAGON_VY;
  if (t <= tIn) return { x: x + ELDER_RX, y: SPAWN_Y + DRAGON_VY * t };
  const a = ELDER_W * (t - tIn);
  return { x: x + ELDER_RX * Math.cos(a), y: y + ELDER_RY * Math.sin(a) };
}

// The Bell Mole's elder (course-hold.js, on the tick the scroll stops): ELDER_N parts on the orbit round `orbit`, each carrying it and `elder`,
// the head with ELDER_HP and its breath. It never locks, never leaves and is fed no rng; the hold's rules count it as one flight.
export function spawnElder(world, orbit) {
  const group = world.nextId;
  for (let i = 0; i < ELDER_N; i++) {
    const hp = i === 0 ? ELDER_HP : DRAGON_SCALE_HP;
    const t = -i * DRAGON_GAP;
    world.aliens.push({
      id: world.nextId++, role: ROLE.u, ...orbitPos(t, orbit), hp, maxHp: hp, mode: 'path', path: 'dragon', t, x0: orbit.x + ELDER_RX, aim: null,
      pattern: 'heavy', group, i, elder: true, orbit: { ...orbit }, ...(i === 0 ? { cool: BREATH_WIND } : {}),
    });
  }
}

// A dragon of the course entry `e`: the head first, each part on its own clock.
export function spawnDragon(world, e) {
  const group = world.nextId;
  const role = ROLE[e.role];
  for (let i = 0; i < DRAGON_N; i++) {
    const hp = i === 0 ? DRAGON_HEAD_HP : DRAGON_SCALE_HP;
    const t = -i * DRAGON_GAP;
    world.aliens.push({
      id: world.nextId++, role, ...dragonPos(t, e.x), hp, maxHp: hp, mode: 'path', path: 'dragon', t, x0: e.x, aim: null, pattern: e.pattern, group, i,
      ...(i === 0 ? { cool: BREATH_WIND } : {}),
    });
  }
}

// The head has reached the lock: the whole group takes the coil's centre, one shared record each.
function lock(world, head, all) {
  const aim = coilCentre(aimPoint(world));
  for (const a of all) if (a.group === head.group) a.aim = { ...aim };
  emit(world, 'coilLock', { ...aim, r: COIL_R });
}

// The head breathes: its cool counts down in view only, and at 0 BREATH_N heavy shots leave its mouth, fanned about the aim at the ship.
function breathe(world, head, dt) {
  if (!inView(head)) return;
  head.cool -= dt;
  if (head.cool > EPS) return;
  head.cool += BREATH_COOL;
  const [aimed] = emitPattern(head.pattern, head, aimPoint(world), { speed: world.scale.bulletSpeed }, world.rng);
  const shots = Array.from({ length: BREATH_N }, (_, k) => {
    const turn = (k - (BREATH_N - 1) / 2) * BREATH_SPREAD;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return { ...aimed, breath: true, vx: aimed.vx * c - aimed.vy * s, vy: aimed.vx * s + aimed.vy * c };
  });
  addBullets(world, shots);
  emit(world, 'dragonBreath', { x: head.x, y: head.y });
  emit(world, 'fire', { side: 'enemy', id: head.id, role: head.role, x: head.x, y: head.y, pattern: head.pattern });
}

// The head has died (not left): every part folds with it, once, and the dragon drops one pickup where the head was.
function fold(world, head, all) {
  for (const a of all) if (a.group === head.group) a.hp = 0;
  emit(world, 'dragonFold', { x: head.x, y: head.y });
  dropTrophy(world, COIL_T, head.x, head.y);
}

// One tick of every dragon, `dt` being the enemy time: a head that has just died folds its dragon, then the parts fly on, the head locks the coil
// and breathes. `gone` says whether a part has left the screen for good (course-air.js): it is retired with hp 0 and left set.
export function stepDragons(world, dt, gone) {
  const all = world.aliens.filter((a) => a.path === 'dragon');
  if (all.length === 0) return;
  for (const head of all) if (head.i === 0 && head.hp <= 0 && !head.left) fold(world, head, all);
  for (const a of all) {
    if (a.hp <= 0) continue;
    a.t += dt;
    if (a.i === 0 && a.aim === null && !a.orbit && a.t >= DRAGON_LOCK) lock(world, a, all);
    Object.assign(a, a.orbit ? orbitPos(a.t, a.orbit) : dragonPos(a.t, a.x0, a.aim));
    if (!a.orbit && (gone(a) || (a.t > DRAGON_LOCK && a.y < SPAWN_Y))) Object.assign(a, { hp: 0, left: true });
    else if (a.i === 0) breathe(world, a, dt);
  }
}
