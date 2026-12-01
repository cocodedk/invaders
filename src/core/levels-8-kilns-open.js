// Level data for world 22, Leg 6, the first two stretches of the Kiln Downs (levels-8-kilns.js has the walls, the third stretch, the hold and the leg).
// The shorthand is levels-8-kit.js's. The leg starts with the seed, the line, the lasso, the brush and the voice; its first lantern grants the light.
// Stretch 1 is the lower downs: Smudges and kites over the slopes, turrets on the banks, the first kiln stack alone (its plume catches the line, the brush
// puts the coal out), then one Cinder Phoenix alone: shot down it folds to ash, the heap stirs and the bird rises again unless the gun puts it out.
// Stretch 2 is the firefly meadows: right after the lantern one phoenix over open meadow, so the natural loop round its heap kindles it (the light is
// found by placement); then a stack row with a phoenix weaving between, a long line and a small loop at the far end sending the brush's colour back
// across a heap, and a second row of stacks.
import { air, smudge, turret, crate, stack, phoenix, stone, lantern, LEFT, RIGHT } from './levels-8-kit.js';

export const LANTERN_1 = 7200; // grants the light
export const LANTERN_2 = 15600;

export const STRETCH_1 = [
  stone(-80, 700), stone(80, 1240), // on the screen from the first tick: the start's quiet stretch has stones too (the pacing design, 2026-11-29)
  air(600, 'g', 'swoop', 600, 'aimed'), turret(800, 200), air(900, 'g', 'swoop', 1300, 'aimed'), turret(1000, 1720),
  air(1100, 'g', 'cross', LEFT, 'aimed'), smudge(1300, 960), air(1500, 'u', 'swoop', 700, 'aimed'), air(1700, 'g', 'cross', RIGHT, 'fan'),
  stone(1800, 500), stone(2500, 1400), air(2750, 'g', 'swoop', 1300, 'aimed'), turret(2800, 700), stack(3100, 1300), air(3500, 'g', 'swoop', 700, 'aimed'), turret(4300, 300), turret(4400, 1620), air(4400, 'g', 'swoop', 1300, 'aimed'), // the first kiln stack, alone: no flight fills the screen once it is gone: the alone time is halved (the owner, 2026-11-29; aloneGaps in test/core/course-lively-hunt.js)
  stone(4500, 600), turret(4540, 1000), stone(4800, 1300), phoenix(5700, 960), // the first phoenix, alone: it swoops, sheds ash, stoops; downed, its heap stirs and it rises again
  stone(6100, 700), air(6300, 'g', 'swoop', 600, 'aimed'), stone(6900, 1240), turret(6950, 1400), stone(7200, 700), lantern(LANTERN_1, 'light'), // the lantern's quiet stretch: a stone on the screen from its arrival
  air(7550, 'g', 'cross', RIGHT, 'aimed'), air(7600, 'g', 'cross', LEFT, 'aimed'), stone(7800, 1240), // the freed rows (the record is 8180): a respawn skips these; nothing but stones within LONE_GAP of the phoenix (the bird rule)
  stone(8200, 700), // the quiet stretch goes on: the stones a respawn at the lantern rebuilds
];

export const STRETCH_2 = [
  phoenix(8800, 960), // right after the lantern: a phoenix over open meadow, alone
  air(9400, 'g', 'swoop', 1300, 'aimed'), stone(9500, 1400), air(10300, 'g', 'swoop', 1300, 'aimed'), crate(10500, 960, 2, 'bomb'), turret(10850, 1500),
  stack(11100, 560), stack(11100, 1360), phoenix(11400, 960), stack(11800, 960), // the row, and a phoenix weaving between its stacks
  air(12300, 'u', 'cross', LEFT, 'fan'), smudge(12600, 700), turret(12900, 300), turret(12900, 1620),
  stack(13400, 420), stack(13400, 1500), phoenix(13800, 700), crate(14400, 1130, 2, 'life'), air(14800, 'd', 'dive', 800, 'aimed'),
  smudge(15100, 1300),
  stone(15350, 700), stone(15600, 1240), lantern(LANTERN_2),
];
