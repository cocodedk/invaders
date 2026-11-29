import { WIDTH, HEIGHT, EPS, TICK } from './kinds.js';
import { COOLDOWN } from './ship.js';

// What more than one module of a course (world 22) reads: constants and one test. A leaf: it takes only from
// kinds.js and ship.js (the gun's cooldown), neither of which reads a course module, so course.js, course-air.js,
// course-ground.js and whatever the later tasks add can all take from it without a cycle.

export const LINE_STEP = 16; // px: one segment of the player's line (course-line.js); here so the lasso (course-lasso.js) can read it without a cycle
export const SPAWN_Y = -80; // screen y of a thing on the tick dist reaches its `at`: just above the top edge
export const rowAt = (course, at) => SPAWN_Y + course.dist - at; // the screen row of scroll position `at` (the same sum gives `at` from a row)
export const GROUND_MARGIN = -SPAWN_Y; // px below the screen a ground object may sink before it is dropped
export const CROSS_Y = 260; // screen y a crossing air craft starts at, beyond the side edge it comes from

// The data rules of a course (test/core/course-fair-kit.js checks a level's data against them) and the par, which is computed from the data:
export const BAND_MIN = 300; // px: the widest free gap between the walls, the pillars and the hedges that leave a gap is never narrower than this, at any row
export const THORN_SLACK = 24; // px: a thorn piece is at least 2 * SHIP_R + THORN_SLACK wide, so the gap one broken piece leaves lets the ship through with room to spare
export const RESPAWN_SAFE = 2; // s of scroll after a checkpoint is reached in which nothing spawns (the blinking is INVULN, 1.5 s, and ends inside it)
export const WALL_SLOPE_MAX = 1; // px a wall edge may move per px of scroll: the walls are tested at the ship's centre row, so a steeper edge hides rock from its disc (R21)
export const HOLD_PAR = 20; // s a hold adds to its leg's par: the time to break its gates (pars.js parOf)
export const END_RUN = 600; // px of scroll a leg that ends on its hold runs on past the hold's stop, about 3 s at Leg 1's 200 px/s: the scroll goes on once the gates have fallen, the ship flies into the blank land past them, and the leg clears at the end of it (a leg's length is the stop plus this)

// How long steady fire from the base gun takes to break each kind of ground object, s (the owner's first pass, 2026-11-22: the shots
// break everything on the ground now, and with auto-fire on a gate of 6-8 hp fell in about a second). A shot takes 1 hp, so a kind's
// hp is its seconds over SHOT_SECS, the time between two shots as the gun really fires them (whole ticks, ship.js shoots on the first
// tick its cooldown is within EPS of 0). Leg 1 (levels-8.js) and the defaults of course-ground.js read hpFor, so a change is one line.
export const TURRET = 'turret'; // the kind of a turret: it fires at the ship while it is in view (course-ground.js)
export const CRANE = 'crane'; // the kind of a bell crane (Leg 5, course-crane.js): a swinging arm on a quay
export const ASH = 'ash'; // the kind of a phoenix's ash heap (Leg 6, course-ash.js): round, never rams, rises again unless put out
export const STACK = 'stack'; // the kind of a kiln stack (Leg 6, course-stack.js): a brick chimney, a box whose spark plume catches the ink
export const BREAK_SECS = { stone: 0.5, turret: 1, pillar: 2, gate: 3, thorn: 0.4, shard: 1, [CRANE]: 2, [ASH]: 1, [STACK]: 2 };
export const SHOT_SECS = Math.ceil((COOLDOWN - EPS) / TICK) * TICK;
export const hpFor = (kind) => Math.round(BREAK_SECS[kind] / SHOT_SECS);

// The ground kinds that are a box { x, y, w, h }, (x, y) its centre: they ram the ship while they stand (course-terrain.js) and the shots reach them
// across their box (course-shots.js). A pillar is the first, a piece of a thorn hedge (Leg 2) the second.
export const THORN = 'thorn'; // the kind of a piece of a thorn hedge (Leg 2)
export const SHARD = 'shard'; // the kind of a mirror shard (Leg 3): round, never rams, throws a shot back (course-shard.js)
export const SHARD_SPEED = 0.7; // of the scaled bullet speed: the speed a shard's return flies at
export const SHARD_MIN_RANGE = 250; // px: a shard returns nothing when the ship is nearer than this to the hit
export const BOXES = ['pillar', THORN, STACK];

export const mid = (s) => ({ x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 }); // the middle of a line segment

// A creature's cool (head.cool, s to its next shot) counts down by `dt` while it is in view only. True when it falls due, and it winds up `wind` s more.
export function due(a, dt, wind) {
  if (!inView(a)) return false;
  a.cool -= dt;
  if (a.cool > EPS) return false;
  a.cool += wind;
  return true;
}

// Where `t` s after it spawned a part is on an ellipse round `orbit` { x, y }: it falls down the right edge at `vy` px/s to the centre's row, then circles it at `w` rad/s.
export function ellipsePos(t, orbit, { vy, rx, ry, w }) {
  const tIn = (orbit.y - SPAWN_Y) / vy;
  if (t <= tIn) return { x: orbit.x + rx, y: SPAWN_Y + vy * t };
  const a = w * (t - tIn);
  return { x: orbit.x + rx * Math.cos(a), y: orbit.y + ry * Math.sin(a) };
}

// The rad/s that goes about the ellipse at about `v` px/s.
export const ellipseRate = (v, rx, ry) => v / Math.sqrt((rx ** 2 + ry ** 2) / 2);

// World 22 (the quiet stretch at a lantern, a respawn's calm): a live air craft or turret in view, an enemy bullet or a hold standing.
// A power's clock waits while none of these is (powerups.js tickPower), so a pickup is not burnt on an empty sky.
export function hostileInView(world) {
  const { course } = world;
  return course.held !== null || world.bullets.length > 0 || world.aliens.some((a) => a.hp > 0 && inView(a))
    || course.ground.some((g) => g.kind === TURRET && g.hp > 0 && inView(g));
}

// Is the thing (an air craft, a ground object) on the screen, where the player can see it?
export const inView = (a) => a.x >= 0 && a.x <= WIDTH && a.y >= 0 && a.y <= HEIGHT;
