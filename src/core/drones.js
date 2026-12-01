import { TAU, nearestTo, angleTo, polar } from './math.js';
import { DRONES, TICK, inView } from './kinds.js';
import { bolt } from './ship.js';

// World 22's drones: while the 'drones' power runs, DRONE_N drones circle the glider DRONE_R out, turning DRONE_SPIN rad/s, their places a
// pure function of the tick (no state to clone or hash). Each trigger pull, besides the gun's own shot, sends one bolt (`drone`) from each
// drone at the nearest live air craft on screen, straight up when there is none (ship-gun.js). The super sets the power aside while it runs
// (super.js), and the drones with it; they come back with it. None circle a glider that is down.
export const DRONE_N = 2;
export const DRONE_R = 70; // px from the glider's centre
export const DRONE_SPIN = 2.5; // rad/s

const NONE = Object.freeze([]); // no drones: one shared empty list, as the view asks every frame
export const dronesOf = (ship, tick) =>
  !ship.alive || ship.power?.kind !== DRONES ? NONE : Array.from({ length: DRONE_N }, (_, k) => polar(ship, tick * TICK * DRONE_SPIN + (k * TAU) / DRONE_N, DRONE_R));

export function droneShots(world, speed) {
  return dronesOf(world.ship, world.tick).map((d) => {
    const to = nearestTo(world.aliens, d, (a) => a.hp > 0 && inView(a));
    if (!to) return bolt(d.x, d.y, 0, -speed); // straight up exactly: cos(-π/2) is not 0
    const a = angleTo(d, to);
    return bolt(d.x, d.y, Math.cos(a) * speed, Math.sin(a) * speed);
  });
}
