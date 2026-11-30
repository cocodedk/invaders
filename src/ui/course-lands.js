// What differs from land to land in the look of a course (world 22), looked up once a frame by the land's id (the valley, Leg 1, has none, and is the default;
// the core never reads the id): course-land-art.js bakes a strip with its fill, painter and the line the blank past the land's end leads on from, course-view.js
// fills the rock, and draws what lies over the land (the night), course-objects.js draws a hold's gates.
//   landAt(courseData, row) -> id   the id of the land under a row of the course
//   landShares(courseData, lo, hi) -> Map   the share of the rows [lo, hi] each land covers, so a land's `back` can fade with it
//   landOf(id) -> { fill, paint, lineX, rock, gate: { sprite(awake), eye }, back }   fill: the strip's colour; rock: the rock's fill; eye: a gate's pupil opens
//                                             with it; back(ctx, course, t, ship, share): draws over the land, under every threat, faded by the share of the screen the land covers (undefined for most)
import { PAL } from './wander-kit.js';
import { LAND_WOOD, LAND_HIGHLANDS, LAND_HARBOUR, LAND_KILNS, LAND_FLATS, LAND_PAGE } from '../core/levels-8-kit.js';
import { riverAt, paintValley } from './course-land-valley.js';
import { pathAt, paintWood } from './course-land-wood.js';
import { MOOR_LINE_X, paintMoor } from './course-land-moor.js';
import { paintHarbour } from './course-land-harbour.js';
import { paintKilns } from './course-land-kilns.js';
import { paintFlats } from './course-land-flats.js';
import { paintPage } from './course-land-page.js';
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
  [LAND_PAGE]: land({ fill: PAL.parchment, paint: paintPage, lineX: MOOR_LINE_X }), // Leg 7: blank parchment ruled with construction lines
};

export const landOf = (id) => LANDS[id] ?? VALLEY;
// The land under a row of the course: a course's `lands` ([[at, id], ...], by `at`, on multiples of STRIP_SPAN so a strip has one land) says where each
// land begins, the last entry at or below the row wins; before the first, or with no `lands`, it is the course's `land`.
// The share of the rows [lo, hi] each land covers (a Map of id to 0..1), by the same rule as landAt: a land holds the rows from its `at` to the next entry's.
export function landShares(courseData, lo, hi) {
  const starts = [[-Infinity, courseData.land], ...(courseData.lands ?? [])];
  const shares = new Map();
  starts.forEach(([at, id], i) => {
    const covered = Math.min(hi, starts[i + 1]?.[0] ?? Infinity) - Math.max(lo, at);
    if (covered > 0) shares.set(id, (shares.get(id) ?? 0) + covered / (hi - lo));
  });
  return shares;
}
export const landAt = (courseData, row) => courseData.lands?.findLast(([at]) => at <= row)?.[1] ?? courseData.land;
