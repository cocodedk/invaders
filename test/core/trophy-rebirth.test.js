import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REBIRTH_T } from '../../src/core/trophy.js';
import { REBIRTH_R, REBIRTH_DMG } from '../../src/core/trophy-rebirth.js';
import { POWER_TIME } from '../../src/core/powerups.js';
import { hitShip, INVULN, LIVES } from '../../src/core/ship.js';
import { ALIEN_R } from '../../src/core/kinds.js';
import { launched } from './course-kit.js';
import { step, holdAlien, addAlien, drain, ofType, playing, level, wave } from './world-kit.js';

// The phoenix's trophy: under 'rebirth' in the slot the next hit costs no life, bursts on every enemy within REBIRTH_R for REBIRTH_DMG,
// blinks INVULN and ends the power; from the reserve a hit costs a life as usual; outside world 22 nothing changes.
const LOTS = 1000;
const flown = (ship = { power: { kind: REBIRTH_T, left: POWER_TIME } }) => {
  const w = launched([], { starts: ['line', 'lasso', 'brush'], fireMult: 0 });
  Object.assign(w.ship, { x: 900, y: 800, fromX: 900, fromY: 800, invuln: 0, ...ship });
  step(w);
  w.ship.invuln = 0;
  return w;
};
const burnt = (a) => LOTS - a.hp;

test('a hit in the slot costs no life, blinks INVULN, ends the power and sounds the rebirth', () => {
  const w = flown();
  drain(w);
  assert.equal(hitShip(w, 'aimed'), true);
  assert.equal(w.ship.lives, LIVES);
  assert.equal(w.hits, 0);
  assert.equal(w.ship.invuln, INVULN);
  assert.equal(w.ship.power, null);
  const events = drain(w);
  assert.equal(ofType(events, 'rebirth').length, 1);
  assert.equal(ofType(events, 'shipHit').length, 0);
});

test('the burst hurts every enemy within REBIRTH_R for REBIRTH_DMG and none beyond', () => {
  const w = flown();
  const near = holdAlien(w, 900, 800 - REBIRTH_R + 2 * ALIEN_R, LOTS);
  const far = addAlien(w, 900, 800 - REBIRTH_R - 3 * ALIEN_R, { hp: LOTS });
  hitShip(w, 'aimed');
  step(w);
  assert.equal(burnt(near), REBIRTH_DMG);
  assert.equal(burnt(far), 0);
});

test('the reserve is promoted when the power ends', () => {
  const w = flown({ power: { kind: REBIRTH_T, left: POWER_TIME }, reserve: { kind: 'rapid', left: 4 } });
  hitShip(w, 'aimed');
  assert.deepEqual(w.ship.power, { kind: 'rapid', left: 4 });
  assert.equal(w.ship.reserve, null);
});

test('in the reserve a hit costs a life as usual and the reserve stays', () => {
  const w = flown({ power: { kind: 'rapid', left: POWER_TIME }, reserve: { kind: REBIRTH_T, left: POWER_TIME } });
  hitShip(w, 'aimed');
  assert.equal(w.ship.lives, LIVES - 1);
  assert.equal(w.ship.reserve.kind, REBIRTH_T);
});

test('a blinking ship is not hit, so the rebirth is not spent', () => {
  const w = flown();
  w.ship.invuln = 1;
  assert.equal(hitShip(w, 'aimed'), false);
  assert.equal(w.ship.power.kind, REBIRTH_T);
});

test('in world 1 a hit costs a life as ever', () => {
  const w = playing(level([wave()]));
  hitShip(w, 'aimed');
  assert.equal(w.ship.lives, LIVES - 1);
});
