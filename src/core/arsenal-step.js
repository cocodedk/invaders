import { stepFlame } from './flame.js';
import { stepMissiles } from './missiles.js';
import { stepMotes } from './trophy-motes.js';
import { stepKites } from './trophy-kites.js';

// World 22's arsenal, the part of a play tick (world-step.js stepPlay) that comes after the beam and before the course's first phase.
export function stepArsenal(world, dt, input) {
  stepFlame(world, dt, input);
  stepMissiles(world, dt, input);
  stepMotes(world, dt); // the Flock's trophy (trophy-motes.js)
  stepKites(world); // the Kite Train's: where the glider is, for its kites to trail (trophy-kites.js)
}
