// The things that stand on the ground of a course (world 22), drawn by course-view.js over the parchment and the rock and under the craft:
// standing stones (shut eye), turrets (a stone with its eye open), crates (a grey cage with the prize glimmering inside), pillars (the
// slatted boxes that ram, drawn exactly as big as they are), the hold's gates (a stone ring round an eye that opens while the hold stands)
// and the lanterns (dull until reached, then brass with a gold glow). Each is a baked sprite (course-sprites.js) blitted about its own centre
// (course.ground, y from the scroll); the awake eyes' pupils breathe and the lit lanterns' glow swells, live, each a cached sprite scaled. The
// last lantern reached is drawn from course.check when it is not on the list, as it is after a respawn. No path, no gradient and no shadow
// blur a frame.
import { H, glow, addGlow } from './sprites.js';
import { RESPAWN_Y } from '../core/course-check.js';
import { PAL } from './wander-kit.js';
import { thornSprite, thicketGateSprite } from './course-sprites-wood.js';
import { shardSprite } from './course-sprites-flats.js';
import { LAND_WOOD, LAND_HARBOUR, LAND_KILNS } from '../core/levels-8-kit.js';
import { CRANE_L } from '../core/course-crane.js';
import { belfrySprite, drawCrane } from './course-sprites-harbour.js';
import { drawAsh } from './course-fire-view.js';
import { plumeOf } from '../core/course-stack.js';
import { drawStack, kilnMouthSprite } from './course-sprites-kilns.js';
import {
  OBJECT_SCALE, PILLAR_PAD, LANTERN, LANTERN_SCALE, PUPIL,
  stoneSprite, turretSprite, gateSprite, crateSprite, pillarSprite, lanternSprite, pupilSprite,
} from './course-sprites.js';

export const OFFSCREEN = 80; // px beyond the screen an object is still drawn (its half height counts too; a lit lantern by its glow)
export const LANTERN_TOL = 24; // px: a reached lantern on the list this near the check's place is that lantern
export const PUPIL_RATE = 6; // rad/s: how fast an awake eye's pupil breathes (the mockup's)
export const GLOW = { r: 120, swell: 6, rate: 7, alpha: 0.5, y: -40 }; // a lit lantern's glow in the mockup's px: radius, swell, rad/s, strength, height over the foot
const GLOW_REACH = (GLOW.r + GLOW.swell) * LANTERN_SCALE; // px the glow reaches from its centre at its biggest
const GLOW_UP = GLOW_REACH + GLOW.y * LANTERN_SCALE; // rows above the screen's top a lit lantern's foot may stand and its glow (centred above the foot) still reach in
const GLOW_DOWN = GLOW_REACH - GLOW.y * LANTERN_SCALE; // and below the screen's bottom

// Is the thing whose centre (a lantern's foot) stands at y worth drawing? `half` is half its height (a pillar's). A lit lantern's glow reaches
// further than anything else here, so it is drawn while any of its glow is on the screen: it never pops in or out.
function inSight(y, half = 0, lit = false) {
  return y >= -(lit ? Math.max(OFFSCREEN, GLOW_UP) : OFFSCREEN) - half && y <= H + (lit ? Math.max(OFFSCREEN, GLOW_DOWN) : OFFSCREEN) + half;
}

// Where the last lantern reached stands now, from the record the course keeps of it (the checkpoint 0, the start, is no lantern).
export function lanternSpot(course) {
  if (!course.lit) return null;
  return { x: course.check.x, y: RESPAWN_Y + course.dist - course.check.dist };
}

const blit = (ctx, sprite) => ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);

function pupil(ctx, t) { // the awake eye's violet pupil, breathing
  const d = (PUPIL.mid + Math.sin(t * PUPIL_RATE) * PUPIL.swell) * OBJECT_SCALE * 2;
  ctx.drawImage(pupilSprite(), -d / 2, -d / 2, d, d);
}

function lantern(ctx, lit, t) { // callers have saved the context and moved to the foot of the post
  ctx.drawImage(lanternSprite(lit), -LANTERN.ox, -LANTERN.oy);
  if (!lit) return;
  const r = (GLOW.r + Math.sin(t * GLOW.rate) * GLOW.swell) * LANTERN_SCALE;
  addGlow(ctx, glow(PAL.lamp), 0, GLOW.y * LANTERN_SCALE, r, GLOW.alpha);
}

const DRAW = {
  stone: (ctx) => blit(ctx, stoneSprite()),
  turret: (ctx, g, t) => { blit(ctx, turretSprite()); pupil(ctx, t); },
  crate: (ctx) => blit(ctx, crateSprite()),
  pillar: (ctx, { w, h }) => ctx.drawImage(pillarSprite(w, h), -PILLAR_PAD - w / 2, -PILLAR_PAD - h / 2),
  thorn: (ctx, { w, h }) => ctx.drawImage(thornSprite(w, h), -PILLAR_PAD - w / 2, -PILLAR_PAD - h / 2), // a bramble box of its w x h, laid like a pillar
  gate: (ctx, g, t, holdId, land) => { // awake while the hold stands; the Thicket's are bramble, the harbour's belfries (view only: the core never reads the land)
    const awake = g.holdId === holdId;
    if (land === LAND_HARBOUR) return blit(ctx, belfrySprite(awake));
    if (land === LAND_KILNS) return blit(ctx, kilnMouthSprite(awake)); // the Great Kiln's mouths
    blit(ctx, (land === LAND_WOOD ? thicketGateSprite : gateSprite)(awake));
    if (awake) pupil(ctx, t);
  },
  crane: (ctx, g, t, holdId, land, course) => drawCrane(ctx, g, course, t), // Leg 5's bell crane: the arm turned to where armOf puts it
  ash: (ctx, g, t) => drawAsh(ctx, g, t), // Leg 6's heap of a phoenix, round, stirring and then unfolding a bird
  stack: (ctx, g, t, holdId, land, course, speed) => drawStack(ctx, g, plumeOf(course, g, speed)), // Leg 6's kiln stack: its mouth glowing, its plume's reach dotted
  shard: (ctx) => blit(ctx, shardSprite()), // Leg 3's mirror shard, round like a stone
  checkpoint: (ctx, g, t) => lantern(ctx, g.reached, t),
};

export function drawObjects(ctx, world, t) {
  const { course } = world;
  const holdId = course.held?.holdId;
  for (const g of course.ground) {
    const draw = DRAW[g.kind];
    if (!draw || !inSight(g.y, g.kind === 'crane' ? CRANE_L : (g.h ?? 0) / 2, g.kind === 'checkpoint' && g.reached)) continue;
    ctx.save();
    ctx.translate(g.x, g.y);
    draw(ctx, g, t, holdId, world.level.course.land, course, world.level.course.speed);
    ctx.restore();
  }
  const spot = lanternSpot(course);
  if (!spot || !inSight(spot.y, 0, true)) return;
  const listed = course.ground.some((g) => g.kind === 'checkpoint' && g.reached && Math.abs(g.x - spot.x) < LANTERN_TOL && Math.abs(g.y - spot.y) < LANTERN_TOL);
  if (listed) return;
  ctx.save();
  ctx.translate(spot.x, spot.y);
  lantern(ctx, true, t);
  ctx.restore();
}
