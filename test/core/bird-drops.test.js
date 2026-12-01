import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../../src/core/world.js';
import { levelById } from '../../src/core/levels.js';
import { dropPickup } from '../../src/core/powerups.js';
import { dropTrophy, CURTAIN_T } from '../../src/core/trophy.js';
import { ZONE } from '../../src/core/ship.js';
import { MID_X } from '../../src/core/kinds.js';

// World 22's finale: while the Thirty-Feather Bird flies, a random pickup falls beside every drop (powerups.js pairUp).
const Y = 300;
const XS = [ZONE.x0, MID_X - 100, MID_X + 100, ZONE.x1];

function worldWith(body) {
  const w = createWorld(levelById('w22-7'));
  w.aliens.length = 0;
  w.pickups.length = 0;
  if (body) w.aliens.push({ path: 'bird', i: 0, ...body });
  return w;
}

test('while the bird flies, a random pickup falls beside every drop and every trophy: apart, toward the centre, inside the zone', () => {
  for (const x of XS) {
    const w = worldWith({ hp: 1 });
    dropPickup(w, { x, y: Y });
    dropTrophy(w, CURTAIN_T, x, Y);
    assert.equal(w.pickups.length, 4);
    const [a, b, c, d] = w.pickups;
    assert.equal(c.kind, CURTAIN_T);
    for (const [p, q] of [[a, b], [c, d]]) {
      assert.equal(q.y, p.y);
      assert.ok(Math.abs(q.x - p.x) > p.r + q.r, 'the two never touch');
      assert.ok(Math.abs(MID_X - q.x) < Math.abs(MID_X - p.x), 'the second falls toward the centre');
      assert.ok(q.x >= ZONE.x0 && q.x <= ZONE.x1);
    }
  }
});

test('with no bird, or once it has fallen, a drop is one pickup', () => {
  for (const body of [null, { hp: 0 }]) {
    const w = worldWith(body);
    dropPickup(w, { x: MID_X, y: Y });
    dropTrophy(w, CURTAIN_T, MID_X, Y);
    assert.deepEqual(w.pickups.map((p) => p.x), [MID_X, MID_X]);
  }
});
