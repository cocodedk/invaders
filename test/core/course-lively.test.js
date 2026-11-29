import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEIGHT } from '../../src/core/kinds.js';
import { RESPAWN_Y } from '../../src/core/course-check.js';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { quietStretches } from './course-fair-kit.js';
import { stoneless, LIVELY } from './course-lively-kit.js';
import { levelById } from '../../src/core/levels.js';
import { courseLevel, FAIR_COURSE } from './course-kit.js';

// The pacing rules (world 22): a leg listed in LIVELY keeps them. A leg's data task adds its id.

const MAX_STONES = 400; // enough stones to cover any stretch in the hand-built courses
const withStones = (ats) => {
  const data = structuredClone(FAIR_COURSE);
  data.spawns = [...data.spawns, ...ats.map((at) => ({ kind: 'stone', at, x: 1000 }))].sort((a, b) => a.at - b.at);
  return courseLevel(data);
};
const bare = () => { // the fair course less every stone
  const data = structuredClone(FAIR_COURSE);
  data.spawns = data.spawns.filter((e) => e.kind !== 'stone');
  return courseLevel(data);
};
const covering = (lo, hi) => { // stones so that one is on the screen at every dist the ship spends in the stretch
  const ats = [];
  for (let at = lo + RESPAWN_Y - SPAWN_Y + SPAWN_Y; at < hi + SPAWN_Y + HEIGHT && ats.length < MAX_STONES; at += HEIGHT) ats.push(at);
  return ats;
};

test('quietStretches gives the start and every checkpoint a spawn-row range', () => {
  const stretches = quietStretches(bare());
  assert.equal(stretches.length, 2);
  for (const [lo, hi] of stretches) assert.ok(lo < hi);
});

test('stoneless fails a stretch with no stone', () => {
  const out = stoneless(bare());
  assert.equal(out.length, 2);
  assert.ok(out.every((s) => s.startsWith('stones:')));
});

test('stoneless fails a stretch whose stones leave a dist with none on the screen', () => {
  const level = bare();
  const ats = quietStretches(level).flatMap(([lo, hi]) => covering(lo, hi));
  assert.deepEqual(stoneless(withStones(ats)), []);
  assert.equal(stoneless(withStones(ats.slice(1))).length, 1);
});

test('every lively leg has a stone on the screen all through its quiet stretches', () => {
  assert.equal(LIVELY.length, 0);
  for (const id of LIVELY) assert.deepEqual(stoneless(levelById(id)), [], id);
});
