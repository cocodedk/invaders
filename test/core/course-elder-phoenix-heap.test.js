import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hurtAlien } from '../../src/core/aliens.js';
import { REBIRTH_SECS } from '../../src/core/course-ash.js';
import { step, ofType } from './world-kit.js';
import { hold, kite, gate, standing, until, breakAll } from './course-kit.js';

// The break of the Great Kiln's hold takes every heap (world 22, Leg 6), the crown heap's reborn bird's too.
const XS = [600, 960, 1320];
const standingElder = () => {
  const w = standing([hold({ elder: 'phoenix', targets: XS.map((x) => gate(x)), flights: [kite(0, { role: 'd', x: 500 })] })]);
  w.ship.invuln = Infinity;
  w.ship.cooldown = Infinity;
  return w;
};
const elder = (w) => w.aliens.filter((a) => a.elder && a.hp > 0);
const body = (w) => elder(w).find((a) => a.i === 0);
const heaps = (w) => w.course.ground.filter((g) => g.kind === 'ash' && g.hp > 0);

test('a crown heap bird downed leaves a heap that the break takes: nothing rises in the run-out', () => {
  const w = standingElder();
  const h = body(w);
  hurtAlien(w, h, h.hp);
  step(w);
  assert.equal(heaps(w).length, 1, 'the crown left a heap');
  breakAll(w);
  step(w);
  step(w);
  assert.equal(w.course.held, null);
  assert.equal(heaps(w).length, 0, 'every heap went with the break');
  const evs = [];
  for (let i = 0; i < 60 * (REBIRTH_SECS + 1); i++) { step(w); evs.push(...w.events.splice(0)); }
  assert.equal(ofType(evs, 'phoenixRise').length, 0);
  assert.equal(w.aliens.filter((a) => a.hp > 0).length, 0);
});

test('the crown heap\'s reborn bird, downed, leaves no heap', () => {
  const w = standingElder();
  const h = body(w);
  hurtAlien(w, h, h.hp);
  step(w);
  assert.ok(until(w, () => w.aliens.some((a) => a.reborn && a.hp > 0), 60 * (REBIRTH_SECS + 1)), 'the crown heap rose');
  const young = w.aliens.find((a) => a.reborn && a.i === 0);
  hurtAlien(w, young, young.hp);
  step(w);
  assert.equal(heaps(w).length, 0, 'the reborn bird left no heap');
});
