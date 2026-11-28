import { emit } from './util.js';
import { SPAWN_Y } from './course-kinds.js';

// Gust lanes (world 22, Leg 4): bands of the land, level data `course.gusts`, [[at, h, v], ...] beside `walls`. A lane runs from `at` to
// `at + h` of scroll and pushes every enemy bullet inside it sideways at `v` px/s in enemy time (`slow`). A laser is a beam and is not pushed;
// the ship, its shots, its ink and the air craft are never pushed. It is a pure function of the scroll and the data: nothing is stored on the
// course, so there is nothing new to hash or to snapshot at a lantern. A course without `gusts` runs none of this.

export const GUST_V_MAX = 160; // px/s: the data rule's top speed of a lane, either way

const lanes = (world) => world.level.course.gusts ?? [];
const frontY = (world, at) => SPAWN_Y + world.course.dist - at; // a lane's lower edge, the one that comes down first (y = SPAWN_Y + dist - at, as the ground's)

// The sideways speed of the air at screen row y: the speed of the first lane that covers it, 0 outside every lane.
export function gustAt(world, y) {
  for (const [at, h, v] of lanes(world)) {
    const bottom = frontY(world, at);
    if (y <= bottom && y >= bottom - h) return v;
  }
  return 0;
}

// `from` is where the scroll stood before this tick's step: a lane's front comes onto the screen (y 0) when the scroll passes at - SPAWN_Y,
// and says 'gustIn' { v } once, on that tick.
export function stepGusts(world, slow, from = world.course.dist) {
  const all = lanes(world);
  if (all.length === 0) return;
  const { dist } = world.course;
  for (const [at, , v] of all) {
    const on = at - SPAWN_Y;
    if (from < on && on <= dist) emit(world, 'gustIn', { v });
  }
  for (const b of world.bullets) {
    if (b.life > 0 && b.pattern !== 'laser') b.x += gustAt(world, b.y) * slow;
  }
}
