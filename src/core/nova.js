import { TAU } from './math.js';
import { bolt } from './ship.js';

// The nova (world 22, Leg 7: the Last Page): a pickup, caught like the arsenal's powers, that turns every trigger pull into a ring of
// NOVA_N bolts, the first straight up and the rest evenly round, all at the speed given. Each carries `nova: true`: it is a plain bolt in
// every rule but one, a mirror shard does not throw it back (course-shard.js). The gun's cooldown is the plain one (ship-gun.js).
export const NOVA_N = 16; // bolts in one ring

export const novaRing = (at, speed) =>
  Array.from({ length: NOVA_N }, (_, k) => {
    const a = (k * TAU) / NOVA_N;
    return { ...bolt(at.x, at.y, Math.sin(a) * speed, -Math.cos(a) * speed), nova: true };
  });
