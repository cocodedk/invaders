import { HEIGHT } from '../../src/core/kinds.js';
import { RESPAWN_Y } from '../../src/core/course-check.js';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { namedStretches } from './course-fair-kit.js';

// The pacing rules of world 22 (the pacing design, 2026-11-29). A leg's id joins LIVELY in its own data task, and from then on it keeps them.
//   stones   a stone stands on the screen all through the quiet stretch of the start and of every checkpoint: at every dist (course.dist) the ship
//            spends in it, from the record's dist (lo + RESPAWN_Y - SPAWN_Y, where it is put) to hi, some stone's screen row, SPAWN_Y + dist - at, lies in [0, HEIGHT]

const ON_LINE = RESPAWN_Y - SPAWN_Y; // a record's dist less its stretch's first spawn row
export const LIVELY = []; // the legs that keep every rule, by level id

export function stoneless(level) {
  const stones = level.course.spawns.filter((e) => e.kind === 'stone');
  return namedStretches(level).flatMap(([name, lo, hi]) => {
    for (let dist = lo + ON_LINE; dist <= hi; dist++) {
      if (!stones.some((s) => { const y = SPAWN_Y + dist - s.at; return y >= 0 && y <= HEIGHT; })) {
        return [`stones: no stone on the screen at dist ${dist}, in the stretch of ${name}, (${lo}, ${hi}]`];
      }
    }
    return [];
  });
}
