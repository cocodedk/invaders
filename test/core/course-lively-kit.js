import { HEIGHT } from '../../src/core/kinds.js';
import { RESPAWN_Y } from '../../src/core/course-check.js';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { namedStretches } from './course-fair-kit.js';

// The pacing rules of world 22 (the pacing design, 2026-11-29). A leg's id joins LIVELY in its own data task, and from then on it keeps them.
//   stones   a stone stands on the screen all through the quiet stretch of the start and of every checkpoint, from the lantern's arrival to hi. At every dist
//            (course.dist) some stone's screen row, SPAWN_Y + dist - at, lies in [0, HEIGHT]. A respawn clears the ground and rebuilds it from the rows after
//            the record's dist (lo + ON_LINE), so after that dist only a stone with at > record counts, and it counts ENTRY_GAP rows before it spawns

export const ON_LINE = RESPAWN_Y - SPAWN_Y; // a record's dist less its stretch's first spawn row
export const ENTRY_GAP = 80; // rows of scroll a respawn may wait for its next stone to come in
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
