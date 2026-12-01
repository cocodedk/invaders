import { HEIGHT, inView } from '../../src/core/kinds.js';
import { RESPAWN_Y } from '../../src/core/course-check.js';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { GROUND_SCORE } from '../../src/core/course-ground.js';
import { stopAt } from '../../src/core/course-hold.js';
import { createWorld, stepWorld } from '../../src/core/world.js';
import { TICK } from '../../src/core/kinds.js';
import { parOf } from '../../src/core/pars.js';
import { lastHoldBroken } from '../../src/core/course-hold.js';
import { namedStretches } from './course-fair-kit.js';
import { steer, CLEAR_PARS } from './course-clear-kit.js';

// The pacing rules of world 22 (the pacing design, 2026-11-29). A leg's id joins LIVELY in its own data task, and from then on it keeps them.
//   stones   a stone stands on the screen from the lantern's arrival (the record's dist less ON_LINE) to the end of the quiet stretch (hi) of the start and of every checkpoint. At every dist
//            (course.dist) some stone's screen row, SPAWN_Y + dist - at, lies in [0, HEIGHT]. A respawn clears the ground and rebuilds it from the rows after
//            the record's dist (lo + ON_LINE), so after that dist only a stone with at > record counts, and it counts ENTRY_GAP rows before it spawns
//   action   on the clear kit's flight (invulnerable, steer), no run of more than ACTION_GAP_MAX s with no live air craft in view, no enemy bullet and no live turret in view;
//            the intro, a hold's standing and the run-out after the last hold's break are not counted (and end a run); a quiet stretch IS counted, the calm
//            before a lantern and the window after it are one run (final review, 2026-11-29: Leg 2 had 5.6 s across its second lantern while a gate that skipped the window saw 3 s and 2 s)
//   respawn  after a death at each lantern the calm, from the respawn until an air craft, bullet or turret is in view, is at most RESPAWN_CALM_MAX s (respawnCalms)
//   ground   no stretch of more than GROUND_GAP_MAX s of scroll with no hurtable ground target (a kind in GROUND_SCORE; a hold's gates count) on the screen,
//            from the start to the first, between two, and on to the hold's stop. A ground target at row `at` is on the screen while dist runs from
//            at - SPAWN_Y for HEIGHT px; checkpoints and the rows past the stop are not counted

export const ON_LINE = RESPAWN_Y - SPAWN_Y; // a record's dist less its stretch's first spawn row
export const ENTRY_GAP = 80; // rows of scroll a respawn may wait for its next stone to come in
export const GROUND_GAP_MAX = 3; // s of scroll: the longest the screen may show no ground target
export const ACTION_GAP_MAX = 3; // s: the longest the flight may show no air craft, enemy bullet or turret
export const RESPAWN_CALM_MAX = ACTION_GAP_MAX + 1; // s: after a respawn the nothing-spawns window (RESPAWN_SAFE, 2 s, the owner's) is inside the calm, so it may run one second over the flight's limit
export const LIVELY = ['w22-1', 'w22-2', 'w22-3', 'w22-4', 'w22-5', 'w22-6', 'w22-7']; // the legs that keep every rule, by level id

export function stoneless(level) {
  const stones = level.course.spawns.filter((e) => e.kind === 'stone');
  return namedStretches(level).flatMap(([name, record, hi]) => {
    const lo = record - ON_LINE; // the lantern's arrival
    for (let dist = Math.max(lo, 0); dist <= hi; dist++) { // the start's dist runs from 0, a checkpoint's from its arrival at lo
      const seen = (s) => {
        const y = SPAWN_Y + dist - s.at;
        return dist <= record ? y >= 0 && y <= HEIGHT : s.at > record && s.at <= dist + ENTRY_GAP && y <= HEIGHT;
      };
      if (!stones.some(seen)) return [`stones: no stone on the screen at dist ${dist}, in the stretch of ${name}, (${record}, ${hi}]`];
    }
    return [];
  });
}

export function bareGround(level) {
  const { speed, spawns } = level.course;
  const limit = GROUND_GAP_MAX * speed;
  const hold = spawns.find((e) => e.kind === 'hold');
  const stop = hold ? stopAt(hold) : Infinity;
  const rows = spawns.flatMap((e) => {
    if (e.kind === 'hold') return e.targets.map((t) => e.at + t.dy);
    return Object.hasOwn(GROUND_SCORE, e.kind) ? [e.at] : [];
  }).filter((at) => at - SPAWN_Y <= stop).sort((a, b) => a - b);
  const out = [];
  let seen = 0; // the dist up to which the screen has shown a ground target
  for (const at of [...rows, ...(hold ? [stop + SPAWN_Y] : [])]) {
    const gap = at - SPAWN_Y - seen;
    if (gap > limit) out.push(`ground: ${gap} px of scroll with no ground target on the screen, from dist ${seen} to ${at - SPAWN_Y}`);
    seen = Math.max(seen, at - SPAWN_Y + HEIGHT);
  }
  return out;
}

// Every run of more than ACTION_GAP_MAX s with nothing to fight, on the clear kit's flight: [{ from (the dist it began at), secs }].
export function pacing(level, pilot = steer) {
  const world = createWorld(level);
  const out = [];
  let from = null; // the dist the current empty run began at
  let ticks = 0;
  const close = () => {
    if (from !== null && ticks * TICK > ACTION_GAP_MAX) out.push({ from, secs: ticks * TICK });
    from = null;
    ticks = 0;
  };
  for (let i = 0; i < (CLEAR_PARS * parOf(level)) / TICK && world.state !== 'cleared'; i++) {
    world.ship.invuln = Infinity;
    stepWorld(world, TICK, pilot(world));
    world.events.length = 0;
    const { course } = world;
    const skipped = world.state === 'intro' || course.held !== null || lastHoldBroken(world);
    const busy = world.aliens.some((a) => a.hp > 0 && inView(a)) || world.bullets.length > 0 || course.ground.some((g) => g.kind === 'turret' && g.hp > 0 && inView(g));
    if (skipped || busy) close();
    else {
      from ??= course.dist;
      ticks++;
    }
  }
  close();
  return out;
}

// The calm after a respawn, for each checkpoint the clear kit's flight reaches: at the tick it is reached the world is cloned, the ship is killed
// (alive false: the beat, then the rebuild from the record), and the clone is flown on from the 'respawn' event until an air craft, a bullet or a
// turret is in view. [{ at (the checkpoint's dist), secs }]. The nothing-spawns window (RESPAWN_SAFE) is inside it, so it is the owner's worst case.
export function respawnCalms(level) {
  if (!level.course.spawns.some((e) => e.kind === 'checkpoint')) return []; // no lantern (Leg 7): no calm to measure, and no flight to fly
  const world = createWorld(level);
  const out = [];
  let seen = 0;
  for (let i = 0; i < (CLEAR_PARS * parOf(level)) / TICK && world.state !== 'cleared'; i++) {
    world.ship.invuln = Infinity;
    stepWorld(world, TICK, steer(world));
    world.events.length = 0;
    if (world.course.lit <= seen) continue;
    seen = world.course.lit;
    if (lastHoldBroken(world)) continue;
    const clone = structuredClone(world);
    clone.ship.alive = false;
    let waited = null; // ticks since the respawn
    for (let j = 0; j < 20 / TICK && clone.state === 'play'; j++) {
      const input = steer(clone);
      if (waited !== null) clone.ship.invuln = Infinity;
      stepWorld(clone, TICK, input);
      const respawned = clone.events.some((e) => e.type === 'respawn');
      clone.events.length = 0;
      if (respawned) waited = 0;
      if (waited === null) continue;
      const { course } = clone;
      if (clone.aliens.some((a) => a.hp > 0 && inView(a)) || clone.bullets.length > 0 || course.ground.some((g) => g.kind === 'turret' && g.hp > 0 && inView(g))) break;
      waited++;
    }
    out.push({ at: seen, secs: (waited ?? 0) * TICK });
  }
  return out;
}
