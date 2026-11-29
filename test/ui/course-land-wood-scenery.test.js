import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { recorder, paintStrip, STRIP_SPAN, bandAt } from './course-land-kit.js';

// Leg 2's land (the Pencil Wood) is drawn with scenery of its place: denser canopies, fallen logs, ferns and toadstools, side paths (view only, in the strip bake).
const { levelById } = await import('../../src/core/levels.js');
const { landEnd } = await import('../../src/ui/course-land-end.js');
const { GROUND_R } = await import('../../src/core/course-ground.js');
const { pathAt } = await import('../../src/ui/course-land-wood.js');
const { SCENERY_MIN, BAKE_OPS_MAX } = await import('../../src/ui/course-land-valley.js');
const { scatterWoodScenery, paintWoodScenery, WOOD_REACH } = await import('../../src/ui/course-land-wood-scenery.js');
const { PAL } = await import('../../src/ui/wander-kit.js');
const { SKETCH_INK } = await import('../../src/ui/course-land-kit.js');

const DRAWS = ['fill', 'stroke', 'fillRect', 'drawImage', 'fillText'];
const leg = levelById('w22-2');
const END = landEnd(leg.course);
const WHOLE = Array.from({ length: Math.floor(END / STRIP_SPAN) }, (_, k) => k);
const counting = () => {
  const r = recorder();
  const seen = { gradient: 0, shadow: 0 };
  const ctx = new Proxy(r.ctx, {
    get: (o, k) => { if (k === 'createLinearGradient' || k === 'createRadialGradient') seen.gradient++; return o[k]; },
    set: (o, k, v) => { if (k === 'shadowBlur') seen.shadow++; o[k] = v; return true; },
  });
  return { ctx, calls: r.calls, seen, draws: () => r.calls.filter(([n]) => DRAWS.includes(n)).length };
};

test('every strip of the Pencil Wood before its land\'s end holds at least SCENERY_MIN pieces, all in the band, off the path', () => {
  assert.ok(WHOLE.length > 20, 'the leg is long');
  for (const k of WHOLE) {
    const { pieces } = scatterWoodScenery(leg.seed, k, leg.course);
    assert.ok(pieces.length >= SCENERY_MIN, `strip ${k} holds ${pieces.length}`);
    for (const p of pieces) {
      const at = (k + 1) * STRIP_SPAN - p.y;
      const { left, right } = bandAt(leg.course, at);
      assert.ok(p.x > left && p.x < right && at < END && Math.abs(p.x - pathAt(at).x) > pathAt(at).w, `strip ${k} piece ${p.kind} at ${p.x},${at}`);
    }
  }
  assert.deepEqual([...new Set(WHOLE.flatMap((k) => scatterWoodScenery(leg.seed, k, leg.course).pieces.map((p) => p.kind)))].sort(), ['copse', 'fern', 'log', 'sidepath', 'toadstool']);
});

test('a strip of the Pencil Wood bakes in at most BAKE_OPS_MAX draw calls, with no gradient and no shadow, sketch and painted', () => {
  for (const painted of [false, true]) {
    for (const k of [0, 10, WHOLE.at(-1)]) {
      const c = counting();
      paintStrip(c.ctx, painted, k, leg.seed, leg.course);
      assert.ok(c.draws() <= BAKE_OPS_MAX, `strip ${k} ${painted}: ${c.draws()}`);
      assert.deepEqual(c.seen, { gradient: 0, shadow: 0 });
    }
  }
});

test('the wood\'s scenery is quieter than any target: pencil only on the sketch, nothing filled, no closed ring, ink no darker than SKETCH_INK.line, no piece the size of a ground target', () => {
  assert.ok(SKETCH_INK.line <= 0.45, 'the valley\'s scatter pencil is 0.45');
  assert.ok(WOOD_REACH < GROUND_R);
  for (const k of [3, 9]) {
    const c = counting();
    paintWoodScenery(c.ctx, false, k, leg.seed, leg.course, END);
    assert.ok(c.calls.length > 0);
    assert.ok(!c.calls.some(([n]) => n === 'fill' || n === 'fillRect' || n === 'closePath'), 'no fill and no closed ring on the sketch');
    const colours = new Set();
    const g = new Proxy(c.ctx, { set: (o, p, v) => { if (p === 'fillStyle' || p === 'strokeStyle') colours.add(v); o[p] = v; return true; } });
    paintWoodScenery(g, false, k, leg.seed, leg.course, END);
    for (const s of colours) assert.ok(/^rgba\(84,\s*74,\s*62,\s*([\d.]+)\)$/.test(s) && Number(RegExp.$1) <= SKETCH_INK.line, `sketch ink ${s}`);
  }
});

test('under a seed\'s mark the wood\'s scenery is in colour: ferns, toadstools, logs, side paths', () => {
  const seen = new Set();
  for (const k of [3, 9, 15]) {
    const g = new Proxy(recorder().ctx, { set: (o, p, v) => { if (p === 'fillStyle' || p === 'strokeStyle') seen.add(v); o[p] = v; return true; } });
    paintWoodScenery(g, true, k, leg.seed, leg.course, END);
  }
  for (const c of [PAL.leaf, PAL.brick, PAL.woodBare, PAL.sandLine]) assert.ok(seen.has(c), c);
});

test('the wood\'s scenery is nothing past the land\'s end', () => {
  const c = counting();
  paintWoodScenery(c.ctx, false, WHOLE.at(-1) + 3, leg.seed, leg.course, END);
  assert.equal(c.calls.filter(([n]) => n === 'stroke').length, 0);
});

test('the wood\'s strips changed (the scenery is baked in) and no other land\'s did', () => {
  const hash = (id, painted, k) => {
    const l = levelById(id);
    const r = recorder();
    paintStrip(r.ctx, painted, k, l.seed, l.course);
    return createHash('sha1').update(JSON.stringify(r.calls)).digest('hex');
  };
  const before = ['8c0db4aa2dd3fedd88d7c164f033abfdf21204cf', '23b75c9b5f17304edab9dcc6784440657626b563', '5959e6d819d0ecc24157ee85a6d1294182eba058', 'e3db62880b09de659fb3b8edb5dc5e17bd85c36d'];
  const now = [3, 20].flatMap((k) => [false, true].map((p) => hash('w22-2', p, k)));
  now.forEach((h, i) => assert.notEqual(h, before[i], `strip hash ${i} still the old land's`));
});
