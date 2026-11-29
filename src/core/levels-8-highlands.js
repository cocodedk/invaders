// Level data for world 22, Leg 4: the Kite Highlands (the design is docs/superpowers/specs/2026-11-28-world-22-leg-4-design.md). A heather moor in a rising
// wind, about two minutes of scroll at 240 px/s in three stretches split by two lanterns, ending on the Cairn Line. The first two stretches are in
// levels-8-highlands-open.js; this has the walls, the gust lanes, stretch 3 (Trains in gusts, Smudge curtains, Flocks, shard rows), the hold and the leg.
// The last Flock and the last Train come up early enough to be gone when the hold starts (course-fair-highlands.js, course-fair-flats.js).
import { WIDTH as W } from './kinds.js';
import { hpFor, END_RUN } from './course-kinds.js';
import { stopAt, GATE_DY_MAX } from './course-hold.js';
import { course, LAND_HIGHLANDS, air, smudge, flock, train, turret, crate, shardRow, shard, stone, LEFT, RIGHT } from './levels-8-kit.js';
import { LANTERN_2, STRETCH_1, STRETCH_2 } from './levels-8-highlands-open.js';

const GATE_HP = hpFor('gate');
const GATE_AT = 27100; // the anchor of the Cairn Line: the scroll stops 380 px on (course-hold.js stopAt)
export const CAIRN_STEP = 400; // px between the gates of the Cairn Line along its row: no three fit in one loop (the ring rule)
export const CAIRN_ZIG = 72; // px each gate stands off the row's line, alternately above and below it: a rope along the line is within reach of a gate (RUN_R + GROUND_R) by a sliver
export const GATE_ROPE_SHARE = 1 / 3; // the share of a gate's hp a rope along the row takes: one wash of RUN_DMG (course-run.js), the gun finishes
const CAIRN_X0 = 360;
const CAIRN_DY0 = 82; // the row's line rises 4 px a gate (the screen holds the gates to GATE_DY_MAX)

// The gates of the Cairn Line: a row leaning up to the right, each stood CAIRN_ZIG off the line, up and down in turn.
export const CAIRN_GATES = 4;
export const cairnRow = (i) => ({ x: CAIRN_X0 + i * CAIRN_STEP, dy: CAIRN_DY0 + 4 * i }); // the line the row runs along, at gate i
const CAIRN = Array.from({ length: CAIRN_GATES }, (_, i) => ({ x: cairnRow(i).x, dy: cairnRow(i).dy + (i % 2 === 0 ? CAIRN_ZIG : -CAIRN_ZIG), hp: GATE_HP }));
if (CAIRN.some((g) => g.dy < 0 || g.dy > GATE_DY_MAX)) throw new Error('the Cairn Line leaves the screen');

const WALLS = [
  [0, 0, W], [2400, 0, W], [3000, 200, 1720], [4400, 200, 1720], [5200, 0, W], // the moor's edge narrows a little, then opens
  [LANTERN_2, 0, W], [17800, 0, W], [18600, 240, 1680], [21000, 240, 1680], [21800, 0, W], // the high moor's gap
];

// Lanes of wind [at, h, v]: the first two alone in the open to show the fire curving; stretch 3 puts them over the Trains and Flocks.
const GUSTS = [
  [3500, 700, 120], [4400, 600, -120],
  [17100, 300, 140], [17400, 900, -140], [19200, 1000, 160], [21700, 900, -160], [22600, 900, 140], [25000, 800, -120],
];

const STRETCH_3 = [
  air(16000, 'g', 'swoop', 800, 'aimed'), stone(16300, 700), turret(16450, 1000), /* in view as the lantern is reached */ stone(16600, 1240), // the second lantern's quiet stretch, as the first
  train(17200, 960), stone(17500, 700), smudge(17500, 600), smudge(17700, 1300), flock(17900, 960), air(18100, 'u', 'cross', LEFT, 'fan'),
  air(18300, 'g', 'swoop', 640, 'aimed'), crate(18500, 960, 2, 'bomb'), ...shardRow(18700, 400, 1500, 275), air(19000, 'd', 'dive', 900, 'aimed'),
  train(19400, 700), turret(19900, 560), turret(19900, 1360), flock(20400, 1300), smudge(20600, 800), air(20900, 'a', 'swoop', 1000, 'homing'),
  ...shardRow(21200, 300, 1700, 350), train(21900, 1200), stone(22100, 700), air(22200, 'u', 'cross', RIGHT, 'ring'), flock(22800, 700), crate(23100, 960, 2, 'life'),
  shard(23300, 960), turret(23400, 560), turret(23400, 1360), smudge(23700, 1000), air(23900, 'd', 'dive', 1100, 'aimed'), train(24300, 960),
  air(24800, 'a', 'swoop', 1000, 'homing'), turret(25000, 520), turret(25000, 1400), air(25200, 'd', 'dive', 800, 'aimed'),
  ...shardRow(25500, 500, 1420, 460), crate(26000, 960, 2), air(26200, 'g', 'dive', 640, 'aimed'), air(26300, 'g', 'dive', 1280, 'aimed'),
  air(26600, 'u', 'cross', LEFT, 'fan'),
  {
    // The Cairn Line: gates along a row, each a loop's width from the next, off its line by CAIRN_ZIG (a rope along the row takes about GATE_ROPE_SHARE of
    // each, the gun finishes); Smudges and kites come round again every `period` s while it stands, and no Train and no Flock.
    kind: 'hold', at: GATE_AT, period: 8,
    targets: CAIRN,
    flights: [
      { t: 1, role: 'g', path: 'swoop', x: 500, pattern: 'fan' }, { t: 2.5, role: 'u', path: 'hang', x: 800, pattern: 'curtain' },
      { t: 4, role: 'd', path: 'dive', x: 1300, pattern: 'aimed' }, { t: 5.5, role: 'u', path: 'cross', x: RIGHT, pattern: 'homing' },
      { t: 7, role: 'u', path: 'hang', x: 1200, pattern: 'curtain' },
    ],
  },
];

const LEG_4 = {
  speed: 240,
  length: stopAt(STRETCH_3.at(-1)) + END_RUN, // the hold is the last entry: the scroll stops at it, and once it has fallen runs on END_RUN px more and clears
  starts: ['seed', 'line', 'lasso'],
  land: LAND_HIGHLANDS, // the look of its ground (view only)
  walls: WALLS,
  gusts: GUSTS,
  spawns: [...STRETCH_1, ...STRETCH_2, ...STRETCH_3],
};

export const HIGHLANDS = course(301128, LEG_4);
