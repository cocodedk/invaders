import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { dropAsh, REBIRTH_SECS } from '../../src/core/course-ash.js';
import { stateHash } from '../../src/core/state-hash.js';
import { launched } from './course-kit.js';
import { X, heaps, folded, drained } from './course-ash-kit.js';
import { ofType } from './world-kit.js';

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

test('a heap that is due while it is out of view waits, and rises only once it is in view', () => {
  const w = launched([], { starts: [], speed: 0 });
  dropAsh(w, X, 1100, X); // below the bottom edge, still on the list
  dropAsh(w, X, -40, X); // above the top edge
  for (const g of heaps(w)) g.rise = 0.05;
  const evs = drained(w, 0.5);
  assert.equal(ofType(evs, 'phoenixRise').length, 0);
  assert.equal(heaps(w).length, 2);
  heaps(w)[1].at = SPAWN_Y + w.course.dist - 500; // the land carries it into view
  const more = drained(w, 0.1);
  assert.equal(ofType(more, 'phoenixRise').length, 1);
  assert.equal(heaps(w).length, 1);
});
