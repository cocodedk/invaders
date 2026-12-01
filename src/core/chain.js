import { dist2 } from './math.js';
import { hurtAlien } from './aliens.js';
import { inView } from './kinds.js';
import { emit } from './util.js';
import { canHurt, hurtGround } from './course-ground.js';
import { TURRET } from './course-kinds.js';

// World 22's chain lightning: while the 'chain' power runs, the gun's bolt carries `chain` (ship-gun.js). When it is spent on anything, an air
// craft (collide.js) or a ground object (course-shots.js), the lightning forks from there, all at once and each fork its own way, to the
// CHAIN_FORKS nearest live enemies on screen within CHAIN_RANGE of it, air craft and turrets alike (never a stone, a crate or a gate: those
// stay for the gun), the one hit excepted, and hurts each as the bolt hurt (the owner, 2026-12-01: "the lightning is not really different", then yes to bolts that jump from
// anything they hit, in the air or on the ground, to up to four enemies farther away, "and in multiple directions"). 'chain' { from, to } says
// where it forked and the points it struck, for the view and the sound. It draws no rng.
export const CHAIN_RANGE = 420; // px a fork reaches
export const CHAIN_FORKS = 4; // targets one hit forks to, at most
const REACH2 = CHAIN_RANGE ** 2;

export function chainFrom(world, at, dmg) {
  const near = (o) => o !== at && inView(o) && dist2(o, at) <= REACH2;
  const air = world.aliens.filter((a) => a.hp > 0 && near(a));
  const ground = (world.course?.ground ?? []).filter((g) => g.kind === TURRET && canHurt(g) && near(g));
  const struck = air.concat(ground).toSorted((p, q) => dist2(p, at) - dist2(q, at)).slice(0, CHAIN_FORKS); // the nearest; a tie keeps the air first
  if (struck.length === 0) return;
  const to = struck.map((o) => ({ x: o.x, y: o.y }));
  for (const o of struck) (air.includes(o) ? hurtAlien : hurtGround)(world, o, dmg);
  emit(world, 'chain', { from: { x: at.x, y: at.y }, to });
}
