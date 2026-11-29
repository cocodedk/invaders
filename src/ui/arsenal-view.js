// World 22's arsenal, drawn in a course under the ship (view.js calls drawArsenal after the ship's shots): the lock sweep, the flame's cone, the
// arcs and missiles, the decoy and the super's glow. Nothing is drawn outside world 22.
import { WANDER_WORLD } from './wander-kit.js';
import { drawArsenalShots } from './shots-arsenal.js';
import { drawFlame } from './flame-view.js';
import { drawLock } from './lock-view.js';
import { drawDecoy, drawSuper } from './stealth-view.js';

export function drawArsenal(ctx, world, look, t) {
  if (look.world !== WANDER_WORLD) return;
  const s = world.ship;
  drawLock(ctx, world, t);
  drawFlame(ctx, s, t);
  drawArsenalShots(ctx, world.shots);
  drawDecoy(ctx, s, t);
  drawSuper(ctx, s, t);
}
