import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURTAIN_T } from '../../src/core/trophy.js';
import { CURTAIN_AHEAD, CURTAIN_H, curtainY } from '../../src/core/trophy-curtain.js';
import { CURTAIN_W } from '../../src/core/patterns.js';
import { POWER_TIME } from '../../src/core/powerups.js';
import { launched } from './course-kit.js';
import { step, bulletAt } from './world-kit.js';

// The Smudge's trophy: under 'curtain' a band CURTAIN_W wide hangs CURTAIN_AHEAD above the glider and breaks every enemy bullet it touches.
const flown = (power = { kind: CURTAIN_T, left: POWER_TIME }) => {
  const w = launched([], { starts: ['line', 'lasso', 'brush'], fireMult: 0 });
  Object.assign(w.ship, { invuln: Infinity, cooldown: Infinity, power });
  return w;
};
const bullet = (w, dx, pattern = 'aimed', dy = 0) => {
  bulletAt(w, w.ship.x + dx, curtainY(w.ship) + dy);
  const b = w.bullets.at(-1);
  b.pattern = pattern;
  return b;
};

test('the curtain hangs CURTAIN_AHEAD above the glider', () => assert.equal(curtainY({ y: 900 }), 900 - CURTAIN_AHEAD));

test('under the curtain every enemy bullet in the band breaks, the heavy shot and the ash rain too', () => {
  const w = flown();
  const hit = ['aimed', 'heavy', 'rain', 'curtain', 'homing'].map((p) => bullet(w, 0, p));
  hit.push(bullet(w, CURTAIN_W / 2 - 1), bullet(w, -(CURTAIN_W / 2 - 1)), bullet(w, 0, 'aimed', CURTAIN_H / 2 - 1));
  step(w);
  assert.ok(hit.every((b) => b.life <= 0), 'all broken');
});

test('a bullet beside the curtain, above it or below it flies on', () => {
  const w = flown();
  const beside = bullet(w, CURTAIN_W / 2 + 60);
  const above = bullet(w, 0, 'aimed', -(CURTAIN_H + 40));
  const below = bullet(w, 0, 'aimed', CURTAIN_H + 40);
  step(w);
  assert.ok([beside, above, below].every((b) => b.life > 0));
});

test('without the power, or with another, the same bullet is not broken', () => {
  for (const power of [null, { kind: 'rapid', left: POWER_TIME }]) {
    const w = flown(power);
    const b = bullet(w, 0);
    step(w);
    assert.ok(b.life > 0);
  }
});
