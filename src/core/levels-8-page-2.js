// Level data for world 22, Leg 7, the Last Page: stretches 3 and 4 (levels-8-page.js has the leg). Stretch 3 adds Leg 4 over the highlands: Kite
// Trains, the first alone, and trains run through gust lanes (the lanes are levels-8-page.js GUSTS). Stretch 4 adds Leg 5 over the harbour: Margin
// Dragons, the first alone, and bell cranes on their quays.
import { flyover, air, smudge, flock, train, dragon, turret, crate, stone, shard, shardRow, LEFT, RIGHT } from './levels-8-kit.js';
import { smudgePair, hedgeRun, flockRow, trainRun, gustRun, craneQuay, dragonAt, turretPair } from './levels-8-page-kit.js';
import { hushAt, featherX } from './levels-8-page-1.js';

export const FLY_3 = flyover(29000, 300, 1620);
export const STRETCH_3 = [
  turret(29030, 600), train(hushAt(FLY_3), featherX(FLY_3)), stone(29900, 1400), turret(30220, 1300), air(30400, 'g', 'swoop', 700, 'aimed'),
  smudge(30700, 1400), ...gustRun(31000), turret(31200, 500), ...turretPair(31350), air(31500, 'd', 'dive', 1200, 'aimed'), shard(31700, 960), smudge(31850, 1300), crate(31900, 700, 2),
  air(32100, 'u', 'cross', RIGHT, 'fan'), flock(32400, 1300), turret(32600, 1500), air(32800, 'g', 'swoop', 600, 'aimed'), ...hedgeRun(33100, 900),
  air(33300, 'd', 'dive', 1400, 'aimed'), smudge(33450, 600), ...trainRun(33600, 700, 1300), turret(33800, 400), smudge(34000, 1200), crate(34300, 1500, 2, 'bomb'),
  air(34500, 'a', 'swoop', 960, 'homing'), smudge(34650, 1500), ...shardRow(34800, 400, 1500, 275), air(35000, 'g', 'cross', LEFT, 'aimed'), turret(35200, 1400),
  ...gustRun(35500, 900), air(35700, 'd', 'dive', 600, 'aimed'), turret(35900, 1500), flock(36200, 700), air(36400, 'u', 'swoop', 1300, 'homing'),
  ...turretPair(36550), ...smudgePair(36700), turret(37000, 500), air(37200, 'c', 'swoop', 1100, 'aimed'), smudge(37350, 600), train(37500, 1300), crate(37700, 600, 2),
  air(37900, 'g', 'swoop', 800, 'fan'), ...hedgeRun(38200, 1300), air(38300, 'd', 'dive', 960, 'aimed'), turret(38500, 1500), shard(38700, 700),
  smudge(38900, 960), ...flockRow(39000, 1300, 600), air(39200, 'u', 'cross', RIGHT, 'ring'), turret(39400, 960), ...gustRun(39700), air(39900, 'a', 'dive', 1400, 'aimed'),
  turret(40100, 400), ...turretPair(40250), smudge(40400, 1300), crate(40600, 960, 2, 'life'), air(40800, 'g', 'swoop', 600, 'aimed'), ...hedgeRun(40900, 700), ...shardRow(41100, 300, 1700, 350),
  train(41300, 700), air(41500, 'd', 'dive', 1300, 'aimed'), turret(41700, 1500), ...smudgePair(41900), air(42200, 'u', 'swoop', 900, 'homing'),
  turret(42400, 500), turret(42400, 1420), air(42600, 'g', 'cross', LEFT, 'fan'), stone(42800, 960),
];

export const FLY_4 = flyover(43400, 200, 1720);
export const STRETCH_4 = [
  turret(43430, 1400), ...dragonAt(hushAt(FLY_4), featherX(FLY_4)), stone(44300, 600), turret(44620, 500), air(44800, 'g', 'swoop', 1300, 'aimed'),
  ...craneQuay(45100), air(45300, 'd', 'dive', 960, 'aimed'), smudge(45600, 700), turret(45800, 1400), flock(46000, 1200), crate(46200, 700, 2), ...turretPair(46350),
  air(46400, 'u', 'cross', RIGHT, 'fan'), ...hedgeRun(46550, 600), train(46700, 960), turret(46900, 500), shard(47100, 1300), smudge(47150, 600), air(47300, 'g', 'swoop', 700, 'aimed'),
  ...hedgeRun(47600, 1300), air(47800, 'd', 'dive', 1400, 'aimed'), dragon(48100, 700), turret(48300, 1500), air(48500, 'a', 'swoop', 1100, 'homing'),
  smudge(48650, 1300), ...craneQuay(48800), smudge(49100, 960), crate(49300, 1200, 2, 'bomb'), air(49500, 'g', 'cross', LEFT, 'aimed'), turret(49700, 600),
  ...flockRow(49900, 600, 1300), ...turretPair(49950), air(50100, 'u', 'swoop', 1300, 'homing'), ...shardRow(50400, 400, 1500, 275), smudge(50550, 1300), turret(50600, 1400),
  ...trainRun(50800, 1300, 700), air(51000, 'd', 'dive', 800, 'aimed'), ...hedgeRun(51150, 1300), ...smudgePair(51300), turret(51500, 960), air(51700, 'c', 'swoop', 1300, 'aimed'),
  dragon(52000, 1200), crate(52200, 600, 2), smudge(52350, 700), ...craneQuay(52500), air(52700, 'g', 'swoop', 960, 'fan'), turret(52900, 1400),
  ...hedgeRun(53200, 600), air(53300, 'd', 'dive', 1300, 'aimed'), ...turretPair(53500), flock(53600, 700), turret(53800, 1500), air(54000, 'u', 'cross', RIGHT, 'ring'),
  smudge(54300, 1300), train(54500, 600), crate(54700, 960, 2, 'life'), air(54900, 'a', 'dive', 1100, 'aimed'), turret(55100, 500),
  ...craneQuay(55400), dragon(55700, 960), air(55900, 'g', 'swoop', 700, 'aimed'), smudge(55950, 600), shard(56100, 1300), turret(56300, 1400),
  ...smudgePair(56600), air(56800, 'd', 'dive', 960, 'aimed'), turret(57000, 600), turret(57150, 1400), air(57200, 'u', 'swoop', 1200, 'homing'), stone(57400, 960),
];
