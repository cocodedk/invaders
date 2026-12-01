import { nearestTo, dist2 } from './math.js';
import { hurtAlien } from './aliens.js';
import { inView } from './kinds.js';
import { emit } from './util.js';

// World 22's chain lightning: while the 'chain' power runs, the gun's bolt carries `chain` (ship-gun.js). When it is spent on an air craft
// (collide.js), the lightning jumps from that one to the nearest other live air craft on screen within CHAIN_RANGE of it, then on from
// there, up to CHAIN_JUMPS jumps, each struck once and hurt as the bolt hurt. 'chain' says the points it ran through, the first the one
// the bolt hit, for the view (`path`). It draws no rng.
export const CHAIN_RANGE = 260; // px one jump reaches
export const CHAIN_JUMPS = 3;
const REACH2 = CHAIN_RANGE ** 2;

export function chainFrom(world, a, dmg) {
  const path = [{ x: a.x, y: a.y }];
  const struck = [a.id];
  let from = a;
  for (let k = 0; k < CHAIN_JUMPS; k++) {
    const next = nearestTo(world.aliens, from, (o) => o.hp > 0 && !struck.includes(o.id) && inView(o));
    if (!next || dist2(next, from) > REACH2) break; // the nearest out of reach: so is every other
    struck.push(next.id);
    path.push({ x: next.x, y: next.y });
    hurtAlien(world, next, dmg);
    from = next;
  }
  if (path.length > 1) emit(world, 'chain', { path });
}
