// World 22, Leg 7: the Thirty-Feather Bird's flyovers (view only). A course's `flyovers` is a list of [at, fromX, toX] (levels-8-kit.js flyover): as the
// scroll passes `at` (the row `at` at the top of the screen, `dist` = at - SPAWN_Y) the bird crosses high above the play at FLYOVER_Y, from fromX to toX
// over FLYOVER_SECS of scroll, small and whole (the fight's drawing, course-bird-view.js), and FLYOVER_DROPS feathers peel off it at even shares of the
// crossing and drift down, a kind of Hush in turn, so the bird is seen bringing the stretch's new Hush where they fall. Everything is a pure function of the
// course's data and `dist`: a frozen frame or a replay draws the same sky. It hurts nothing and nothing hurts it; nothing here writes the world.
import { FLYOVER_SECS } from '../core/levels-8-kit.js';
import { FEATHERS } from '../core/course-bird.js';
import { HOLD_Y } from '../core/course-hold.js';
import { SPAWN_Y } from '../core/course-kinds.js';
import { HUD_BOTTOM, HEIGHT } from '../core/kinds.js';
import { TAU } from '../core/math.js';
import { FEATHER_SIZE, FEATHER_KINDS, featherSprite } from './course-sprites-bird.js';
import { drawFigure, wholeBird, liftOf } from './course-bird-view.js';

export const FLYOVER_Y = (HUD_BOTTOM + HOLD_Y) / 2; // screen y of the crossing: below the HUD's panels, above where a hold stands
export const FLYOVER_SCALE = 0.45; // the bird's size up there, of its size in the fight
export const FLYOVER_DROPS = 5; // feathers it sheds a crossing, one of each kind
const DRIFT = { vy: 150, sway: 24, rate: 2.2, spin: 1.6 }; // a peeled feather: px/s it sinks, px and rad/s it swings, rad/s it turns
const FEATHER_SCALE = 0.6; // a peeled feather's size, of a feather on the fight's bird

const startOf = ([at]) => at - SPAWN_Y; // the dist at which a crossing starts
const spanOf = (course) => course.speed * FLYOVER_SECS; // px of scroll a crossing takes

// The crossing under way at `dist`: { f (the flyover), k (0 to 1 across) } or null.
function crossing(course, dist) {
  for (const f of course?.flyovers ?? []) {
    const k = (dist - startOf(f)) / spanOf(course);
    if (k >= 0 && k <= 1) return { f, k };
  }
  return null;
}

// The bird's place on its crossing at `dist`: { x, y, k } or null when no crossing is under way.
export function flyoverAt(course, dist) {
  const c = crossing(course, dist);
  if (!c) return null;
  const [, fromX, toX] = c.f;
  return { x: fromX + (toX - fromX) * c.k, y: FLYOVER_Y, k: c.k };
}

// Where the peeled feathers are at `dist`: [{ x, y, kind, a }], each from the moment it peels until it has sunk off the bottom of the screen.
export function featherDrops(course, dist) {
  const drops = [];
  for (const f of course?.flyovers ?? []) {
    const [, fromX, toX] = f;
    for (let j = 0; j < FLYOVER_DROPS; j++) {
      const k = (j + 1) / (FLYOVER_DROPS + 1);
      const age = (dist - startOf(f) - k * spanOf(course)) / course.speed; // s since it peeled
      const y = FLYOVER_Y + DRIFT.vy * age;
      if (age < 0 || y > HEIGHT + FEATHER_SIZE) continue;
      drops.push({ x: fromX + (toX - fromX) * k + DRIFT.sway * Math.sin(DRIFT.rate * age + j), y, kind: FEATHER_KINDS[j % FEATHER_KINDS.length], a: DRIFT.spin * age + j });
    }
  }
  return drops;
}

export function drawFlyovers(ctx, world, t) {
  const course = world.level?.course;
  if (!course?.flyovers || !world.course) return;
  const { dist } = world.course;
  for (const d of featherDrops(course, dist)) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.a);
    ctx.scale(FEATHER_SCALE, FEATHER_SCALE);
    ctx.drawImage(featherSprite(d.kind), -FEATHER_SIZE / 2, -FEATHER_SIZE / 2);
    ctx.restore();
  }
  const c = crossing(course, dist);
  if (!c) return;
  const [, fromX, toX] = c.f;
  const shed = Math.floor(c.k * (FLYOVER_DROPS + 1)); // the feathers that have peeled so far
  const rot = (toX >= fromX ? -1 : 1) * (TAU / 4); // the bird faces down in the fight: a quarter turn faces it along its way
  const p = flyoverAt(course, dist);
  drawFigure(ctx, wholeBird(p.x, p.y, rot, FLYOVER_SCALE, { lift: liftOf({}, t), feathers: FEATHERS - Math.min(shed, FLYOVER_DROPS) }));
}
