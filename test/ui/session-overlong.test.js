import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSession, stepSession, runOf } from '../../src/ui/session.js';
import { MAX_TICKS, TICK } from '../../src/core/replay.js';
import { LEVELS } from '../../src/core/levels.js';

const level = LEVELS.find((l) => l.course);
// A source that never ends the level: the world is held in play so the tick count is what is tested.
const hold = (world) => { world.state = 'playing'; };

function run(ticks) {
  const s = createSession(level);
  for (let i = 0; i < ticks; i++) stepSession(s, TICK, hold);
  return s;
}

test('a run under MAX_TICKS records as before', () => {
  const s = run(10);
  assert.equal(s.inputs.length, 10);
  assert.equal(s.tainted, false);
  assert.ok(runOf(s));
});

test('a run past MAX_TICKS plays on unrecorded and tainted', () => {
  const s = run(MAX_TICKS + 1);
  assert.equal(s.world.tick, MAX_TICKS + 1);
  assert.equal(s.inputs.length, 0);
  assert.equal(s.events.length, 0);
  assert.equal(s.tainted, true);
  assert.equal(runOf(s), null);
});
