// Level data for world 22, Leg 5, the first two stretches of the Harbour of Bells (levels-8-harbour.js has the walls, the gusts, the third stretch, the hold
// and the leg). The shorthand is levels-8-kit.js's. The leg starts with the seed, the line, the lasso and the brush; its first lantern grants the voice.
// Stretch 1 is the outer harbour: kites and Smudges, turrets on the quays, one Kite Train alone, the first bell crane alone, and one Margin Dragon alone,
// to be coiled round and shot at and slipped. Stretch 2 is the inner harbour: right after the lantern a dragon coils in open water with a Flock wheeling
// beyond it, so the natural loop round the coil calls it and the called dragon is led through the Flock (the call found by placement); then dragons and
// cranes apart, and a turret row to lead a called dragon down.
import { air, smudge, flock, train, dragon, turret, crate, crane, stone, lantern, LEFT, RIGHT } from './levels-8-kit.js';

export const LANTERN_1 = 7200; // grants the voice
export const LANTERN_2 = 15600;
const QUAY_L = 80; // x of a crane on the left quay (its arm reaches right)
const QUAY_R = 1840; // and on the right quay

export const STRETCH_1 = [
  stone(-80, 700), stone(80, 1240), // on the screen from the first tick: the start's quiet stretch has stones too (the pacing design, 2026-11-29)
  air(600, 'g', 'swoop', 600, 'aimed'), turret(800, 140), air(900, 'g', 'swoop', 1300, 'aimed'), turret(1000, 1780),
  air(1100, 'g', 'cross', LEFT, 'aimed'), air(1500, 'u', 'swoop', 700, 'aimed'), smudge(1500, 960), turret(1630, 1200), turret(1640, 300),
  stone(2700, 1240), train(2800, 960), // the first Kite Train, alone: no flight fills the screen once it is gone: the alone time is halved (the owner, 2026-11-29; aloneGaps in test/core/course-lively-hunt.js)
  crane(4100, QUAY_L, -1), air(4200, 'g', 'swoop', 1300, 'aimed'), // the first bell crane, alone
  turret(4700, 1780), // between the crane and the dragon, outside both their lone gaps: eight kites down the crane fast (2026-12-02)
  dragon(5360, 960), // the first dragon, alone: it coils round the glider, loops slip off it, the gun plinks its body
  stone(5800, 700), air(5950, 'g', 'swoop', 1300, 'aimed'), turret(6560, 700), air(6600, 'g', 'swoop', 640, 'aimed'),
  stone(6900, 700), air(7000, 'g', 'swoop', 1000, 'aimed'), stone(7200, 1240), lantern(LANTERN_1, 'voice'), // the lantern's quiet stretch: a stone on the screen from its arrival
  air(7350, 'g', 'swoop', 600, 'aimed'), air(7550, 'g', 'cross', RIGHT, 'aimed'), // the freed rows (the record is 8180): a respawn skips these
  stone(7800, 700), air(7950, 'g', 'cross', LEFT, 'aimed'), /* freed too: a crossing kite since the new guns (2026-12-01) */ stone(8200, 1240), // the quiet stretch goes on: the stones a respawn at the lantern rebuilds
];

export const STRETCH_2 = [
  dragon(8720, 700), flock(9300, 1500), // right after the lantern: a dragon in open water, a Flock wheeling beyond it
  stone(9900, 1240), air(10300, 'g', 'swoop', 1300, 'aimed'), crate(10500, 960, 2, 'bomb'), dragon(10900, 1300),
  crane(11900, QUAY_R, 1), air(12100, 'u', 'cross', LEFT, 'fan'), smudge(12400, 700),
  dragon(12900, 960), turret(13500, 420), turret(13500, 760), turret(13500, 1100), turret(13500, 1440), // the row a called dragon is led down
  crate(14100, 1130, 2, 'life'), crane(14500, QUAY_L, -1), smudge(14800, 1300), air(15000, 'd', 'dive', 800, 'aimed'),
  air(15200, 'g', 'cross', RIGHT, 'aimed'),
  stone(15350, 700), stone(15600, 1240), lantern(LANTERN_2),
];
