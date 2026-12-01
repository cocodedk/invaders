// Level data for world 22, Leg 6: the Kiln Downs (the design is docs/superpowers/specs/2026-11-28-world-22-leg-6-design.md). Downland and brick kilns
// at firefly night, about two minutes of scroll at 240 px/s in three stretches split by two lanterns, ending on the Great Kiln. The first two stretches
// are in levels-8-kilns-open.js; this has the walls, stretch 3 (the kiln hamlet: two phoenixes at once, stacks and turrets, a Margin Dragon coiling),
// the hold and the leg. The last phoenix and dragon come up early enough to be gone when the hold starts (course-fair-kilns.js, -harbour.js).
import { WIDTH as W } from './kinds.js';
import { hpFor, END_RUN } from './course-kinds.js';
import { stopAt, ELDER_PHOENIX_DY_MAX } from './course-hold.js';
import { course, LAND_KILNS, air, smudge, dragon, turret, crate, stack, phoenix, stone, LEFT, RIGHT } from './levels-8-kit.js';
import { STRETCH_1, STRETCH_2 } from './levels-8-kilns-open.js';

const GATE_HP = hpFor('gate');
const GATE_AT = 27000; // the anchor of the Great Kiln: the scroll stops 380 px on (course-hold.js stopAt)
export const MOUTH_STEP = 420; // px between the three fire-mouths: wider than a loop's circle, so one loop never takes all three (the ring rule)
const MOUTHS = [[-1, 0], [0, ELDER_PHOENIX_DY_MAX], [1, 0]]; // [place along the kiln, dy]: the mean dy keeps the elder phoenix's highest part on the screen

const WALLS = [
  [0, 0, W], [21400, 0, W], [22000, 200, 1720], [23800, 200, 1720], [24400, 0, W], // the hamlet's lanes close in a little, and open before the Great Kiln
];

const STRETCH_3 = [
  air(16000, 'g', 'swoop', 800, 'aimed'), stone(16300, 700), stone(16650, 1240), stone(17000, 700), // the second lantern's quiet stretch, as the first
  phoenix(17300, 700), phoenix(17660, 1300), // two phoenixes at once: call the firebird round the first and let its ring cut the second
  stack(18400, 600), smudge(18700, 1300), stack(19000, 1400), turret(19300, 560), turret(19300, 1360), crate(19500, 960, 2, 'bomb'), turret(20250, 960), // the last turret (2026-12-01: the guns down what came before fast, and the screen would sit bare)
  dragon(20900, 960), stone(21000, 1400), turret(21500, 960), // a dragon coiling alone: call it and lead its wash over fresh ash; the turret (2026-12-01: the guns down what came before fast, and the screen would sit bare)
  phoenix(22100, 700), stack(22600, 1500), air(22900, 'u', 'cross', LEFT, 'homing'), stack(23400, 400), phoenix(23800, 1200),
  turret(24300, 700), turret(24300, 1220), crate(24600, 960, 2, 'life'), smudge(25000, 600), air(25500, 'g', 'dive', 640, 'aimed'),
  air(25600, 'g', 'dive', 1280, 'aimed'), smudge(26000, 960), stone(26400, 1500), air(26400, 'u', 'cross', RIGHT, 'ring'),
  {
    // The Great Kiln: three fire-mouths in a row, a loop's width and more from one another; the elder phoenix circles them while it lives (course-hold.js,
    // course-elder-phoenix.js). Smudges and swoops come round again every `period` s once it is gone.
    kind: 'hold', at: GATE_AT, period: 8, elder: 'phoenix',
    targets: MOUTHS.map(([k, dy]) => ({ x: 960 + k * MOUTH_STEP, dy, hp: GATE_HP })),
    flights: [
      { t: 1, role: 'g', path: 'swoop', x: 500, pattern: 'fan' }, { t: 2.5, role: 'u', path: 'hang', x: 800, pattern: 'curtain' },
      { t: 4, role: 'd', path: 'dive', x: 1300, pattern: 'aimed' }, { t: 5.5, role: 'u', path: 'cross', x: RIGHT, pattern: 'homing' },
      { t: 7, role: 'u', path: 'hang', x: 1200, pattern: 'curtain' },
    ],
  },
];

const LEG_6 = {
  speed: 240,
  length: stopAt(STRETCH_3.at(-1)) + END_RUN, // the hold is the last entry: the scroll stops at it, and once it has fallen runs on END_RUN px more and clears
  starts: ['seed', 'line', 'lasso', 'brush', 'voice'],
  land: LAND_KILNS, // the look of its ground (view only)
  walls: WALLS,
  spawns: [...STRETCH_1, ...STRETCH_2, ...STRETCH_3],
};

export const KILNS = course(411128, LEG_6);
