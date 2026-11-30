// Level data for world 22, Leg 7, the Last Page: stretches 5 and 6 (levels-8-page.js has the leg). Stretch 5 adds Leg 6 over the kilns: Cinder
// Phoenixes, the first alone, and kiln stacks. Stretch 6, on the Last Page, is everything at once and the thickest; its last Flock, dragon, phoenix,
// train and crane come up early enough to be gone when the bird's hold stops the scroll (course-fair-flats.js, -harbour.js, -highlands.js, -kilns.js).
import { flyover, air, smudge, flock, train, dragon, phoenix, turret, crate, stone, pillar, shard, shardRow, LEFT, RIGHT } from './levels-8-kit.js';
import { smudgePair, hedgeRun, flockRow, trainRun, gustRun, craneQuay, stackRow, phoenixAt, turretPair } from './levels-8-page-kit.js';
import { hushAt, featherX, PIER } from './levels-8-page-1.js';

export const FLY_5 = flyover(57800, 300, 1620);
export const STRETCH_5 = [
  turret(57830, 1400), ...phoenixAt(hushAt(FLY_5), featherX(FLY_5)), stone(58800, 600), turret(59020, 500), air(59200, 'g', 'swoop', 1300, 'aimed'),
  ...stackRow(59500), air(59700, 'd', 'dive', 960, 'aimed'), smudge(59900, 600), smudge(60000, 1400), turret(60200, 600), flock(60400, 1200), ...turretPair(60450), crate(60600, 700, 2),
  air(60800, 'u', 'cross', RIGHT, 'fan'), ...hedgeRun(60950, 700), phoenix(61100, 1300), turret(61300, 500), train(61600, 700), air(61800, 'g', 'swoop', 1100, 'aimed'), smudge(62000, 1500),
  ...stackRow(62100, 400, 3), air(62300, 'd', 'dive', 1300, 'aimed'), ...craneQuay(62600), turret(62900, 960), dragon(63100, 960),
  ...turretPair(63250), smudge(63400, 600), crate(63600, 1300, 2, 'bomb'), air(63800, 'a', 'swoop', 900, 'homing'), ...turretPair(64000), shard(64200, 960),
  phoenix(64500, 700), smudge(64650, 960), ...hedgeRun(64800, 1300), air(64900, 'g', 'cross', LEFT, 'aimed'), ...flockRow(65200, 1300, 600), turret(65400, 400),
  ...stackRow(65700), air(65900, 'u', 'swoop', 1200, 'homing'), ...smudgePair(66200), crate(66400, 960, 2), air(66600, 'd', 'dive', 700, 'aimed'), ...turretPair(66700),
  phoenix(66900, 1200), ...hedgeRun(67000, 1300), turret(67100, 1500), ...trainRun(67300, 700, 1300), air(67500, 'c', 'swoop', 960, 'aimed'), smudge(67700, 1300), ...shardRow(67800, 400, 1500, 275),
  ...turretPair(68100), dragon(68300, 700), smudge(68000, 960), air(68500, 'g', 'swoop', 1300, 'fan'), ...stackRow(68800, 500), smudge(69100, 1300), crate(69300, 700, 2, 'life'),
  phoenix(69500, 960), air(69700, 'u', 'cross', RIGHT, 'ring'), turret(69900, 500), ...craneQuay(70200), air(70400, 'd', 'dive', 1100, 'aimed'), ...turretPair(70600),
  flock(70700, 700), turret(70900, 1400), ...hedgeRun(71000, 600), ...smudgePair(71200), air(71400, 'a', 'dive', 960, 'aimed'), turret(71600, 600), stone(71800, 1300),
];

export const FLY_6 = flyover(72200, 160, 1760);
export const STRETCH_6 = [
  turret(72230, 1400), ...phoenixAt(hushAt(FLY_6), featherX(FLY_6)), ...flockRow(72900, 600, 1300), air(73000, 'g', 'swoop', 1300, 'aimed'),
  ...stackRow(73300), ...smudgePair(73500), dragon(73800, 960), turret(73900, 500), ...trainRun(74100, 1300, 600), air(74200, 'd', 'dive', 700, 'aimed'),
  smudge(74400, 1500), ...craneQuay(74500), crate(74700, 960, 2, 'bomb'), ...shardRow(74900, 400, 1500, 275), air(75000, 'u', 'cross', RIGHT, 'fan'), phoenix(75200, 1300),
  ...turretPair(75400), ...hedgeRun(75700, 1300), air(75800, 'a', 'swoop', 960, 'homing'), ...gustRun(76000), smudge(76100, 600), flock(76300, 1300),
  ...stackRow(76600, 400, 3), air(76800, 'g', 'cross', LEFT, 'aimed'), dragon(77000, 700), ...hedgeRun(77050, 1300), crate(77200, 1300, 2), air(77300, 'd', 'dive', 1300, 'aimed'),
  ...turretPair(77500), phoenix(77700, 600), ...smudgePair(77900), ...craneQuay(78200), air(78400, 'u', 'swoop', 1200, 'homing'),
  ...flockRow(78600, 1300, 700), ...shardRow(78900, 300, 1700, 350), air(79000, 'c', 'swoop', 960, 'aimed'), ...trainRun(79200, 700, 1300),
  ...stackRow(79500), air(79700, 'd', 'dive', 960, 'aimed'), ...turretPair(79900), dragon(80100, 1200), smudge(80300, 1400), crate(80500, 700, 2, 'life'),
  ...hedgeRun(80800, 600), air(80900, 'g', 'swoop', 1300, 'fan'), phoenix(81100, 960), ...gustRun(81300, 1100), turret(81400, 400), flock(81600, 600), smudge(81800, 1300),
  ...craneQuay(81900), air(82100, 'a', 'dive', 800, 'aimed'), ...stackRow(82300, 400, 3), dragon(82600, 960), ...smudgePair(82800),
  air(83000, 'u', 'cross', LEFT, 'ring'), ...hedgeRun(83050, 600), flock(83200, 1300), ...turretPair(83400), ...shardRow(83700, 400, 1500, 275), phoenix(83900, 700),
  air(84000, 'd', 'dive', 1300, 'aimed'), ...trainRun(84200, 1300), smudge(84300, 700), crate(84400, 960, 2, 'bomb'), ...stackRow(84600), phoenix(84900, 1300),
  air(85000, 'g', 'swoop', 600, 'aimed'), ...craneQuay(85100), ...turretPair(85300), smudge(85500, 960), air(85600, 'u', 'swoop', 1300, 'homing'),
  pillar(85800, 960, ...PIER), air(85900, 'd', 'dive', 700, 'aimed'), ...turretPair(86000), air(86100, 'g', 'cross', RIGHT, 'fan'), smudge(86200, 1300),
  shard(86300, 600), air(86400, 'a', 'swoop', 1100, 'homing'), stone(86500, 1500),
];
