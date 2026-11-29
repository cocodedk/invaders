import { HEIGHT } from '../../src/core/kinds.js';
import { RESPAWN_Y } from '../../src/core/course-check.js';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { GROUND_SCORE } from '../../src/core/course-ground.js';
import { stopAt } from '../../src/core/course-hold.js';
import { namedStretches } from './course-fair-kit.js';

// The pacing rules of world 22 (the pacing design, 2026-11-29). A leg's id joins LIVELY in its own data task, and from then on it keeps them.
//   stones   a stone stands on the screen all through the quiet stretch of the start and of every checkpoint, from the lantern's arrival to hi. At every dist
//            (course.dist) some stone's screen row, SPAWN_Y + dist - at, lies in [0, HEIGHT]. A respawn clears the ground and rebuilds it from the rows after
//            the record's dist (lo + ON_LINE), so after that dist only a stone with at > record counts, and it counts ENTRY_GAP rows before it spawns
//   ground   no stretch of more than GROUND_GAP_MAX s of scroll with no hurtable ground target (a kind in GROUND_SCORE; a hold's gates count) on the screen,
//            from the start to the first, between two, and on to the hold's stop. A ground target at row `at` is on the screen while dist runs from
//            at - SPAWN_Y for HEIGHT px; checkpoints and the rows past the stop are not counted

export const ON_LINE = RESPAWN_Y - SPAWN_Y; // a record's dist less its stretch's first spawn row
export const ENTRY_GAP = 80; // rows of scroll a respawn may wait for its next stone to come in
export const GROUND_GAP_MAX = 3; // s of scroll: the longest the screen may show no ground target
export const LIVELY = []; // the legs that keep every rule, by level id

export function stoneless(level) {
  const stones = level.course.spawns.filter((e) => e.kind === 'stone');
  return namedStretches(level).flatMap(([name, lo, hi]) => {
    const record = lo + ON_LINE;
    for (let dist = Math.max(lo, 0); dist <= hi; dist++) { // the start's dist runs from 0, a checkpoint's from its arrival at lo
      const seen = (s) => {
        const y = SPAWN_Y + dist - s.at;
        return dist <= record ? y >= 0 && y <= HEIGHT : s.at > record && s.at <= dist + ENTRY_GAP && y <= HEIGHT;
      };
      if (!stones.some(seen)) return [`stones: no stone on the screen at dist ${dist}, in the stretch of ${name}, (${lo}, ${hi}]`];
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
