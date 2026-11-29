import { HEIGHT, ALIEN_R } from '../../src/core/kinds.js';
import { SPAWN_Y, RESPAWN_SAFE } from '../../src/core/course-kinds.js';
import { RESPAWN_Y } from '../../src/core/course-check.js';
import { stopAt } from '../../src/core/course-hold.js';
import { GUST_V_MAX } from '../../src/core/course-gust.js';
import { TRAIN_N, TRAIN_GAP, TRAIN_VY } from '../../src/core/course-train.js';
import { LONE_GAP } from './course-fair-flats.js';
import { HARMLESS } from './course-fair-kit.js';

// The data rules of the Kite Highlands (world 22, Leg 4) that course-fair-kit.js unfair() adds to the course's own. Pure, as the kit is; each
// returns what breaks the rule, each as 'rule: what'. (The ring rule of course-fair-flats.js covers the Cairn Line: Leg 4 starts with the lasso.)
//   train  no train is still on the screen when a hold starts (the scroll stops): a train's last kite is gone TRAIN_STAY s after it spawns, so the
//          last train comes up that long before the stop, and a hold's flights are never trains
//   alone  the first train, and the first after the lantern that grants the brush, come alone: no spawn but a lantern or a HARMLESS one (a stone) within LONE_GAP px of scroll of one
//   gust   no gust lane covers any row of the screen when a hold's scroll stops, none lies in a lantern's quiet stretch, from the lantern's row to RESPAWN_SAFE s of scroll past the respawn screen's top (a respawn
//          drops the ship into fire it cannot yet read), and no lane is faster than GUST_V_MAX either way

export const TRAIN_STAY = (HEIGHT - SPAWN_Y + ALIEN_R) / TRAIN_VY + (TRAIN_N - 1) * TRAIN_GAP; // s from a train's spawn until its last kite is below the screen

const holds = ({ spawns }) => spawns.filter((e) => e.kind === 'hold');
const trainsOf = ({ spawns }) => spawns.filter((e) => e.kind === 'air' && e.path === 'train').sort((a, b) => a.at - b.at);

export function trains(course) {
  const { speed } = course;
  const stops = holds(course).map(stopAt);
  const late = trainsOf(course)
    .flatMap((e) => stops.filter((stop) => stop >= e.at && stop - e.at < speed * TRAIN_STAY).map((stop) => [e, stop]))
    .map(([e, stop]) => `train: the train at ${e.at} is still on the screen when the hold stops at ${stop}`);
  const flights = holds(course).flatMap((h) => h.flights.filter((f) => f.path === 'train').map(() => `train: a flight of the hold at ${h.at} is a train`));
  return [...late, ...flights];
}

export function alone(course) {
  const { spawns } = course;
  const all = trainsOf(course);
  const brush = spawns.find((e) => e.kind === 'checkpoint' && e.grants === 'brush');
  const firsts = [all[0], brush && all.find((t) => t.at > brush.at)].filter(Boolean);
  return firsts.flatMap((t) => spawns
    .filter((e) => e !== t && e.kind !== 'checkpoint' && !HARMLESS.includes(e.kind) && Math.abs(e.at - t.at) < LONE_GAP)
    .map((e) => `alone: the ${e.kind} at ${e.at} is within ${LONE_GAP} of the train at ${t.at}`));
}

export function gusts(course) {
  const { speed, spawns, gusts: lanes = [] } = course;
  const lanterns = spawns.filter((e) => e.kind === 'checkpoint');
  const stops = holds(course).map(stopAt);
  return lanes.flatMap(([at, h, v]) => [
    ...(Math.abs(v) > GUST_V_MAX ? [`gust: the lane at ${at} runs at ${v}, over ${GUST_V_MAX}`] : []),
    ...lanterns.filter((l) => at < l.at + RESPAWN_Y - SPAWN_Y + speed * RESPAWN_SAFE && at + h > l.at) // the lantern's quiet stretch (l.at, hi], as course-fair-kit.js quiet() has it
      .map((l) => `gust: the lane at ${at} is in the quiet stretch of the lantern at ${l.at}`),
    ...stops.filter((stop) => at <= stop + SPAWN_Y && at + h >= stop + SPAWN_Y - HEIGHT)
      .map((stop) => `gust: the lane at ${at} is on the screen when the hold stops at ${stop}`),
  ]);
}

export const highlands = (course) => [...trains(course), ...alone(course), ...gusts(course)];
