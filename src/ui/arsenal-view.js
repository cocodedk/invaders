// World 22's arsenal, drawn in a course under the ship (view.js calls drawArsenal after the ship's shots): the lock sweep, the flame's cone, the
// fire left burning on what it touched, the arcs and missiles, the drones (guns-view.js), the decoy, the super's glow and the trophies' effects (trophy-view.js). Nothing is drawn outside world 22.
import { WANDER_WORLD } from './wander-kit.js';
import { drawArsenalShots } from './shots-arsenal.js';
import { drawFlame, drawBurning } from './flame-view.js';
import { drawLock } from './lock-view.js';
import { drawDecoy, drawSuper } from './stealth-view.js';
import { drawTrophies } from './trophy-view.js';
import { drawGuns } from './guns-view.js';

export function drawArsenal(ctx, world, look, t) {
  if (look.world !== WANDER_WORLD) return;
  const s = world.ship;
  drawLock(ctx, world, t);
  drawFlame(ctx, s, t);
  drawBurning(ctx, world, t);
  drawArsenalShots(ctx, world.shots);
  drawGuns(ctx, world);
  drawDecoy(ctx, s, t);
  drawSuper(ctx, s, t);
  drawTrophies(ctx, world);
}
