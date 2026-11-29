import { HEIGHT, WIDTH } from '../../src/core/kinds.js';
import { SPAWN_Y, BAND_MIN, CRANE } from '../../src/core/course-kinds.js';
import { stopAt } from '../../src/core/course-hold.js';
import { GROUND_R } from '../../src/core/course-ground.js';
import { bandAt } from '../../src/core/course-terrain.js';
import { CRANE_L } from '../../src/core/course-crane.js';
import { DRAGON_LOCK, COIL_SECS, DRAGON_N, DRAGON_GAP, APPROACH_V, EXIT_V, COIL_R } from '../../src/core/course-dragon.js';
import { FREE_ZONE } from '../../src/core/ship.js';
import { AIR_MARGIN } from '../../src/core/course-air.js';
import { LONE_GAP } from './course-fair-flats.js';
import { HARMLESS } from './course-fair-kit.js';
import { rowsOf, blocksOf, widestGap } from './course-fair-rows.js';

// The data rules of the Harbour of Bells (world 22, Leg 5) that course-fair-kit.js unfair() adds to the course's own. Pure, as the kit is; each
// returns what breaks the rule, each as 'rule: what'.
//   dragon  no dragon is still alive when a hold starts (the scroll stops): a dragon is gone DRAGON_STAY s after its head spawns, so the last
//           one comes up that long before the stop, and a hold's flights are never dragons (the hold's own elder is not a flight)
//   fresh   the first dragon, and the first after the lantern that grants the voice, come alone: no spawn but a lantern or a HARMLESS one (a stone) within LONE_GAP px of
//           scroll of one (a stone cannot be called through or led, and the ground rule wants one a screen away at most) (the second may have a Flock, which the call is led through)
//   crane   a crane stands on its quay with its pivot in the band, leaves BAND_MIN of the band open at the full reach of its arm, and is gone from
//           the screen before a hold stops the scroll (the lantern's quiet stretch is course-fair-kit.js quiet())

// s from a dragon's head spawning until its last part has left the screen, at the longest: the fall to the lock, the longest approach, the coil, the
// body behind the head, the exit sideways from the coil's far side.
export const DRAGON_STAY = DRAGON_LOCK + Math.hypot(WIDTH, HEIGHT) / APPROACH_V + COIL_SECS + (DRAGON_N - 1) * DRAGON_GAP + (FREE_ZONE.x1 - 2 * COIL_R + AIR_MARGIN) / EXIT_V; // the exit runs straight out: the longest is flat across, from a coil at the far side
export const DRAGON_PATH = 'dragon'; // the air path of a Margin Dragon, and the one pattern an air entry may fire that is not a wave's or a Smudge's: its breath
export const DRAGON_PATTERN = 'heavy';
export const CRANE_STAY = HEIGHT - SPAWN_Y + CRANE_L; // px of scroll from a crane's row coming up until its arm can no longer reach the screen

const holds = ({ spawns }) => spawns.filter((e) => e.kind === 'hold');
const dragonsOf = ({ spawns }) => spawns.filter((e) => e.kind === 'air' && e.path === 'dragon').sort((a, b) => a.at - b.at);
const cranesOf = ({ spawns }) => spawns.filter((e) => e.kind === CRANE);

export function dragons(course) {
  const { speed } = course;
  const stops = holds(course).map(stopAt);
  const late = dragonsOf(course)
    .flatMap((e) => stops.filter((stop) => stop >= e.at && stop - e.at < speed * DRAGON_STAY).map((stop) => [e, stop]))
    .map(([e, stop]) => `dragon: the dragon at ${e.at} is still on the screen when the hold stops at ${stop}`);
  const flights = holds(course).flatMap((h) => h.flights.filter((f) => f.path === 'dragon').map(() => `dragon: a flight of the hold at ${h.at} is a dragon`));
  return [...late, ...flights];
}

export function fresh(course) {
  const { spawns } = course;
  const all = dragonsOf(course);
  const voice = spawns.find((e) => e.kind === 'checkpoint' && e.grants === 'voice');
  const after = voice && all.find((d) => d.at > voice.at);
  return [all[0], after].filter(Boolean).flatMap((d) => spawns
    .filter((e) => e !== d && e.kind !== 'checkpoint' && !HARMLESS.includes(e.kind) && !(d === after && e.path === 'flock') && Math.abs(e.at - d.at) < LONE_GAP)
    .map((e) => `fresh: the ${e.kind} at ${e.at} is within ${LONE_GAP} of the dragon at ${d.at}`));
}

// The band a crane leaves: its arm's whole reach from its quay is a block over the rows its arm sweeps, with the pivot's disc on the quay's side.
const reachOf = (g) => ({ at: g.at, x: g.x + (g.side < 0 ? CRANE_L - GROUND_R : GROUND_R - CRANE_L) / 2, w: CRANE_L + GROUND_R, h: 2 * CRANE_L });

export function cranes(course) {
  const { speed } = course;
  const stops = holds(course).map(stopAt);
  const list = cranesOf(course);
  const blocks = blocksOf(list.map(reachOf));
  return list.flatMap((g) => {
    const { left, right } = bandAt(course, g.at);
    const row = rowsOf(g.at - CRANE_L, g.at + CRANE_L).find((at) => widestGap(course, blocks, at) < BAND_MIN);
    return [
      ...(g.side === -1 || g.side === 1 ? [] : [`crane: the crane at ${g.at} is on side ${g.side}`]),
      ...(g.x - GROUND_R >= left && g.x + GROUND_R <= right ? [] : [`crane: the crane at ${g.at} stands in rock`]),
      ...(row === undefined ? [] : [`crane: under ${BAND_MIN} px open at ${row} with the crane at ${g.at}`]),
      ...stops.filter((stop) => stop >= g.at && stop - g.at < CRANE_STAY).map((stop) => `crane: the crane at ${g.at} is still on the screen when the hold stops at ${stop}`),
    ];
  });
}

export const harbour = (course) => [...dragons(course), ...fresh(course), ...cranes(course)];
