import { emit } from './util.js';

// Is the ship alive with the power `kind` in the slot?
export const powerOn = (ship, kind) => ship.alive && ship.power?.kind === kind;

// The running power is over (its time ran out, or a trophy spent itself): the reserve (if any) takes over at the time it had left.
export function endPower(world) {
  const ship = world.ship;
  emit(world, 'power', { kind: ship.power.kind, on: false });
  ship.power = ship.reserve;
  ship.reserve = null;
  if (ship.power) emit(world, 'power', { kind: ship.power.kind, on: true });
}
