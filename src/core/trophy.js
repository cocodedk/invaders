import { clamp } from './math.js';
import { ZONE } from './ship.js';
import { makePickup, dropPickup } from './powerups.js';

export { CURTAIN_T, THORNS_T, MOTES_T, KITES_T, COIL_T, REBIRTH_T, TROPHIES } from './kinds.js'; // defined in kinds.js, so ship-gun.js can read them without a cycle
// Trophies (world 22): the power a defeated creature leaves, one kind each. A trophy is a power like any other (powerups.js collect: it
// takes the slot, costs the medal, the running power waits in the reserve); what each one does while it runs lives in its own file.

// A trophy of `kind` falls from (x, y), kept inside the player's zone as every drop is. It draws no rng.
export function dropTrophy(world, kind, x, y) {
  world.pickups.push(makePickup(kind, clamp(x, ZONE.x0, ZONE.x1), y));
}

// Did the player down the creature part `a`? Not when it was rammed (collide.js sets a.rammed) or is an elder (course-dragon.js), which drops nothing new.
export const downed = (a) => a.rammed !== true && a.elder !== true;

// A creature's death at `at`: its trophy when the player `downed` it, the usual random pickup when not.
export function dropFor(world, kind, at, downedIt) {
  if (downedIt) dropTrophy(world, kind, at.x, at.y);
  else dropPickup(world, at);
}
