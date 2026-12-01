import { segDist2, segBoxDist2, segSegDist2, boxGap } from './math.js';
import { isArc, inView } from './kinds.js';
import { MUZZLE } from './ship.js';
import { BEAM_W, BEAM_DPS } from './weapons.js';
import { BOXES, CRANE } from './course-kinds.js';
import { ARM_W, armOf } from './course-crane.js';
import { bounceShard } from './course-shard.js';
import { GROUND_R, canHurt, hurtGround, burnGround } from './course-ground.js';
import { chainFrom } from './chain.js';

// The ship's gun against the ground (world 22 only: stepPlay calls gunVsGround when the world has a course). The owner's rule
// (2026-11-22): every ground object that stands is an enemy's and can be shot, the stones asleep, the pillars and the thorns too, so the gun
// and the beam hurt each kind that is in GROUND_SCORE while it has hp and is on the screen, as the seeds and the bomb do (a
// target above the top edge, which the player cannot see, takes nothing). A lantern (a checkpoint) and the valley's walls are no
// enemy's: shots fly over them. Two things hurt a ground object, both through hurtGround:
//   a gun shot   every live ship shot that has not been spent on an air craft (collide.js, which runs first) is spent on the first
//                ground object its path touched this tick, nearest to where the path began, and deals its dmg (1 if it has none).
//                A round object is touched within GROUND_R of the path and the shot's own radius, a box (a pillar, a thorn piece) across its box. The trident's
//                bolt (world 15) is not spent: it hurts every one it crossed that it has not hurt before, once (s.pierced), as
//                collide.js pierceAliens does. Every other shot, the side guns' and the spread's included, is the same
//   the beam     while the laser power's beam is on (weapons.js stepBeam sets ship.beam this tick), every ground object in its column
//                above the muzzle collects BEAM_DPS a second in g.burn (damage.js drip does the same for aliens) and loses one hp for
//                each whole point. Nothing stops it: what stands in front does not shield what stands behind
// The ground's y is the one the last tick's scroll gave it (stepCourse places it after this), a tick of scroll, a few px, old.

const hurtable = (g) => canHurt(g) && inView(g);
// The ground a weapon may hurt this tick: standing, on screen; none outside a course.
export const standingGround = (world) => (world.course?.ground ?? []).filter(hurtable);
export const reachOf = (g) => (BOXES.includes(g.kind) ? { x: g.w / 2, y: g.h / 2 } : { x: GROUND_R, y: GROUND_R }); // how far it reaches from its centre

// How far the ground object `g` is from the point `p` (0 inside its reach, a box or a disc).
export const groundGap = (g, p) => {
  const r = reachOf(g);
  return boxGap(g, p, 2 * r.x, 2 * r.y);
};
// How far an air craft, a wreck or a boss part `t` is from `p`: a part is a box, the rest discs of radius `reach`.
export const bodyGap = (t, p, reach = 0) => (t.part ? boxGap(t, p, t.w, t.h) : Math.hypot(t.x - p.x, t.y - p.y) - reach);

// Did the shot `s`, which flew from (px, py) to where it is this tick, touch the object `g`?
function touches(s, px, py, g, course) {
  if (g.kind === CRANE) { // the pivot disc or the arm's segment (Leg 5, course-crane.js)
    const a = armOf(course, g);
    return segDist2(px, py, s.x, s.y, g.x, g.y) <= (GROUND_R + s.r) ** 2 || segSegDist2(px, py, s.x, s.y, a.x1, a.y1, a.x2, a.y2) <= (ARM_W / 2 + s.r) ** 2;
  }
  if (BOXES.includes(g.kind)) return segBoxDist2(px, py, s.x, s.y, g.x, g.y, g.w, g.h) <= s.r ** 2;
  return segDist2(px, py, s.x, s.y, g.x, g.y) <= (GROUND_R + s.r) ** 2;
}

const far = (g, px, py) => (g.x - px) ** 2 + (g.y - py) ** 2; // squared distance from where the shot's path began
const reaches = (g, s, px, py, course) => g.hp > 0 && !s.pierced?.includes(g.id) && touches(s, px, py, g, course);

function shotsVsGround(world, dt, standing) {
  for (const s of world.shots) {
    if (s.life <= 0 || isArc(s)) continue; // the sound wave hurts the ground its own way (sonic.js)
    const px = s.x - s.vx * dt;
    const py = s.y - s.vy * dt;
    if (!s.trident) {
      let first = null; // the nearest one touched, the first of a tie
      let best = Infinity;
      for (const g of standing) {
        if (!reaches(g, s, px, py, world.course)) continue;
        const d = far(g, px, py);
        if (d < best) [first, best] = [g, d];
      }
      if (!first) continue;
      s.life = 0;
      hurtGround(world, first, s.dmg ?? 1);
      bounceShard(world, first, s);
      if (s.chain) chainFrom(world, first, s.dmg ?? 1); // the lightning forks from the ground too (chain.js)
      continue;
    }
    for (const g of standing.filter((o) => reaches(o, s, px, py, world.course)).sort((a, b) => far(a, px, py) - far(b, px, py))) {
      s.pierced.push(g.id);
      hurtGround(world, g, s.dmg ?? 1);
      bounceShard(world, g, s);
    }
  }
}

function beamVsGround(world, dt, standing) {
  const ship = world.ship;
  if (!ship.beam) return;
  const top = ship.y - MUZZLE;
  for (const g of standing) {
    const reach = reachOf(g);
    if (g.hp <= 0 || g.y - reach.y >= top || Math.abs(g.x - ship.x) > BEAM_W / 2 + reach.x) continue;
    burnGround(world, g, BEAM_DPS * dt);
  }
}

// One tick, after collide.js and before the course steps: the shots first, then the beam. `dt` is real time, the player's.
export function gunVsGround(world, dt) {
  const standing = standingGround(world); // built once: the shots may break some, which the beam then skips by their hp
  if (standing.length === 0) return;
  shotsVsGround(world, dt, standing);
  beamVsGround(world, dt, standing);
}
