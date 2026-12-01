import { TAU, segSegDist2 } from './math.js';
import { SHIP_R, fromOf } from './ship.js';
import { emit, prune } from './util.js';
import { inView } from './kinds.js';
import { CRANE } from './course-kinds.js';

// Bell cranes (world 22, Leg 5): a dock crane on a quay at the band's edge, a ground object { kind: 'crane', at, x, y, hp, side, half } whose
// arm swings across the band like a clock hand. `side` is the quay it stands on, -1 the left one (the arm reaches right) or 1 the right one.
// The arm's angle is a pure function of the scroll past the crane (dist - at), so the same scroll gives the same arm and the view and the
// rules read one place (armOf). It lies level inward at a quarter of CRANE_PERIOD and swings CRANE_SWING either way of that, up and down the
// screen; a bell hangs at its tip, and `half` counts the swing ends passed, so each end says 'craneClang' { x, y } (at the bell) once, while
// the crane is on the screen. A crane stands while it has hp; a broken one's arm has dropped: it rams and wipes nothing.
//   the arm rams    a ship whose move this tick came within SHIP_R of the arm's segment (ARM_W wide) loses a life through hitShip ('crane')
//   the arm wipes   ink (the line, a half-drawn loop) the arm's segment touches is rubbed out; a called dragon is not ink and is not touched
//   shots and the gun reach the arm and the pivot (course-shots.js); seeds, washes and loops treat it as round at the pivot (GROUND_R) and
//   ignore the arm, as they treat every round object (course-seed.js, course-run.js, course-lasso.js)

export const CRANE_L = 280; // px: the arm's reach from the pivot; a crane leaves BAND_MIN of the band open at full reach (the data rule)
export const ARM_W = 14; // px: the arm's width, for the ram, the ink and the shots
export const CRANE_SWING = 0.9; // rad: how far the arm swings either side of level
export const CRANE_PERIOD = 800; // px of scroll a whole swing there and back takes

const phase = (course, g) => (course.dist - g.at) / CRANE_PERIOD;
const standing = (g) => g.kind === CRANE && g.hp > 0;

// The arm of the crane g, from the pivot to the bell, in screen space: { x1, y1, x2, y2 }.
export function armOf(course, g) {
  const a = CRANE_SWING * Math.cos(TAU * phase(course, g));
  return { x1: g.x, y1: g.y, x2: g.x - g.side * CRANE_L * Math.cos(a), y2: g.y + CRANE_L * Math.sin(a) };
}

// How many swing ends the scroll has passed the crane by: a spawned crane starts its count here (course-ground.js).
export const endsOf = (course, g) => Math.floor(2 * phase(course, g));

// The standing crane whose arm the ship's move this tick touched (course-terrain.js), or undefined.
export function armRam(world) {
  const s = world.ship;
  const { x, y } = fromOf(s);
  const reach2 = (SHIP_R + ARM_W / 2) ** 2;
  return world.course.ground.find((g) => {
    if (!standing(g)) return false;
    const a = armOf(world.course, g);
    return segSegDist2(x, y, s.x, s.y, a.x1, a.y1, a.x2, a.y2) <= reach2;
  });
}

// Rub out the ink the standing cranes' arms touch (course.js, once the ground is where the scroll puts it).
export function wipeInk(world) {
  const { course } = world;
  if (course.line.length === 0) return;
  const arms = [];
  for (const g of course.ground) if (standing(g)) arms.push(armOf(course, g));
  if (arms.length === 0) return;
  const reach2 = (ARM_W / 2) ** 2;
  prune(course.line, (l) => arms.every((a) => segSegDist2(l.x1, l.y1, l.x2, l.y2, a.x1, a.y1, a.x2, a.y2) > reach2));
}

// Count the swing ends passed and ring the bell of each one the screen can see.
export function stepCranes(world) {
  const { course } = world;
  for (const g of course.ground) {
    if (!standing(g)) continue;
    const ends = endsOf(course, g);
    if (ends === g.half) continue;
    g.half = ends;
    if (!inView(g)) continue;
    const a = armOf(course, g);
    emit(world, 'craneClang', { x: a.x2, y: a.y2 });
  }
}
