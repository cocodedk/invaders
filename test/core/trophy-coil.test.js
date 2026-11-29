import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COIL_T } from '../../src/core/trophy.js';
import { RING_R, COIL_SEGS, COIL_SEG_R, COIL_SPIN, BITE_R, BITE_COOL, BITE_DMG, coilSegments } from '../../src/core/trophy-coil.js';
import { POWER_TIME } from '../../src/core/powerups.js';
import { ALIEN_R, TICK } from '../../src/core/kinds.js';
import { launched } from './course-kit.js';
import { step, seconds, holdAlien, addAlien, bulletAt } from './world-kit.js';

// The dragon's trophy: under 'coil' a body of segments on a ring of RING_R breaks every enemy bullet it touches; the head bites the nearest
// enemy within BITE_R every BITE_COOL s for BITE_DMG, none out of reach.
const LOTS = 1000;
const flown = (power = { kind: COIL_T, left: POWER_TIME }) => {
  const w = launched([], { starts: ['line', 'lasso', 'brush'], fireMult: 0 });
  Object.assign(w.ship, { x: 900, y: 800, fromX: 900, fromY: 800, invuln: Infinity, cooldown: Infinity, power });
  return w;
};
const burnt = (a) => LOTS - a.hp;

test('the body is COIL_SEGS segments on a ring of RING_R', () => {
  const segs = coilSegments({ x: 100, y: 200, coilA: 0.3 });
  assert.equal(segs.length, COIL_SEGS);
  for (const p of segs) assert.ok(Math.abs(Math.hypot(p.x - 100, p.y - 200) - RING_R) < 1e-9);
});

test('every enemy bullet a segment touches breaks, the heavy shot, the ash rain and a breath too, one inside the ring does not', () => {
  const w = flown();
  step(w);
  const [seg] = coilSegments(w.ship, w.ship.coilA + COIL_SPIN * TICK); // the ring turns a tick before the bullets are weighed
  const hit = ['aimed', 'heavy', 'rain', 'breath'].map((p) => {
    bulletAt(w, seg.x, seg.y);
    const b = w.bullets.at(-1);
    b.pattern = p;
    b.vx = 0;
    b.vy = 0;
    return b;
  });
  bulletAt(w, w.ship.x + RING_R / 2, w.ship.y);
  const inside = w.bullets.at(-1);
  Object.assign(inside, { vx: 0, vy: 0 });
  step(w);
  assert.ok(hit.every((b) => b.life <= 0), 'all broken');
  assert.ok(inside.life > 0 && COIL_SEG_R < RING_R, 'the middle of the ring is open');
});

test('without the power the same bullet is not broken by the ring', () => {
  const w = flown(null);
  step(w);
  const seg = coilSegments(w.ship, 0)[0];
  bulletAt(w, seg.x, seg.y);
  const b = w.bullets.at(-1);
  Object.assign(b, { vx: 0, vy: 0 });
  step(w);
  assert.ok(b.life > 0);
});

test('the head bites the nearest enemy within BITE_R every BITE_COOL s for BITE_DMG', () => {
  const w = flown();
  step(w);
  const near = holdAlien(w, w.ship.x, w.ship.y - 40, LOTS);
  const far = addAlien(w, 100, 100, { hp: LOTS });
  step(w);
  assert.equal(burnt(near), BITE_DMG, 'the first bite is at once');
  seconds(w, BITE_COOL - 3 * TICK);
  assert.equal(burnt(near), BITE_DMG, 'no second bite before the wait');
  seconds(w, 6 * TICK);
  assert.equal(burnt(near), 2 * BITE_DMG);
  assert.equal(burnt(far), 0);
});

test('an enemy out of reach is not bitten', () => {
  const w = flown();
  step(w);
  const a = holdAlien(w, 900, 800 - RING_R - BITE_R - 4 * ALIEN_R, LOTS);
  seconds(w, 2 * BITE_COOL);
  assert.equal(burnt(a), 0);
});
