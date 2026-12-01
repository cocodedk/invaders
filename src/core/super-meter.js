import { emit } from './util.js';

// The super combo's meter (world 22): each scoring death (scoring.js awardKill, course-ground.js hurtGround) fills one, up to SUPER_KILLS.
// It lives apart from super.js, which imports the heavy weapons, so scoring.js can take it without a cycle.
export const SUPER_KILLS = 40; // scoring deaths that fill the meter
export const SUPER_SECS = 5; // s the super runs
export const SUPER_GATE_SHARE = 0.15; // the share of a hit that a hold's gate takes while the super runs: the Great Kiln still stands a good part of its plain hold (course-arsenal-flight.test.js; 0.25 until the flame became devastating, 2026-12-01)

export const superInit = () => ({ meter: 0, super: 0, superHeld: false, paused: null, arc: 0 }); // what the ship carries for it (super.js)
export const superOn = (ship) => ship.super > 0;
export const firing = (ship, input) => Boolean(input.fire) || superOn(ship); // the super's guns need no held key: a touchpad flyer's thumb is busy

// Is the beam of the power `kind` (the laser's, the flame's cone) on this tick? The super fires them all.
export const beamOn = (ship, kind, input) => ship.alive && (ship.power?.kind === kind || superOn(ship)) && firing(ship, input);

// A scoring death: the meter takes one (courseDeath calls it in a course only: the rest of the game has no meter). Says 'superReady' on the tick it fills.
export function fillMeter(world) {
  const s = world.ship;
  if (s.meter >= SUPER_KILLS) return;
  s.meter += 1;
  if (s.meter >= SUPER_KILLS) emit(world, 'superReady', { x: s.x, y: s.y });
}
