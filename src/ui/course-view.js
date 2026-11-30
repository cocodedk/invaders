// The ground of a course (world 22), drawn where the other worlds draw their sky and layers (view.js, for a level with a course), plain as the mockup:
//   buildCourseView(seed) -> cv     the view's state: the strips of land (course-land.js), baked as the scroll brings them in
//   drawCourse(ctx, cv, world, t)   the ground under the field's craft, back to front: the rock's tan either side of the band, the land slid down
//                                   by the scroll over it (pencil on parchment, the colour the seeds have brought back stamped into it, the rock
//                                   cut out of it with its contour lines pencilled in the hole: course-land-rock.js), the rock's pencilled edge,
//                                   the things that stand on the ground (course-objects.js), the ship's line hanging over them
//                                   (course-line-view.js), the seeds in the air and the sight of the next one
//   wallRows(courseData, dist) -> [{ at, y, left, right }]   the band at the rows the rock's edge is drawn through, top of the screen first
// Everything is placed from `world.course.dist`, the scroll, and from the course's own data and lists, never from a clock, so one world
// gives one picture (t only moves an eye). The screen row y is at = dist + SPAWN_Y - y of the course, which is what bandAt answers to
// and what the collision asks (course-terrain.js), so the rock drawn is the rock that rams. Pi 4: no gradients per frame, no shadow
// blur, a few hundred path operations at most (the rock's fill and edge are the bulk of them; its contours are baked into the strips).
import { W, H } from './sprites.js';
import { TAU } from '../core/math.js';
import { bandAt } from '../core/course-terrain.js';
import { MID_Y, HEIGHT } from '../core/kinds.js';
import { SPAWN_Y } from '../core/course-kinds.js';
import { SEED_REACH, SEED_FALL } from '../core/course-seed.js';
import { drawObjects } from './course-objects.js';
import { drawCourseLine } from './course-line-view.js';
import { drawCoal } from './course-fire-view.js';
import { createLand, drawLand } from './course-land.js';
import { drawGusts } from './course-gust-view.js';
import { PAL, SHADOW_DEEP, pencil } from './wander-kit.js';
import { edgeOf, SIDES } from './course-land-rock.js';
import { LINE_INK, LINE_WIDTH } from './course-land-end.js';
import { landOf, landAt, landShares } from './course-lands.js';

export const WALL_STEP = 32; // px of the course (of `at`) between the rows the rock's edge is drawn through, besides one row on every keyframe
const SEED_DROP = 80; // px above the ground a seed starts its fall
const SIGHT_R = 30; // px: the dashed ring where the next seed would land
const DASH = [6, 7];
const SOLID = [];

export const buildCourseView = (seed = 1) => ({ land: createLand(seed) });

// The rows are fixed to the course, not to the screen: a row at every multiple of WALL_STEP in `at` and one on each keyframe of the walls in
// view, from one row above the screen to one below. The band is straight between two keyframes, so a polygon through them is the rock exactly,
// and as the scroll carries the rows down they keep their corners (rows fixed to the screen would cut a corner by a different amount every frame).
export function wallRows(courseData, dist) {
  const top = dist + SPAWN_Y + WALL_STEP; // the `at` of a row one step above the screen, and of one below:
  const bottom = dist + SPAWN_Y - H - WALL_STEP;
  const ats = new Set();
  for (let at = Math.ceil(top / WALL_STEP) * WALL_STEP; at >= bottom - WALL_STEP; at -= WALL_STEP) ats.add(at);
  for (const [at] of courseData.walls ?? []) if (at < top && at > bottom) ats.add(at);
  return [...ats].sort((p, q) => q - p).map((at) => ({ at, y: dist + SPAWN_Y - at, ...bandAt(courseData, at) }));
}

// A line along the rock's edge, broken wherever it is off the screen.
function along(ctx, rows, side) {
  let on = false;
  ctx.beginPath();
  for (const r of rows) {
    const x = edgeOf(r, side);
    if (side < 0 ? x <= 0 : x >= W) {
      on = false;
      continue;
    }
    if (on) ctx.lineTo(x, r.y);
    else ctx.moveTo(x, r.y);
    on = true;
  }
  ctx.stroke();
}

// The rock on one side (side -1 the left, 1 the right): a filled polygon out to the screen's edge, drawn under the land, whose strips have the rock cut
// out of them (course-land-rock.js) so the tan shows through, and its edge pencilled over the land. Only the sides with rock are drawn (drawCourse picks them).
const open = (rows, side) => rows.every((r) => edgeOf(r, side) === (side < 0 ? 0 : W)); // the band is open on this side

function rockFill(ctx, rows, side, fill) {
  const wall = side < 0 ? 0 : W;
  ctx.beginPath();
  ctx.moveTo(wall, rows[0].y);
  for (const r of rows) ctx.lineTo(edgeOf(r, side), r.y);
  ctx.lineTo(wall, rows[rows.length - 1].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function rockEdge(ctx, rows, side) {
  ctx.strokeStyle = pencil(LINE_INK);
  ctx.lineWidth = LINE_WIDTH;
  along(ctx, rows, side);
}

// A seed falls onto the spot it was dropped on (it is fixed to the ground there): its shadow grows as it comes down.
function seeds(ctx, course) {
  for (const s of course.seeds) {
    const y = SPAWN_Y + course.dist - s.at;
    const k = Math.max(0, s.t / SEED_FALL); // 1 as it is dropped, 0 as it lands
    ctx.fillStyle = SHADOW_DEEP;
    ctx.beginPath();
    ctx.ellipse(s.x, y, 10 - 4 * k, 6 - 2 * k, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s.x, y - k * SEED_DROP, 4 + 3 * k, 0, TAU);
    ctx.fillStyle = PAL.gold;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = PAL.goldDeep;
    ctx.stroke();
  }
}

// Where a seed would land, shown while the ship has the ability and is alive.
function sight(ctx, { ship, course }) {
  if (!ship.alive || !course.abilities.includes('seed')) return;
  ctx.setLineDash(DASH);
  ctx.strokeStyle = PAL.goldDeep;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y - SEED_REACH, SIGHT_R, 0, TAU);
  ctx.stroke();
  ctx.setLineDash(SOLID);
}

export function drawCourse(ctx, cv, world, t) {
  const { course } = world;
  const rows = wallRows(world.level.course, course.dist);
  const land = landOf(landAt(world.level.course, SPAWN_Y + course.dist - MID_Y)); // the land under the screen's middle; view only: the core never reads the land key
  const sides = SIDES.filter((side) => !open(rows, side)); // the sides with rock
  for (const side of sides) rockFill(ctx, rows, side, land.rock);
  drawLand(ctx, cv.land, world);
  for (const side of sides) rockEdge(ctx, rows, side);
  for (const [id, share] of landShares(world.level.course, SPAWN_Y + course.dist - HEIGHT, SPAWN_Y + course.dist)) landOf(id).back?.(ctx, course, t, world.ship, share); // Leg 6: the warm night, under every threat, and a few fireflies, faded by the share of the screen that is kilns
  drawGusts(ctx, world, t);
  drawObjects(ctx, world, t);
  drawCourseLine(ctx, course);
  drawCoal(ctx, course, t); // Leg 6: the ember eating the line
  seeds(ctx, course);
  sight(ctx, world);
}
