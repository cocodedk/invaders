import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recorder, LOOKS } from './aliens-bath-kit.js';

// A called dragon drawn (world 22, Leg 5): after the call the ally floods with colour from head to tail in harbour vermilion and lamp gold (the front
// runs down its body over FLOOD_SECS), it rears when the call is made, follows, and when its time is up it climbs away freed, wholly in colour.
const A = await import('../../src/ui/course-ally-view.js');
const S = await import('../../src/ui/course-sprites-dragon.js');
const { drawAliens } = await import('../../src/ui/aliens/index.js');
const { CALL_SECS } = await import('../../src/core/course-voice.js');
const { DRAGON_N, ELDER_N } = await import('../../src/core/course-dragon.js');
const w22 = LOOKS[21];

const ally = (t, n = DRAGON_N) => ({ t, parts: Array.from({ length: n }, (_, i) => ({ x: 900 - i * 30, y: 500 + i * 4 })), path: [], wake: [] });
const draw = (a, tt = 0) => {
  const r = recorder();
  drawAliens(r.ctx, { aliens: [], wrecks: [], saucer: null, level: {}, course: { ally: a } }, w22, tt);
  return r.calls;
};
const images = (calls) => calls.filter(([k]) => k === 'drawImage');

test('colour reaches each part later than the one before, head first, and is whole by the end of the flood', () => {
  assert.equal(A.floodOf(0, 0), 0, 'nothing at the call itself');
  const at = (i, t) => A.floodOf(i, t);
  for (let i = 1; i < DRAGON_N; i++) assert.ok(at(i, 0.5) <= at(i - 1, 0.5));
  assert.ok(at(0, A.FLOOD_FADE) === 1 && at(DRAGON_N - 1, 0) === 0);
  assert.equal(at(DRAGON_N - 1, A.FLOOD_SECS + A.FLOOD_FADE), 1);
  assert.ok(A.FLOOD_SECS < CALL_SECS, 'the whole dragon is in colour while it still flies with you');
});

test('mid-flood the head is in colour and the tail still grey; after, every part is in colour', () => {
  const grey = new Set([S.headSprite(0), ...['scale', 'claw', 'tail'].map(S.bodySprite)]);
  const coloured = (calls) => images(calls).filter(([, img]) => !grey.has(img));
  const early = draw(ally(A.FLOOD_FADE));
  assert.ok(coloured(early).length >= 1 && coloured(early).length < DRAGON_N, 'some parts are in colour, not all');
  for (const t of [A.FLOOD_SECS + A.FLOOD_FADE, CALL_SECS - 0.1, CALL_SECS + 1]) {
    const calls = draw(ally(t));
    assert.equal(coloured(calls).length, DRAGON_N, `all parts in colour at ${t}`);
    assert.ok(coloured(calls).every((c) => c.alpha === 1));
  }
});

test('the colours are vermilion and gold, taken in turn down the body', () => {
  assert.equal(A.ALLY_COLOURS.length, 2);
  assert.notEqual(A.tintOf(1), A.tintOf(2));
  assert.equal(A.tintOf(0), A.tintOf(2));
  const sprites = new Set(images(draw(ally(CALL_SECS))).map(([, img]) => img));
  assert.ok(sprites.size >= 5, 'a head, scales, claws, a tail, in two tints');
});

test('it rears at the call: the head is larger at first and settles to its size', () => {
  assert.ok(A.rearOf(0) > 1 && A.rearOf(A.REAR_SECS) === 1 && A.rearOf(CALL_SECS) === 1);
  assert.ok(A.rearOf(A.REAR_SECS / 4) > A.rearOf(A.REAR_SECS / 2));
});

test('nothing is drawn with no ally, and the elder is drawn whole with its longer body', () => {
  assert.equal(images(draw(null)).length, 0);
  const calls = draw(ally(CALL_SECS, ELDER_N));
  assert.ok(images(calls).length >= ELDER_N);
});

test('a part keeps to the line of the body: its heading runs from the part behind it to the one before', () => {
  const a = ally(1);
  assert.ok(Math.abs(A.headingOf(a.parts, 1)) < 0.2, 'the body runs along +x here');
  assert.ok(Math.abs(A.headingOf(a.parts, 0)) < 0.2);
  assert.ok(Math.abs(A.headingOf(a.parts, DRAGON_N - 1)) < 0.2);
});
