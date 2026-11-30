// Level data for world 22, Leg 7: the Last Page (the design is docs/superpowers/specs/2026-11-30-world-22-leg-7-design.md). PLACEHOLDER: about 30 s of
// stones and swoops ending on one plain gated hold, so the leg is registered and playable; the real course replaces it.
import { WIDTH as W } from './kinds.js';
import { hpFor, END_RUN } from './course-kinds.js';
import { stopAt, GATE_DY_MAX } from './course-hold.js';
import { course, LAND_PAGE, air, stone, LEFT, RIGHT } from './levels-8-kit.js';

const PAGE_SEED = 301130;
const GATE_AT = 6800; // the anchor of the hold: the scroll stops 380 px on (course-hold.js stopAt)

const WALLS = [[0, 0, W]];

const SPAWNS = [
  stone(-80, 700), stone(80, 1240), // on the screen from the first tick: the start's quiet stretch has stones only
  air(900, 'g', 'swoop', 600, 'aimed'), air(1500, 'g', 'cross', LEFT, 'aimed'), stone(1800, 500),
  air(2400, 'g', 'swoop', 1300, 'aimed'), air(3000, 'g', 'cross', RIGHT, 'fan'), stone(3500, 1400),
  air(4200, 'g', 'swoop', 800, 'aimed'), air(5000, 'g', 'swoop', 1200, 'aimed'), air(5800, 'g', 'cross', LEFT, 'aimed'),
  {
    kind: 'hold', at: GATE_AT, period: 5,
    targets: [{ x: 960, dy: GATE_DY_MAX, hp: hpFor('gate') }],
    flights: [{ t: 1, role: 'g', path: 'swoop', x: 700, pattern: 'aimed' }, { t: 3, role: 'g', path: 'swoop', x: 1220, pattern: 'aimed' }],
  },
];

const LEG_7 = {
  speed: 250,
  length: stopAt(SPAWNS.at(-1)) + END_RUN, // the hold is the last entry
  starts: ['seed', 'line', 'lasso', 'brush', 'voice', 'light'],
  land: LAND_PAGE,
  walls: WALLS,
  spawns: SPAWNS,
};

export const PAGE = course(PAGE_SEED, LEG_7);
