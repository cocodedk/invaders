// Level data for world 22, Leg 5: the Harbour of Bells (the design is docs/superpowers/specs/2026-11-28-world-22-leg-5-design.md). Quays and still water at
// dusk, about two minutes of scroll at 240 px/s in three stretches split by two lanterns, ending on the Bell Mole. The first two stretches are in
// levels-8-harbour-open.js; this has the walls, the gust lanes, stretch 3 (the quays at dusk: dragons two at a time, cranes with Smudge curtains, a Train),
// the hold and the leg. The last dragon, Train and crane come up early enough to be gone when the hold starts (course-fair-harbour.js, -highlands.js).
import { WIDTH as W } from './kinds.js';
import { hpFor, END_RUN } from './course-kinds.js';
import { stopAt, GATE_DY_MAX } from './course-hold.js';
import { course, LAND_HARBOUR, air, smudge, train, dragon, turret, crate, crane, stone, LEFT, RIGHT } from './levels-8-kit.js';
import { LANTERN_2, STRETCH_1, STRETCH_2 } from './levels-8-harbour-open.js';

const GATE_HP = hpFor('gate');
const GATE_AT = 27000; // the anchor of the Bell Mole: the scroll stops 380 px on (course-hold.js stopAt)
export const BELFRY_STEP = 420; // px between the three belfries along the mole: wider than a loop's circle, so one loop never takes all three (the ring rule)
export const BELFRY_DROP = 90; // px the outer belfries stand lower than the middle one, which stands as high as a gate may
const BELFRIES = [[-1, GATE_DY_MAX - BELFRY_DROP], [0, GATE_DY_MAX], [1, GATE_DY_MAX - BELFRY_DROP]]; // [place along the mole, dy]

const WALLS = [
  [0, 0, W], [21000, 0, W], [21600, 200, 1720], [23800, 200, 1720], [24400, 0, W], // the quays close in a little at dusk, and open before the Mole
];

// Lanes of wind [at, h, v]: one over the first Train in stretch 1, one over the Train of stretch 3.
const GUSTS = [[2700, 700, 120], [19400, 1000, -140]];

const STRETCH_3 = [
  stone(16300, 700), turret(16550, 1000), stone(16600, 1240), // the second lantern's quiet stretch, as the first; the turret, before it, (2026-12-01: the guns down what came before fast, and the screen would sit bare)
  dragon(17300, 700), dragon(17660, 1300), // two dragons coiling at once: call one and set it on the other
  stone(18200, 1240), crane(18500, 1840, 1), smudge(18700, 700), smudge(19000, 1300), train(19500, 960), air(19900, 'u', 'cross', LEFT, 'fan'),
  stone(20300, 700), dragon(20400, 1000), crane(21100, 80, -1), smudge(21300, 1300), turret(21700, 560), turret(21700, 1360),
  crate(22100, 960, 2, 'bomb'), air(22300, 'g', 'swoop', 640, 'aimed'), air(22500, 'a', 'swoop', 1280, 'homing'),
  dragon(22900, 800), dragon(23300, 1200),
  stone(23900, 1240), smudge(24000, 600), air(24200, 'd', 'dive', 900, 'aimed'), turret(24500, 700), turret(24500, 1220), crane(24700, 1840, 1),
  air(24900, 'u', 'cross', RIGHT, 'ring'), crate(25100, 960, 2, 'life'), crane(25400, 80, -1), air(25700, 'g', 'dive', 640, 'aimed'),
  air(25800, 'g', 'dive', 1280, 'aimed'), smudge(26100, 960), air(26400, 'u', 'cross', LEFT, 'homing'),
  {
    // The Bell Mole: three belfries along a breakwater, a loop's width and more from one another; the elder dragon circles them while it lives, and its
    // body is a wall that soaks the shots (course-hold.js, course-dragon.js). Smudges and kites come round again every `period` s once it is gone.
    kind: 'hold', at: GATE_AT, period: 8, elder: true,
    targets: BELFRIES.map(([k, dy]) => ({ x: 960 + k * BELFRY_STEP, dy, hp: GATE_HP })),
    flights: [
      { t: 1, role: 'g', path: 'swoop', x: 500, pattern: 'fan' }, { t: 2.5, role: 'u', path: 'hang', x: 800, pattern: 'curtain' },
      { t: 4, role: 'd', path: 'dive', x: 1300, pattern: 'aimed' }, { t: 5.5, role: 'u', path: 'cross', x: RIGHT, pattern: 'homing' },
      { t: 7, role: 'u', path: 'hang', x: 1200, pattern: 'curtain' },
    ],
  },
];

const LEG_5 = {
  speed: 240,
  length: stopAt(STRETCH_3.at(-1)) + END_RUN, // the hold is the last entry: the scroll stops at it, and once it has fallen runs on END_RUN px more and clears
  starts: ['seed', 'line', 'lasso', 'brush'],
  land: LAND_HARBOUR, // the look of its ground (view only)
  walls: WALLS,
  gusts: GUSTS,
  spawns: [...STRETCH_1, ...STRETCH_2, ...STRETCH_3],
};

export const HARBOUR = course(311128, LEG_5);
