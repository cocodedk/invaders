// Level data for world 22, Leg 7: the Last Page (the design is docs/superpowers/specs/2026-11-30-world-22-leg-7-design.md). The journey's end: about six
// minutes of scroll at PAGE_SPEED in six stretches, each opened by a flyover of the Thirty-Feather Bird whose feathers fall where its new Hush comes up,
// and no lantern (the last life lost starts the leg over). Each stretch flies over the land of the leg it brings back, and the sixth, everything at once,
// and the hold are on the Last Page. The stretches are in levels-8-page-1.js, -2.js and -3.js; this has the walls, the lands, the gust lanes, the hold and
// the leg. The set-pieces span rows, so the stretches are sorted into one list once, the hold last.
import { WIDTH as W, NOVA, NOVA_WEIGHT, POWERS_22, weighted } from './kinds.js';
import { END_RUN } from './course-kinds.js';
import { stopAt } from './course-hold.js';
import { course, FINALE_PRIZE, LAND_VALLEY, LAND_WOOD, LAND_FLATS, LAND_HIGHLANDS, LAND_HARBOUR, LAND_KILNS, LAND_PAGE } from './levels-8-kit.js';
import { PAGE_SPEED, FLY_1, FLY_2, STRETCH_1, STRETCH_2 } from './levels-8-page-1.js';
import { FLY_3, FLY_4, STRETCH_3, STRETCH_4 } from './levels-8-page-2.js';
import { FLY_5, FLY_6, STRETCH_5, STRETCH_6 } from './levels-8-page-3.js';

const PAGE_SEED = 301130;
const BIRD_AT = 86600; // the anchor of the bird's hold: the scroll stops 380 px on (course-hold.js stopAt)
// [at, land]: stretch 1 over the valley and then the wood, each later one over its own leg's land, the sixth and the hold on the Last Page. Each `at`
// is a multiple of a ground strip (course-land-valley.js STRIP_SPAN), so a strip has one land (course-fair-page.js).
const LANDS = [
  [0, LAND_VALLEY], [7200, LAND_WOOD], [14400, LAND_FLATS], [28800, LAND_HIGHLANDS], [43200, LAND_HARBOUR], [57600, LAND_KILNS], [72000, LAND_PAGE],
];

const WALLS = [[0, 0, W], [2900, 0, W], [3500, 240, 1680], [5400, 240, 1680], [6000, 0, W]]; // the valley's banks close in once, as in Leg 1

// Lanes of wind [at, h, v] over stretch 3's trains, and again in stretch 6 (course-gust.js).
const GUSTS = [
  [30800, 1600, 140], [32800, 900, -120], [35300, 1500, -140], [37800, 900, 120], [39500, 1600, 150], [41400, 800, -120],
  [75800, 1600, 140], [81100, 1600, -150],
];

const BIRD_HOLD = {
  // The Thirty-Feather Bird: no gate, the bird is the target (course-bird.js); while it flies the Hush of every leg comes round in turn, every `period` s.
  kind: 'hold', at: BIRD_AT, period: 10, elder: 'bird', targets: [],
  flights: [
    { t: 1, role: 'u', path: 'hang', x: 700, pattern: 'curtain' }, { t: 3, role: 'g', path: 'flock', x: 1300, pattern: 'aimed' },
    { t: 5, role: 'u', path: 'train', x: 960, pattern: 'aimed' }, { t: 7, role: 'u', path: 'dragon', x: 1300, pattern: 'heavy' },
    { t: 9, role: 'a', path: 'phoenix', x: 700, pattern: 'rain' },
  ],
};

const LEG_7 = {
  speed: PAGE_SPEED,
  length: stopAt(BIRD_HOLD) + END_RUN, // the hold is the last entry: once the bird has fallen the scroll runs on END_RUN px and clears
  starts: ['seed', 'line', 'lasso', 'brush', 'voice', 'light'],
  land: LAND_PAGE,
  lands: LANDS,
  flyovers: [FLY_1, FLY_2, FLY_3, FLY_4, FLY_5, FLY_6],
  powers: [...POWERS_22, ...weighted(NOVA_WEIGHT, NOVA)], // the nova is the leg's own gun: it stays a random drop, listed NOVA_WEIGHT times
  prize: FINALE_PRIZE,
  walls: WALLS,
  gusts: GUSTS,
  spawns: [...[...STRETCH_1, ...STRETCH_2, ...STRETCH_3, ...STRETCH_4, ...STRETCH_5, ...STRETCH_6].toSorted((a, b) => a.at - b.at), BIRD_HOLD],
};

export const PAGE = course(PAGE_SEED, LEG_7);
