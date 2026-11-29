// World 22's creatures drawn alive over the course's kites (aliens/index.js calls drawCourseCreatures once, only for a course level): the dragons and phoenixes
// that fly the 'dragon' and 'phoenix' paths (drawnAlive: the alien painter leaves them out), the called dragon and the firebird, and the ones that
// come back circling once the last hold has broken. UI only, art only: nothing here writes the world.
import { drawDragons } from './course-dragon-view.js';
import { drawPhoenixes } from './course-phoenix-view.js';
import { drawAlly } from './course-ally-view.js';
import { drawFire } from './course-fire-view.js';
import { drawReturn } from './course-return-view.js';
import { drawReturnFire } from './course-return-fire-view.js';

export const drawnAlive = (a) => a.path === 'dragon' || a.path === 'phoenix';

export function drawCourseCreatures(ctx, world, t) {
  drawDragons(ctx, world.aliens, t);
  drawPhoenixes(ctx, world.aliens, t);
  drawAlly(ctx, world.course.ally ?? null, t); // a called dragon (Leg 5), in colour
  drawFire(ctx, world.course.fire ?? null, t); // the firebird (Leg 6), in a ring of flame
  drawReturn(ctx, world, t); // the called ones back, circling overhead once the last hold has broken
  drawReturnFire(ctx, world, t); // and the firebirds kindled (Leg 6), in colour
}
