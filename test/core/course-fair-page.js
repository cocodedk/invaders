import { STRIP_SPAN } from '../../src/ui/course-land-valley.js';

// The data rules of Leg 7, the Last Page (world 22) that course-fair-kit.js unfair() adds to the course's own. Pure, as the kit is; each returns
// what breaks the rule, each as 'rule: what'.
// Leg 7 keeps every general rule of the kit and every leg's creature rule (flock, shard, ring, train, alone, gust, dragon, fresh, crane, phoenix,
// bird, stack), so each creature is still gone before the hold and the first of each still comes alone; Leg 7 starts with every ability, so the
// first-comes-alone rules of the later legs hold for what its stretches bring back. It relaxes two, for the finale only:
//   - a bird hold's flights may be any earlier Hush (a phoenix, a dragon, a flock, a train), where every other hold's may not be: the spec has the
//     bird's flights keep coming in turn while it flies (course-fair-creature.js stillUp skips the flights of a hold with elder: 'bird');
//   - a bird hold has no gate (course-fair-kit.js holds): the bird is its target.
// What it adds:
//   lands   every boundary of the course's `lands` is a multiple of STRIP_SPAN, so a strip of the ground has one land
//   flyover every flyover's `at` comes before its stretch's first new creature (the stretch is the land it is in, from its boundary to the next), so the
//           bird is seen bringing the Hush before the Hush arrives

export const CREATURE_PATHS = ['flock', 'train', 'dragon', 'phoenix']; // the air paths that are a leg's creature, the stretch's "new Hush"

const stretchEnd = (lands = [], at) => lands.find(([from]) => from > at)?.[0] ?? Infinity;
const stretchStart = (lands = [], at) => lands.findLast(([from]) => from <= at)?.[0] ?? -Infinity;

export const landRows = ({ lands = [] }) =>
  lands.flatMap(([at], i) => (at % STRIP_SPAN === 0 ? [] : [`lands: boundary #${i} (at ${at}) is not a multiple of ${STRIP_SPAN}`]));

export const flyovers = ({ lands, flyovers: list = [], spawns }) => list.flatMap(([at]) => {
  const [from, to] = [stretchStart(lands, at), stretchEnd(lands, at)];
  const first = spawns.find((e) => e.kind === 'air' && CREATURE_PATHS.includes(e.path) && e.at >= from && e.at < to);
  return !first || at < first.at ? [] : [`flyover: the flyover at ${at} comes after the stretch's first new creature, at ${first.at}`];
});

export const page = (course) => [...landRows(course), ...flyovers(course)];
