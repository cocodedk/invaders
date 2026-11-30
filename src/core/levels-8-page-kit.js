import { WIDTH as W, MID_X } from './kinds.js';
import { BAND_MIN } from './course-kinds.js';
import { smudge, flock, train, dragon, phoenix, turret, stack, crane, hedge } from './levels-8-kit.js';

// The set-pieces of Leg 7, the Last Page (levels-8-page.js): each is a function of its row `at`, returns the entries it is made of (the shorthand of
// levels-8-kit.js), and keeps its own gaps in named constants, so the leg's stretches are composed from them and a gap is tuned in one line.
// A piece is placed alone in open land: what stands near it is the leg's own call (course-fair-kit.js unfair() says whether it is fair).

export const SMUDGE_PAIR_GAP = 300; // px of scroll between the two Smudges of a pair: the second hangs as the first's curtains fall
export const SMUDGE_SPREAD = 340; // px each Smudge hangs from the pair's x: wide, so the ship has a column between the curtains
export const smudgePair = (at, x = MID_X) => [smudge(at, x - SMUDGE_SPREAD), smudge(at + SMUDGE_PAIR_GAP, x + SMUDGE_SPREAD)];

export const HEDGE_H = 120; // px: a hedge's height (at most -2 * SPAWN_Y, so it comes up whole)
export const HEDGE_W = 125; // px: a thorn piece's width (over the least, 2 * SHIP_R + THORN_SLACK), and what the runs beside the middle gap divide by, so they tile to the walls to the pixel
export const HEDGE_GAP = BAND_MIN + 120; // px: the way round a hedge, wider than BAND_MIN so the band rule counts it as a way round
export const hedgeRun = (at, gapX = MID_X) => hedge(at, HEDGE_H, HEDGE_W, [0, gapX - HEDGE_GAP / 2], [gapX + HEDGE_GAP / 2, W]);

export const FLOCK_ROW_GAP = 360; // px of scroll between the flocks of a row: a flock drifts down, so the next wheels in as the last is half gone
export const flockRow = (at, ...xs) => xs.map((x, i) => flock(at + i * FLOCK_ROW_GAP, x));

export const TRAIN_RUN_GAP = 900; // px of scroll between the trains of a run: a train's eight kites take that long to pass the screen's top half
export const trainRun = (at, ...xs) => xs.map((x, i) => train(at + i * TRAIN_RUN_GAP, x));

export const GUST_RUN_GAP = 620; // px of scroll between the trains of a run through a gust lane: closer than a plain run, but past LONE_GAP, so the leg's first train is still alone
export const GUST_RUN_SWAY = 260; // px: each train starts this far off the run's x, alternately left and right, so the lane's push takes them across
export const gustRun = (at, x = MID_X) => [-1, 1, -1].map((side, i) => train(at + i * GUST_RUN_GAP, x + side * GUST_RUN_SWAY));

export const QUAY_GAP = 300; // px of scroll between the two cranes of a quay: one on each bank, the second reaching across as the first lets go
export const QUAY_LEFT_X = 80; // px: where the left bank's crane stands
export const QUAY_RIGHT_X = W - QUAY_LEFT_X; // px: and the right's
export const craneQuay = (at) => [crane(at, QUAY_LEFT_X, -1), crane(at + QUAY_GAP, QUAY_RIGHT_X, 1)];

export const dragonAt = (at, x = MID_X) => [dragon(at, x)]; // one dragon: its coil needs the whole screen, so a piece never holds two

export const STACK_ROW_STEP = 560; // px between the stacks of a row: a plume's width and a gap, so BAND_MIN of the band stays open
export const stackRow = (at, x = MID_X - STACK_ROW_STEP / 2, n = 2) => Array.from({ length: n }, (_, i) => stack(at, x + i * STACK_ROW_STEP));

export const phoenixAt = (at, x = MID_X) => [phoenix(at, x)]; // one phoenix: its stoop crosses the whole screen, so a piece never holds two

export const TURRET_SPREAD = 360; // px each turret stands from the pair's x
export const turretPair = (at, x = MID_X) => [turret(at, x - TURRET_SPREAD), turret(at, x + TURRET_SPREAD)];
