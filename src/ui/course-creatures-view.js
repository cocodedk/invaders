// World 22's creatures drawn alive over the course's kites (aliens/index.js calls drawCourseCreatures once, only for a course level): the dragons, the phoenixes
// and the Thirty-Feather Bird that fly the 'dragon', 'phoenix' and 'bird' paths (drawnAlive: the alien painter leaves them out), the bird's flyovers, the called
// dragon and the firebird, and the ones that come back once the last hold has broken (the bird among them, in gold). UI only, art only: nothing here writes the world.
import { drawDragons } from './course-dragon-view.js';
import { drawPhoenixes } from './course-phoenix-view.js';
import { drawAlly } from './course-ally-view.js';
import { drawFire } from './course-fire-view.js';
import { drawReturn } from './course-return-view.js';
import { drawReturnFire } from './course-return-fire-view.js';
import { drawBird, drawBirdReveal } from './course-bird-view.js';
import { drawFlyovers } from './course-flyover-view.js';

export const drawnAlive = (a) => a.path === 'dragon' || a.path === 'phoenix' || a.path === 'bird';

export function drawCourseCreatures(ctx, world, t) {
  drawFlyovers(ctx, world, t); // the Thirty-Feather Bird crossing high above (Leg 7), high above the play
  drawDragons(ctx, world.aliens, t);
  drawPhoenixes(ctx, world.aliens, t);
  drawAlly(ctx, world.course.ally ?? null, t); // a called dragon (Leg 5), in colour
  drawFire(ctx, world.course.fire ?? null, t); // the firebird (Leg 6), in a ring of flame
  drawReturn(ctx, world, t); // the called ones back, circling overhead once the last hold has broken
  drawReturnFire(ctx, world, t); // and the firebirds kindled (Leg 6), in colour
  drawBird(ctx, world.aliens, t); // the Thirty-Feather Bird (Leg 7), its feathers falling away as it is hurt
  drawBirdReveal(ctx, world, t); // and drawn again in gold once it has fallen, flying up beside the glider
}
