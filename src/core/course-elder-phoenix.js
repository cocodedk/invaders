import { ROLE } from './levels-2.js';
import { dropPickup } from './powerups.js';
import { emit } from './util.js';
import { SPAWN_Y, ASH } from './course-kinds.js';
import { PHOENIX_VY, PHOENIX_HP, PHOENIX_PLUME_HP, TAIL_GAP, ASH_WIND, shed } from './course-phoenix.js';
import { dropAsh } from './course-ash.js';

// The Great Kiln's elder phoenix (world 22, Leg 6), the Bell Mole's elder dragon's kin (course-dragon.js): a hold with `elder: 'phoenix'` brings one
// on the tick the scroll stops (course-hold.js). ELDER_PHOENIX_N parts of grey fire-bird in world.aliens, path 'phoenix', each carrying `elder: true`
// and the `orbit` { x, y } it circles (the gates' centre as they stand when the scroll stops): the body i = 0, the inner wings i = 1 and 2 and the outer
// wings i = 3 and 4, ELDER_WING_DX and twice that either side across the heading, the tail plumes i = 5 and 6 trailing TAIL_GAP and twice that.
// Every part shares the body's clock t; its place is a pure function of t and the orbit, so no rng is drawn. It falls down the ellipse's right edge to
// the centre's row, then circles for good: it never locks, never stoops, never leaves. Only the body sheds ash, as a young phoenix's (course-phoenix.js).
// It counts as one flight (course-hold.js) and no other flight comes while it lives. The ring of fire never cuts it (course-firebird.js: elder).
// Downed (the body at 0) every part folds with one 'phoenixFold' and one drop, and its heap falls on the orbit's centre, an 'ash' that is marked `elder`:
// it stirs and rises as any heap, but the break of the hold takes every heap away with the elder (clearElderAsh).

export const ELDER_PHOENIX_N = 7; // parts, the body included
export const ELDER_PHOENIX_HP = 2 * PHOENIX_HP; // hp of the body: twice a young phoenix's
export const ELDER_PHOENIX_PLUME_HP = 2 * PHOENIX_PLUME_HP; // hp of a wing or a plume
export const ELDER_PHOENIX_RX = 480; // px: half the width of the ellipse: wider than the outer gates' distance from the centre, so it passes under all three
export const ELDER_PHOENIX_RY = 160; // px: half its height: the top stays on the screen
export const ELDER_WING_DX = 55; // px the inner wings sit from the body, across the heading; the outer wings twice that
export const ELDER_PHOENIX_V = 240; // px/s along the ellipse, about
export const ELDER_PHOENIX_W = ELDER_PHOENIX_V / Math.sqrt((ELDER_PHOENIX_RX ** 2 + ELDER_PHOENIX_RY ** 2) / 2); // rad/s it circles at
export const ELDER_PHOENIX_TOP = ELDER_PHOENIX_RY + 2 * ELDER_WING_DX; // px from the orbit's centre row to the highest of its parts

const WINGS = 4; // parts 1 to 4 are wings
const DOWN = { x: 0, y: 1 };
const fallTime = (orbit) => (orbit.y - SPAWN_Y) / PHOENIX_VY;

// The body at its clock t: down the ellipse's right edge to the centre's row, then round it.
export function elderPos(t, orbit) {
  if (t <= fallTime(orbit)) return { x: orbit.x + ELDER_PHOENIX_RX, y: SPAWN_Y + PHOENIX_VY * t };
  const a = ELDER_PHOENIX_W * (t - fallTime(orbit));
  return { x: orbit.x + ELDER_PHOENIX_RX * Math.cos(a), y: orbit.y + ELDER_PHOENIX_RY * Math.sin(a) };
}

// The unit way it faces: down while it falls, then along the ellipse.
function elderHeading(t, orbit) {
  if (t <= fallTime(orbit)) return DOWN;
  const a = ELDER_PHOENIX_W * (t - fallTime(orbit));
  const [vx, vy] = [-ELDER_PHOENIX_RX * Math.sin(a), ELDER_PHOENIX_RY * Math.cos(a)];
  const d = Math.hypot(vx, vy);
  return { x: vx / d, y: vy / d };
}

// Where part i is at the body's clock t.
export function elderPartPos(i, t, orbit) {
  const b = elderPos(t, orbit);
  if (i === 0) return b;
  const h = elderHeading(t, orbit);
  if (i <= WINGS) {
    const side = i % 2 === 1 ? 1 : -1;
    const reach = ELDER_WING_DX * Math.ceil(i / 2);
    return { x: b.x + side * h.y * reach, y: b.y - side * h.x * reach };
  }
  const back = TAIL_GAP * (i - WINGS);
  return { x: b.x - h.x * back, y: b.y - h.y * back };
}

// The elder of the hold, on the tick the scroll stops: ELDER_PHOENIX_N parts on the orbit round `orbit`.
export function spawnElderPhoenix(world, orbit) {
  const group = world.nextId;
  for (let i = 0; i < ELDER_PHOENIX_N; i++) {
    const hp = i === 0 ? ELDER_PHOENIX_HP : ELDER_PHOENIX_PLUME_HP;
    world.aliens.push({
      id: world.nextId++, role: ROLE.a, ...elderPartPos(i, 0, orbit), hp, maxHp: hp, mode: 'path', path: 'phoenix', t: 0, x0: orbit.x + ELDER_PHOENIX_RX,
      aim: null, pattern: 'rain', group, i, elder: true, orbit: { ...orbit }, ...(i === 0 ? { cool: ASH_WIND } : {}),
    });
  }
}

// The body has died: every part folds with it, once, one pickup where it fell, and its heap falls on the orbit's centre.
function fold(world, b, all) {
  for (const a of all) if (a.group === b.group) a.hp = 0;
  b.folded = true;
  emit(world, 'phoenixFold', { x: b.x, y: b.y, reborn: false });
  dropPickup(world, b);
  dropAsh(world, b.orbit.x, b.orbit.y, b.orbit.x).elder = true;
}

// One tick of the elder, `dt` being the enemy time: a body that has just died folds, then the parts fly on and the body sheds.
export function stepElderPhoenix(world, dt) {
  const all = world.aliens.filter((a) => a.elder === true && a.path === 'phoenix');
  if (all.length === 0) return;
  for (const b of all) if (b.i === 0 && b.hp <= 0 && !b.folded) fold(world, b, all);
  for (const a of all) {
    if (a.hp <= 0) continue;
    a.t += dt;
    Object.assign(a, elderPartPos(a.i, a.t, a.orbit));
    if (a.i === 0) shed(world, a, dt);
  }
}

// The break of the hold takes every heap away with the elder, a reborn bird's too (the aliens go with the flood, course-hold.js washAway).
export function clearElderAsh(world) {
  for (const g of world.course.ground) if (g.kind === ASH) g.hp = 0;
}
