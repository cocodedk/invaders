import { HEIGHT } from '../../src/core/kinds.js';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { stopAt } from '../../src/core/course-hold.js';
import { isBirdHold } from '../../src/core/course-bird.js';
import { HARMLESS } from './course-fair-kit.js';

// What the per-leg rule files (course-fair-flats.js, -highlands.js, -harbour.js, -kilns.js) ask of each leg's creature, written once: it is gone before
// a hold starts (stillUp) and the first ones come alone (aloneOf). Each returns what breaks the rule, each as 'rule: what'.

export const FIRST_FLOCKS = 2;
// Halved on the owner's word (2026-11-29): half a screen of scroll was enough alone with a new creature, and the flights that follow come sooner (course-lively-kit.js hunt).
export const LONE_GAP = (HEIGHT - SPAWN_Y) / 2; // half a screen of scroll: what is up when a creature spawns has gone or is not yet in

// The leg's lone creatures: the air path that names them, how many come first, and the lantern grant after which the next one is new again.
export const LONE = {
  'w22-3': { path: 'flock', first: FIRST_FLOCKS, grant: null },
  'w22-4': { path: 'train', first: 1, grant: 'brush' },
  'w22-5': { path: 'dragon', first: 1, grant: 'voice' },
  'w22-6': { path: 'phoenix', first: 1, grant: 'light' },
};

const holds = ({ spawns }) => spawns.filter((e) => e.kind === 'hold');

// No creature of `list` (the entries of the air path `noun`) is still on the screen when a hold stops the scroll: it is gone `stay` s after it spawns. A hold's flights are never the creature, except a bird hold's (Leg 7's finale), whose flights may be any earlier Hush.
export function stillUp(course, list, stay, noun) {
  const stops = holds(course).map(stopAt);
  const late = list
    .flatMap((e) => stops.filter((stop) => stop >= e.at && stop - e.at < course.speed * stay).map((stop) => [e, stop]))
    .map(([e, stop]) => `${noun}: the ${noun} at ${e.at} is still on the screen when the hold stops at ${stop}`);
  const flights = holds(course).filter((h) => !isBirdHold(h)).flatMap((h) => h.flights.filter((f) => f.path === noun).map(() => `${noun}: a flight of the hold at ${h.at} is a ${noun}`));
  return [...late, ...flights];
}

// The leg's lone creatures (spec as in LONE): the first `first` of the path, and the first after the grant's lantern, which is `after` (undefined without one).
export function firstsOf(spawns, { path, first, grant }) {
  const all = spawns.filter((e) => e.kind === 'air' && e.path === path).toSorted((a, b) => a.at - b.at);
  const lantern = grant && spawns.find((e) => e.kind === 'checkpoint' && e.grants === grant);
  const after = lantern ? all.find((e) => e.at > lantern.at) : undefined;
  return { firsts: [...all.slice(0, first), after].filter(Boolean), after };
}

// Each lone creature comes alone: no spawn but a lantern or a HARMLESS one (a stone) within LONE_GAP px of scroll of it. `skip(e, d, after)` frees an entry e near the creature d.
export function aloneOf({ spawns }, spec, tag, noun, skip = () => false) {
  const { firsts, after } = firstsOf(spawns, spec);
  return firsts.flatMap((d) => spawns
    .filter((e) => e !== d && e.kind !== 'checkpoint' && !HARMLESS.includes(e.kind) && !skip(e, d, after) && Math.abs(e.at - d.at) < LONE_GAP)
    .map((e) => `${tag}: the ${e.kind} at ${e.at} is within ${LONE_GAP} of the ${noun} at ${d.at}`));
}
