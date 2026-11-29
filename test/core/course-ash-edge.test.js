import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { dropAsh, REBIRTH_SECS, ASH_FLOOR_Y } from '../../src/core/course-ash.js';
import { stateHash } from '../../src/core/state-hash.js';
import { launched } from './course-kit.js';
import { X, heaps, folded, drained } from './course-ash-kit.js';
import { ofType, step } from './world-kit.js';

test('a heap is hashed with its countdown, and a course with none hashes as before', () => {
  const { w } = folded();
  const h = stateHash(w);
  heaps(w)[0].rise += 0.5;
  assert.notEqual(stateHash(w), h, 'the countdown is in the hash');
  const a = launched([], { starts: [] });
  const b = launched([], { starts: [] });
  assert.equal(stateHash(a), stateHash(b));
});

test('a heap draws no rng', () => {
  const { w } = folded();
  const s = w.rng.s;
  drained(w, REBIRTH_SECS + 0.5);
  assert.equal(w.rng.s, s);
});

test('a heap that is due while it is above the top edge waits, and rises only once it is in view', () => {
  const w = launched([], { starts: [], speed: 0 });
  dropAsh(w, X, -40); // above the top edge
  for (const g of heaps(w)) g.rise = 0.05;
  const evs = drained(w, 0.5);
  assert.equal(ofType(evs, 'phoenixRise').length, 0);
  assert.equal(heaps(w).length, 1);
  heaps(w)[0].at = SPAWN_Y + w.course.dist - 500; // the land carries it into view
  const more = drained(w, 0.1);
  assert.equal(ofType(more, 'phoenixRise').length, 1);
  assert.equal(heaps(w).length, 0);
});

test('a heap dropped below the floor, even below the bottom edge, is put on the floor at once', () => {
  const w = launched([], { starts: [], speed: 0 });
  dropAsh(w, X, 1100);
  step(w);
  assert.equal(heaps(w)[0].y, ASH_FLOOR_Y);
});
