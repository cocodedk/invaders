// Level data for world 22, Leg 7, the Last Page: stretches 1 and 2 (levels-8-page.js has the walls, the lands, the gusts, the hold and the leg; the
// set-pieces are levels-8-page-kit.js). Stretch 1 brings back Legs 1 and 2 over the valley and the wood: kites and darts, stones, turrets, crates,
// pillars, the walls' narrowing, Smudges and thorn hedges. Stretch 2 adds Leg 3 over the flats: Flocks and mirror shards, the first two Flocks alone.
import { FLYOVER_SECS, flyover, air, smudge, flock, turret, crate, stone, pillar, shard, shardRow, LEFT, RIGHT } from './levels-8-kit.js';
import { smudgePair, hedgeRun, flockRow, turretPair } from './levels-8-page-kit.js';

export const PAGE_SPEED = 250; // px/s: the leg's scroll, above Leg 6's 240
// px of scroll from a flyover's row to its middle feather peeling, over the middle of its crossing (course-flyover-view.js featherDrops): where a
// stretch's new Hush comes up, so the bird is seen to bring it.
const FEATHER_LEAD = (PAGE_SPEED * FLYOVER_SECS) / 2;
export const featherX = ([, fromX, toX]) => (fromX + toX) / 2;
export const hushAt = (fly) => fly[0] + FEATHER_LEAD; // the row the stretch's first new Hush comes up at

export const PIER = [140, 150]; // a pillar's width and height in the river

export const FLY_1 = flyover(600, 360, 1560);
export const STRETCH_1 = [
  stone(-80, 700), stone(80, 1240), stone(400, 960), // the start's quiet stretch: stones only
  air(520, 'g', 'swoop', 600, 'aimed'), air(700, 'g', 'swoop', 1320, 'aimed'), smudge(hushAt(FLY_1), featherX(FLY_1)), turret(1300, 500),
  stone(1500, 1500), air(1700, 'd', 'dive', 800, 'aimed'), air(1900, 'g', 'cross', LEFT, 'aimed'), crate(2100, 1200, 2), turret(2300, 1400),
  air(2500, 'g', 'swoop', 700, 'fan'), pillar(2700, 960, ...PIER), air(2800, 'd', 'dive', 1200, 'aimed'),
  turret(3200, 500), turret(3200, 1420), air(3300, 'u', 'cross', RIGHT, 'fan'), air(3500, 'g', 'swoop', 960, 'aimed'), // the banks close in
  ...smudgePair(3800), crate(4000, 960, 2, 'bomb'), air(4300, 'd', 'dive', 700, 'aimed'), air(4400, 'd', 'dive', 1220, 'aimed'),
  pillar(4600, 700, ...PIER), pillar(4600, 1220, ...PIER), turret(4850, 960), air(5000, 'u', 'swoop', 1300, 'homing'), air(5200, 'g', 'cross', LEFT, 'aimed'),
  turret(5400, 600), turret(5400, 1320), air(5700, 'c', 'swoop', 960, 'aimed'), stone(5800, 400), air(6000, 'g', 'swoop', 1500, 'fan'),
  ...hedgeRun(6300), air(6450, 'd', 'dive', 960, 'aimed'), smudge(6700, 500), turret(6900, 1400), air(7000, 'g', 'cross', RIGHT, 'aimed'),
  crate(7200, 700, 2), air(7700, 'u', 'swoop', 1300, 'aimed'), air(8000, 'g', 'swoop', 960, 'aimed'), turret(8200, 1500),
  air(8400, 'd', 'dive', 700, 'aimed'), air(8600, 'g', 'swoop', 1200, 'fan'), ...hedgeRun(8900, 1300), air(9000, 'u', 'cross', LEFT, 'ring'),
  turret(9200, 400), crate(9400, 960, 2, 'life'), air(9600, 'a', 'swoop', 700, 'homing'), ...smudgePair(9900), air(10100, 'd', 'dive', 1300, 'aimed'),
  turret(10300, 600), turret(10300, 1320), air(10700, 'g', 'cross', RIGHT, 'fan'), air(10900, 'c', 'swoop', 800, 'aimed'),
  pillar(11200, 500, ...PIER), pillar(11200, 1420, ...PIER), air(11300, 'd', 'dive', 960, 'aimed'), smudge(11500, 1300), turret(11700, 700),
  air(11900, 'u', 'swoop', 1200, 'homing'), ...hedgeRun(12200, 1200), air(12300, 'g', 'swoop', 600, 'aimed'), air(12600, 'g', 'cross', RIGHT, 'aimed'),
  crate(12800, 960, 2, 'bomb'), air(13000, 'a', 'dive', 800, 'aimed'), turret(13200, 520), turret(13200, 1400), air(13500, 'u', 'cross', LEFT, 'fan'),
  air(13900, 'd', 'dive', 1300, 'aimed'), stone(14200, 1500), air(14300, 'g', 'swoop', 960, 'aimed'),
];

export const FLY_2 = flyover(14600, 160, 1760);
const FLOCK_1 = hushAt(FLY_2);
const FLOCK_2 = FLOCK_1 + 1200; // the second Flock, alone as the first: the turret between them stands a lone window from each
export const STRETCH_2 = [
  turret(14620, 1400), flock(FLOCK_1, featherX(FLY_2)), stone(15500, 500), turret(15820, 500), flock(FLOCK_2, 1300), stone(16700, 700),
  turret(17020, 1500), air(17100, 'g', 'swoop', 700, 'aimed'), ...shardRow(17400, 400, 1500, 275), air(17600, 'd', 'dive', 1200, 'aimed'),
  smudge(17900, 600), air(18100, 'u', 'cross', RIGHT, 'fan'), crate(18300, 960, 2), flock(18600, 700), turret(18800, 1400),
  air(19000, 'g', 'swoop', 1300, 'aimed'), shard(19200, 960), ...turretPair(19450), air(19400, 'd', 'dive', 800, 'aimed'), ...hedgeRun(19700, 1300), smudge(19900, 1500),
  turret(20100, 500), air(20300, 'u', 'swoop', 960, 'homing'), ...flockRow(20600, 600, 1300), smudge(20800, 1400), ...shardRow(21000, 300, 1700, 350),
  air(21200, 'g', 'cross', LEFT, 'aimed'), turret(21400, 1400), crate(21600, 700, 2, 'bomb'), air(21800, 'd', 'dive', 1100, 'aimed'),
  ...smudgePair(22100), pillar(22400, 960, ...PIER), air(22500, 'c', 'swoop', 600, 'aimed'), flock(22800, 1200), turret(23000, 400),
  air(23200, 'u', 'cross', RIGHT, 'ring'), ...turretPair(23300), ...shardRow(23500, 500, 1420, 460), air(23700, 'a', 'swoop', 1000, 'homing'), turret(23900, 1500),
  ...hedgeRun(24200, 700), air(24300, 'g', 'swoop', 1300, 'fan'), smudge(24600, 1300), flock(24800, 600), air(25000, 'd', 'dive', 960, 'aimed'),
  turret(25200, 600), turret(25200, 1320), smudge(25300, 500), shard(25500, 960), air(25600, 'u', 'swoop', 700, 'homing'), crate(25800, 1200, 2, 'life'),
  ...flockRow(26100, 1300, 700), air(26300, 'g', 'cross', LEFT, 'fan'), ...shardRow(26600, 400, 1500, 275), air(26800, 'd', 'dive', 800, 'aimed'),
  turret(27000, 1400), ...turretPair(27150), smudge(27300, 700), air(27500, 'a', 'dive', 1200, 'aimed'), turret(27700, 500), air(27900, 'u', 'cross', RIGHT, 'fan'),
  ...hedgeRun(28200, 1100), air(28300, 'g', 'swoop', 600, 'aimed'), crate(28500, 960, 2), stone(28800, 1500),
];
