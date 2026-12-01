// Level data for world 22, Leg 4, the first two stretches of the Kite Highlands (levels-8-highlands.js has the walls, the gusts, the third stretch, the hold and
// the leg). The shorthand is levels-8-kit.js's. The leg starts with the seed, the line and the lasso; its first lantern grants the brush. Stretch 1 is the
// moor's edge: kites, Smudges and a Flock, stone rows with turrets behind them, the first gust lanes (in the open, where the fire shows its curve), and one
// Kite Train, alone. Stretch 2 is the open moor: right after the lantern a stone row runs across the band with a Flock just past its far end, so the line that
// loops the Flock lies over the stones (the brush found by placement); then Trains alone in quiet air, stone rows and turret rows to draw ropes over.
import { air, smudge, flock, train, turret, crate, stone, stoneRow, lantern, LEFT, RIGHT } from './levels-8-kit.js';

export const LANTERN_1 = 7200; // grants the brush
export const LANTERN_2 = 15600;

export const STRETCH_1 = [
  stone(-80, 700), stone(80, 1240), // on the screen from the first tick: the start's quiet stretch has stones too (the pacing design, 2026-11-29)
  air(600, 'g', 'swoop', 600, 'aimed'), turret(800, 480), air(900, 'g', 'swoop', 1300, 'aimed'), turret(1100, 1440),
  air(1200, 'g', 'cross', LEFT, 'aimed'), air(1400, 'u', 'swoop', 700, 'aimed'), smudge(1700, 960), air(1900, 'c', 'swoop', 1500, 'aimed'),
  air(2100, 'g', 'cross', RIGHT, 'fan'), crate(2400, 960, 2), ...stoneRow(2600, 200, 760, 140), turret(2700, 1000), turret(2700, 1300),
  flock(3000, 1400), air(3200, 'g', 'swoop', 640, 'aimed'), smudge(3400, 1200), air(3600, 'd', 'cross', LEFT, 'aimed'),
  ...stoneRow(3700, 1200, 1600, 130), turret(3750, 900), air(3900, 'g', 'swoop', 900, 'aimed'),
  stone(4900, 1240), train(5200, 960), turret(5800, 1100), stone(5900, 700), // the first Kite Train, alone: no flight fills the screen once it is gone; the first flight comes half a screen after it: the alone time is halved (the owner, 2026-11-29; followGaps in test/core/course-lively-hunt.js)
  air(6750, 'g', 'swoop', 1000, 'aimed'), air(6850, 'g', 'cross', LEFT, 'aimed'), stone(6900, 700), air(7000, 'g', 'swoop', 1000, 'aimed'), stone(7200, 1240), lantern(LANTERN_1, 'brush'), // the crossing kite at 6850: the four guns down the swoops fast (2026-12-01); the lantern's quiet stretch: a stone on the screen from its arrival
  air(7350, 'g', 'swoop', 600, 'aimed'), air(7550, 'g', 'cross', RIGHT, 'aimed'), air(7750, 'g', 'swoop', 1300, 'aimed'), // the freed rows (the record is 8180): a respawn skips these
  stone(7800, 700), turret(8050, 1000), /* in view as the lantern is reached (see levels-8.js) */ stone(8200, 1240), // the quiet stretch goes on: the stones a respawn at the lantern rebuilds
];

export const STRETCH_2 = [
  turret(8700, 960), // in view just after the lantern's window, so the screen is not bare until the Flock
  ...stoneRow(8750, 160, 1360, 150), flock(9100, 1640), // the stone row, and the Flock just past its far end
  air(9300, 'g', 'swoop', 700, 'aimed'), turret(9400, 500), turret(9400, 1420), crate(9550, 960, 2, 'bomb'), air(10100, 'g', 'cross', LEFT, 'aimed'), // the crossing kite at 10100: the guns down the flights before fast, and the screen would sit bare (2026-12-01)
  train(10800, 960), stone(11300, 700), turret(11400, 1000), // the first Train after the brush, alone, in quiet air; its first flight comes half a screen after it
  ...stoneRow(12000, 300, 1620, 220), air(12300, 'u', 'cross', LEFT, 'fan'), smudge(12600, 800),
  crate(12900, 1130, 2, 'life'), train(13400, 1100), turret(14500, 560), turret(14500, 1360), ...stoneRow(14700, 200, 1700, 250),
  air(14900, 'g', 'swoop', 1300, 'aimed'), air(15100, 'd', 'dive', 800, 'aimed'),
  stone(15350, 700), stone(15600, 1240), lantern(LANTERN_2),
];
