import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installCanvas, recorder } from './dom-kit.js';

// The Thirty-Feather Bird's eyes (course-bird-eyes.js): a violet glow over each, faint at rest, flaring as the wind-up before a fan peaks, gone in the gold.
installCanvas(64);
const { drawEyes, EYE_GLOW } = await import('../../src/ui/course-bird-eyes.js');
const { EYE } = await import('../../src/ui/course-sprites-bird-body.js');
const HEAD = { x: 500, y: 300 };
const figure = (gold = 0) => ({ parts: [{ x: 500, y: 240 }, HEAD], unit: (o) => o, scale: 1, gold });
const glows = (f, k) => {
  const r = recorder();
  drawEyes(r.ctx, f, k);
  return r.calls.filter(([name]) => name === 'drawImage');
};

test('a glow over each eye, faint at rest and full at the top of the wind-up, and wider', () => {
  const rest = glows(figure(), 0);
  const top = glows(figure(), 1);
  assert.equal(rest.length, 2);
  assert.deepEqual(rest.map((c) => c.alpha), [EYE_GLOW.rest, EYE_GLOW.rest]);
  assert.deepEqual(top.map((c) => c.alpha), [1, 1]);
  assert.ok(top[0][4] > rest[0][4], 'wider as it flares');
  const centres = top.map(([, , x, y, w]) => [x + w / 2 - HEAD.x, y + w / 2 - HEAD.y]);
  assert.deepEqual(centres, [[-EYE.dx, EYE.dy], [EYE.dx, EYE.dy]], 'on the eyes the head painter draws');
});

test('none once the reveal is gold, and none without a head', () => {
  assert.equal(glows(figure(1), 1).length, 0);
  assert.equal(glows({ ...figure(), parts: [{ x: 0, y: 0 }, null] }, 1).length, 0);
});
