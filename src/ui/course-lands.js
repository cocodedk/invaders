// What differs from land to land in the look of a course (world 22), looked up once a frame by the land's id (the valley, Leg 1, has none, and is the default;
// the core never reads the id): course-land-art.js bakes a strip with its fill, painter and the line the blank past the land's end leads on from, course-view.js
// fills the rock, and draws what lies over the land (the night), course-objects.js draws a hold's gates.
//   landOf(id) -> { fill, paint, lineX, rock, gate: { sprite(awake), eye }, back }   fill: the strip's colour; rock: the rock's fill; eye: a gate's pupil opens
//                                             with it; back: draws over the land, under every threat (undefined for most)
import { PAL } from './wander-kit.js';
import { LAND_WOOD, LAND_HIGHLANDS, LAND_HARBOUR, LAND_KILNS, LAND_FLATS } from '../core/levels-8-kit.js';
import { riverAt, paintValley } from './course-land-valley.js';
import { pathAt, paintWood } from './course-land-wood.js';
import { MOOR_LINE_X, paintMoor } from './course-land-moor.js';
import { paintHarbour } from './course-land-harbour.js';
import { paintKilns } from './course-land-kilns.js';
import { paintFlats } from './course-land-flats.js';
import { gateSprite } from './course-sprites.js';
import { thicketGateSprite } from './course-sprites-wood.js';
import { belfrySprite } from './course-sprites-harbour.js';
import { drawNight, kilnMouthSprite } from './course-sprites-kilns.js';

const riverX = (at) => riverAt(at).x; // the pencil line past the land's end is the river's middle, run on, or the path's middle on the wood
const pathX = (at) => pathAt(at).x;
const VALLEY = { fill: PAL.paint, paint: paintValley, lineX: riverX, rock: PAL.rock, gate: { sprite: gateSprite, eye: true }, back: undefined };
const land = (spec) => ({ ...VALLEY, ...spec });

// The moor, the harbour, the downs and the flats have no river or path: their line runs down the middle (MOOR_LINE_X, course-land-moor.js).
const LANDS = {
  [LAND_WOOD]: land({ paint: paintWood, lineX: pathX, rock: PAL.canopyEdge, gate: { sprite: thicketGateSprite, eye: true } }),
  [LAND_HIGHLANDS]: land({ fill: PAL.moor, paint: paintMoor, lineX: MOOR_LINE_X }),
  [LAND_HARBOUR]: land({ fill: PAL.water, paint: paintHarbour, lineX: MOOR_LINE_X, gate: { sprite: belfrySprite, eye: false } }),
  [LAND_KILNS]: land({ fill: PAL.downs, paint: paintKilns, lineX: MOOR_LINE_X, gate: { sprite: kilnMouthSprite, eye: false }, back: drawNight }),
  [LAND_FLATS]: land({ fill: PAL.salt, paint: paintFlats, lineX: MOOR_LINE_X }),
};

export const landOf = (id) => LANDS[id] ?? VALLEY;
