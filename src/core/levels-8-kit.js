import { WIDTH as W, MID_X } from './kinds.js';
import { hpFor, THORN, SHARD, CRANE, STACK } from './course-kinds.js';
import { STACK_W, STACK_H } from './course-stack.js';

// The shorthand of world 22's level data (levels-8.js, levels-8-wood.js), one entry a call. `course(seed, data)` is a level spec like `lv` in
// levels-2.js, and `data` is { speed, length, starts, walls, spawns }: the scroll's speed in px/s and length in px, the abilities the leg
// begins with, the wall keyframes ([at, left, right]) and the entries, in order of `at` (what each kind takes is in course-air.js,
// course-ground.js, course-hold.js and course-check.js). `at` is a row of the course in px of scroll: an entry comes up above the screen
// when the scroll reaches it, and a second of scroll is `speed` px.

export const course = (seed, data) => ({ seed, bunkers: false, course: data });

// A leg's `land` key names the look of its ground (the view reads it, the core never does): a leg without one has the valley's floor.
export const LAND_WOOD = 'wood';
export const LAND_FLATS = 'flats'; // Leg 3's: the Mirror Flats, a salt flat
export const LAND_HIGHLANDS = 'highlands'; // Leg 4's: the Kite Highlands, a heather moor
export const LAND_HARBOUR = 'harbour'; // Leg 5's: the Harbour of Bells, quays and still water
export const LAND_KILNS = 'kilns'; // Leg 6's: the Kiln Downs, downland and brick kilns at firefly night
export const LAND_PAGE = 'page'; // Leg 7's: the Last Page (not yet drawn: course-lands.js falls back to the valley)
export const FINALE_PRIZE = 1_000_000; // the points clearing Leg 7 adds to the score, flat (scoring.js awardClear reads a course's `prize`)
// The Thirty-Feather Bird's flyover (Leg 7, view only: course-flyover-view.js): as the scroll passes `at` the bird crosses the top of the screen from
// fromX to toX over FLYOVER_SECS, shedding feathers where the stretch's new Hush comes up. A course's `flyovers` is a list of these; the core never reads it.
export const FLYOVER_SECS = 5;
export const flyover = (at, fromX, toX) => [at, fromX, toX];
export const LAND_VALLEY = 'valley'; // the valley's floor, which a land nothing registers falls back to

// An air craft takes its role letter (g grunt, d diver, u gunner, a armored, c carrier: a carrier fires nothing and always drops a power-up),
// its path, the x it starts at and the pattern it fires; a crate holds 'bomb', 'life' or, with none, the usual random drop; a lantern is a
// checkpoint, and grants an ability or nothing.
export const air = (at, role, path, x, pattern) => ({ kind: 'air', at, role, path, x, pattern });
// The Smudge (Leg 2): a gunner that drifts down, hangs at x and fires a curtain across the band (course-air.js hang, patterns.js curtain).
export const smudge = (at, x) => air(at, 'u', 'hang', x, 'curtain');
// The Flock (Leg 3): twelve motes that wheel round x as they drift down; they fire nothing (the pattern only satisfies the data check; course-flock.js).
export const flock = (at, x) => air(at, 'g', 'flock', x, 'aimed');
// The Kite Train (Leg 4): eight kites on one string, snaking down from x; the head is a gunner that fires `aimed`, the body fires nothing (course-train.js).
export const train = (at, x) => air(at, 'u', 'train', x, 'aimed');
// The Margin Dragon (Leg 5): a gunner that coils round the ship and breathes heavy fire; its parts follow the head (course-dragon.js).
export const dragon = (at, x) => air(at, 'u', 'dragon', x, 'heavy');
// The Cinder Phoenix (Leg 6): an armored fire-bird that swoops, sheds ash and stoops at the glider; its parts follow the body (course-phoenix.js).
export const phoenix = (at, x) => air(at, 'a', 'phoenix', x, 'rain');
// A turret's hp, and a gate's, come from course-kinds.js hpFor: the seconds of steady fire BREAK_SECS names, in shots.
export const turret = (at, x) => ({ kind: 'turret', at, x, hp: hpFor('turret') });
export const crate = (at, x, hp, drop = null) => ({ kind: 'crate', at, x, hp, drop });
export const stone = (at, x) => ({ kind: 'stone', at, x });
export const pillar = (at, x, w, h) => ({ kind: 'pillar', at, x, w, h });
// A thorn piece (Leg 2): a box like a pillar, with the hp GROUND_HP.thorn gives it; the pieces that share an `at` are one hedge.
export const thorn = (at, x, w, h) => ({ kind: THORN, at, x, w, h });
// A hedge (Leg 2): the thorn pieces that share the row `at`, h tall, tiling each run [from, to] of the band in equal pieces about `w` wide (at least one a run).
// A run that ends on a wall's edge stands flush against it, and the gap between two runs, or between a run and the wall, is the way round it.
export const hedge = (at, h, w, ...runs) => runs.flatMap(([from, to]) => {
  const n = Math.max(1, Math.round((to - from) / w));
  const each = (to - from) / n;
  return Array.from({ length: n }, (_, i) => thorn(at, from + each * (i + 0.5), each, h));
});
// A mirror shard (Leg 3): round, with the hp GROUND_HP.shard gives it; it throws the ship's shots back (course-shard.js).
export const shard = (at, x) => ({ kind: SHARD, at, x });
// A row of standing stones (or shards) across the band at row `at`, one every `step` px from x `from` to x `to`.
const across = (make) => (at, from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => make(at, from + i * step));
// A bell crane (Leg 5): it stands on a quay at `x`, side -1 the left quay (its arm reaches right) or 1 the right one (course-crane.js).
export const crane = (at, x, side) => ({ kind: CRANE, at, x, side });
// A kiln stack (Leg 6): a brick chimney at x, a box STACK_W by STACK_H whose plume catches the ink (course-stack.js).
export const stack = (at, x) => ({ kind: STACK, at, x, w: STACK_W, h: STACK_H });
export const stoneRow = across(stone);
export const shardRow = across(shard);
export const lantern = (at, grants = null) => ({ kind: 'checkpoint', at, x: MID_X, grants });
export const LEFT = -60; // where a crossing starts: beyond the edge it comes from
export const RIGHT = W + 60;
