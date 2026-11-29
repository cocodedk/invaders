import { clamp } from './math.js';
import { ZONE } from './ship.js';
import { makePickup } from './powerups.js';

// Trophies (world 22): the power a defeated creature leaves, one kind each. A trophy is a power like any other (powerups.js collect: it
// takes the slot, costs the medal, the running power waits in the reserve); what each one does while it runs lives in its own file.
export const CURTAIN_T = 'curtain'; // the Smudge (Leg 2): an ink curtain above the glider
export const THORNS_T = 'thorns'; // a thorn hedge (Leg 2): a ring of brambles round the glider
export const MOTES_T = 'motes'; // the Flock (Leg 3): colour motes that dart at enemies
export const KITES_T = 'kites'; // the Kite Train (Leg 4): kites that fire with the glider
export const COIL_T = 'coil'; // the Margin Dragon (Leg 5): a paper dragon coiled round the glider
export const REBIRTH_T = 'rebirth'; // the Cinder Phoenix (Leg 6): the next hit that would cost a life does not
export const TROPHIES = [CURTAIN_T, THORNS_T, MOTES_T, KITES_T, COIL_T, REBIRTH_T];

// A trophy of `kind` falls from (x, y), kept inside the player's zone as every drop is. It draws no rng.
export function dropTrophy(world, kind, x, y) {
  world.pickups.push(makePickup(kind, clamp(x, ZONE.x0, ZONE.x1), y));
}
