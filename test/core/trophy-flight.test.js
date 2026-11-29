import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, stepWorld } from '../../src/core/world.js';
import { levelById } from '../../src/core/levels.js';
import { TROPHIES, REBIRTH_T } from '../../src/core/trophy.js';
import { POWER_TIME } from '../../src/core/powerups.js';
import { TICK } from '../../src/core/kinds.js';
import { steer } from './course-clear-kit.js';

// The measure of the trophies (world 22, each leg's own speed, the enemy's fire on, the gun held, a ship that can be hit, flown by the clear kit's
// pilot, which does not dodge): over the same stretch of the six legs, flown from OFFSETS columns beside the pilot's, a ship holding any trophy loses
// no more lives than the plain gun does, within NOISE of it (one drop or one kill moves the whole flight after it, so a single run says little).
// Rebirth saves exactly the one hit it is for: the reborn ship loses no life before the rebirth, none where it is spent, and the rebirth sounds once
// (the flight after a power is held is not the plain one's, so the two are not compared tick for tick).
const LEGS = ['w22-1', 'w22-2', 'w22-3', 'w22-4', 'w22-5', 'w22-6'];
const STRETCH_SECS = 60; // s of a leg flown, from its start
const OFFSETS = [-400, -200, 0, 200, 400]; // px the pilot's target is shifted sideways, one flight each
const NOISE = 0.1; // the share of the plain gun's lives a trophy may cost beyond them, flight to flight
const LIVES_LOTS = 1000; // lives enough that no flight ends before the stretch does
const X_MIN = 40; // the pointer's reach, the zone's own edges
const X_MAX = 1880;

// A leg flown for the stretch with `kind` in the slot (kept full, a rebirth until it is spent): { hits, first (the tick of the first hit), reborn (the tick of the first rebirth), rebirths }.
function flown(leg, kind, offset = 0) {
  const world = createWorld(levelById(leg));
  world.ship.lives = LIVES_LOTS;
  let first = null;
  let reborn = null;
  let rebirths = 0;
  for (let i = 0; i < STRETCH_SECS / TICK; i++) {
    if (kind && (kind !== REBIRTH_T || reborn === null)) world.ship.power = { kind, left: POWER_TIME };
    else if (kind) { // a spent rebirth that a pickup had pushed aside is not given back
      if (world.ship.reserve?.kind === kind) world.ship.reserve = null;
      if (world.ship.power?.kind === kind) world.ship.power = null;
    }
    const input = steer(world);
    input.target.x = Math.min(X_MAX, Math.max(X_MIN, input.target.x + offset));
    stepWorld(world, TICK, input);
    for (const e of world.events.splice(0)) {
      if (e.type === 'shipHit') first ??= i;
      if (e.type === 'rebirth') { reborn ??= i; rebirths++; }
    }
  }
  return { hits: world.hits, first, reborn, rebirths };
}
const lost = (kind) => LEGS.reduce((n, leg) => n + OFFSETS.reduce((m, o) => m + flown(leg, kind, o).hits, 0), 0);

test('no trophy costs more lives than the plain gun over the same stretch of the six legs, within NOISE', () => {
  const plain = lost(null);
  assert.ok(plain > 0, 'the plain ship is hit');
  for (const kind of TROPHIES) {
    const hits = lost(kind);
    assert.ok(hits <= plain * (1 + NOISE), `${kind}: ${hits} hits against the plain gun's ${plain}`);
  }
});

for (const leg of LEGS) {
  test(`${leg}: rebirth saves exactly the first hit and sounds it`, () => {
    const plain = flown(leg, null);
    const born = flown(leg, REBIRTH_T);
    assert.notEqual(plain.first, null, 'the plain ship is hit in the stretch');
    assert.notEqual(born.reborn, null, 'the rebirth is spent on a hit');
    assert.ok(born.first === null || born.first > born.reborn, 'no life is lost before the rebirth, nor where it is spent');
    assert.equal(born.rebirths, 1, 'it saves one hit');
  });
}
