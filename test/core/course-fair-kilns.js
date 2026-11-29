import { HEIGHT, WIDTH } from '../../src/core/kinds.js';
import { BAND_MIN, STACK } from '../../src/core/course-kinds.js';
import { stopAt } from '../../src/core/course-hold.js';
import { LOCK_T, STOOP_WARN, STOOP_V } from '../../src/core/course-phoenix.js';
import { STACK_H, PLUME_R } from '../../src/core/course-stack.js';
import { LIGHT } from '../../src/core/course-kindle.js';
import { LONE_GAP } from './course-fair-flats.js';
import { HARMLESS } from './course-fair-kit.js';
import { rowsOf, blocksOf, widestGap } from './course-fair-rows.js';

// The data rules of the Kiln Downs (world 22, Leg 6) that course-fair-kit.js unfair() adds to the course's own. Pure, as the kit is; each
// returns what breaks the rule, each as 'rule: what'.
//   phoenix  no phoenix is still alive when a hold starts (the scroll stops): a phoenix is gone PHOENIX_STAY s after it spawns (its stoop is the
//            longest it stays; a bird the player downs and its heap's rise are the player's own), so the last one comes up that long before the
//            stop, and a hold's flights are never phoenixes (the hold's own elder is not a flight)
//   bird     the first phoenix, and the first after the lantern that grants the light, come alone: no spawn but a lantern or a HARMLESS one (a stone) within
//            LONE_GAP px of scroll of one, so the heap, the loop and the ring are met one at a time (a stone is no one to call or loop round)
//   stack    the stacks and their plumes (a disc of PLUME_R round the stack's top) leave BAND_MIN of the band open at every row they cover, so a
//            plume never spans the band (a lantern's quiet stretch is course-fair-kit.js quiet())

export const PHOENIX_PATH = 'phoenix';
export const PHOENIX_PATTERN = 'rain'; // the one pattern a phoenix fires: its ash
// s from a phoenix spawning until its body has left the screen, at the longest: the fall, the swoop, the rear, the stoop across the whole diagonal.
export const PHOENIX_STAY = LOCK_T + STOOP_WARN + Math.hypot(WIDTH, HEIGHT) / STOOP_V;

const holds = ({ spawns }) => spawns.filter((e) => e.kind === 'hold');
const birdsOf = ({ spawns }) => spawns.filter((e) => e.kind === 'air' && e.path === PHOENIX_PATH).sort((a, b) => a.at - b.at);
const stacksOf = ({ spawns }) => spawns.filter((e) => e.kind === STACK);

export function phoenixes(course) {
  const { speed } = course;
  const stops = holds(course).map(stopAt);
  const late = birdsOf(course)
    .flatMap((e) => stops.filter((stop) => stop >= e.at && stop - e.at < speed * PHOENIX_STAY).map((stop) => [e, stop]))
    .map(([e, stop]) => `phoenix: the phoenix at ${e.at} is still on the screen when the hold stops at ${stop}`);
  const flights = holds(course).flatMap((h) => h.flights.filter((f) => f.path === PHOENIX_PATH).map(() => `phoenix: a flight of the hold at ${h.at} is a phoenix`));
  return [...late, ...flights];
}

export function bird(course) {
  const { spawns } = course;
  const all = birdsOf(course);
  const light = spawns.find((e) => e.kind === 'checkpoint' && e.grants === LIGHT);
  const after = light && all.find((d) => d.at > light.at);
  return [all[0], after].filter(Boolean).flatMap((d) => spawns
    .filter((e) => e !== d && e.kind !== 'checkpoint' && !HARMLESS.includes(e.kind) && Math.abs(e.at - d.at) < LONE_GAP)
    .map((e) => `bird: the ${e.kind} at ${e.at} is within ${LONE_GAP} of the phoenix at ${d.at}`));
}

// A stack's box, and its plume's disc round the top (the stack's top is up the course from its row by half its height).
const plumeOf = (g) => ({ at: g.at + STACK_H / 2, x: g.x, w: 2 * PLUME_R, h: 2 * PLUME_R });

export function stacks(course) {
  const list = stacksOf(course);
  const blocks = blocksOf([...list, ...list.map(plumeOf)]);
  return list.flatMap((g) => {
    const row = rowsOf(g.at - STACK_H / 2, g.at + STACK_H / 2 + PLUME_R).find((at) => widestGap(course, blocks, at) < BAND_MIN);
    return row === undefined ? [] : [`stack: under ${BAND_MIN} px open at ${row} with the stack at ${g.at}`];
  });
}

export const kilns = (course) => [...phoenixes(course), ...bird(course), ...stacks(course)];
