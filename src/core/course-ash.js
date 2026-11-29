import { EPS } from './kinds.js';
import { SPAWN_Y, ASH, inView } from './course-kinds.js';
import { GROUND_HP } from './course-ground.js';
import { spawnPhoenix } from './course-phoenix.js';
import { emit } from './util.js';

// The Cinder Phoenixes' ash (world 22, Leg 6). A phoenix that folds leaves a heap, a ground object of kind 'ash' in course.ground:
//   { id, kind: 'ash', x, y, at, hp, rise, x0 }
// round, it never rams, and it drifts with the land like any ground (course.js sets its y). `rise` is the s left before the bird rises again,
// counted down on the tick's real time, so it runs while the scroll stands still (a hold, a respawn's beat); `x0` is the x the bird flew round.
// For its last REBIRTH_WARN s it stirs ('ashStir' { x, y }, once). Whole and in view at 0 it goes and a reborn phoenix rises from it ('phoenixRise'
// { x, y }; course-phoenix.js: straight up to the swoop's centre, then the swoop and the stoop round the heap's x). A heap that scrolls off the
// bottom never rises. The ship's shots and seeds, a loop or a wash break it as any ground (hurtGround, BREAK_SECS.ash, quicker than the wait).

export const REBIRTH_SECS = 3; // s from the fold to the rise: at the leg's speed a heap downed in the top third is still in view when it is due
export const REBIRTH_WARN = 1.5; // s before the rise that the heap stirs

// A heap where a phoenix body folded at (x, y), its bird having been spawned at x0 (returned).
export function dropAsh(world, x, y, x0) {
  const { course } = world;
  const heap = { id: world.nextId++, kind: ASH, x, y, at: SPAWN_Y + course.dist - y, hp: GROUND_HP[ASH], rise: REBIRTH_SECS, x0 };
  course.ground.push(heap);
  return heap;
}

// One tick of the heaps, `dt` the real time of the tick: each counts down, stirs when it crosses the warning and rises when it is due and in view.
export function stepAsh(world, dt) {
  for (const g of world.course.ground) {
    if (g.kind !== ASH || !(g.hp > 0)) continue;
    const was = g.rise;
    g.rise -= dt;
    if (was > REBIRTH_WARN && g.rise <= REBIRTH_WARN) emit(world, 'ashStir', { x: g.x, y: g.y });
    if (g.rise > EPS || !inView(g)) continue;
    g.hp = 0; // it goes: course.js drops it, nothing is scored
    emit(world, 'phoenixRise', { x: g.x, y: g.y });
    spawnPhoenix(world, { role: 'a', pattern: 'rain', x: g.x, y0: g.y, reborn: true });
  }
}
