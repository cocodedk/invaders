import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { recorder, paintStrip, STRIP_SPAN, bandAt } from './course-land-kit.js';

// Leg 5's land (the Harbour of Bells) is drawn with scenery of its place: quays with bollards, moored boats, piers, rope coils, water lines (view only, in the strip bake).
const { levelById } = await import('../../src/core/levels.js');
const { landEnd } = await import('../../src/ui/course-land-end.js');
const { GROUND_R } = await import('../../src/core/course-ground.js');
const { SCENERY_MIN, BAKE_OPS_MAX } = await import('../../src/ui/course-land-valley.js');
const { scatterHarbourScenery, paintHarbourScenery, HARBOUR_REACH } = await import('../../src/ui/course-land-harbour-scenery.js');
const { PAL } = await import('../../src/ui/wander-kit.js');
const { SKETCH_INK } = await import('../../src/ui/course-land-kit.js');

const awaitedWater = await import('../../src/ui/course-land-harbour.js');
const DRAWS = ['fill', 'stroke', 'fillRect', 'drawImage', 'fillText'];
const leg = levelById('w22-5');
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

test('every strip of the Harbour of Bells before its land\'s end holds at least SCENERY_MIN pieces, all in the band, off the buoys and ripples', () => {
  assert.ok(WHOLE.length > 20, 'the leg is long');
  for (const k of WHOLE) {
    const { pieces } = scatterHarbourScenery(leg.seed, k, leg.course);
    assert.ok(pieces.length >= SCENERY_MIN, `strip ${k} holds ${pieces.length}`);
    for (const p of pieces) {
      const at = (k + 1) * STRIP_SPAN - p.y;
      const { left, right } = bandAt(leg.course, at);
      assert.ok(p.x > left && p.x < right && at < END, `strip ${k} piece ${p.kind} at ${p.x},${at}`);
    }
  }
  assert.deepEqual([...new Set(WHOLE.flatMap((k) => scatterHarbourScenery(leg.seed, k, leg.course).pieces.map((p) => p.kind)))].sort(), ['boat', 'coil', 'pier', 'quay', 'wline']);
});

test('a strip of the Harbour of Bells bakes in at most BAKE_OPS_MAX draw calls, with no gradient and no shadow, sketch and painted', () => {
  for (const painted of [false, true]) {
    for (const k of [0, 10, WHOLE.at(-1)]) {
      const c = counting();
      paintStrip(c.ctx, painted, k, leg.seed, leg.course);
      assert.ok(c.draws() <= BAKE_OPS_MAX, `strip ${k} ${painted}: ${c.draws()}`);
      assert.deepEqual(c.seen, { gradient: 0, shadow: 0 });
    }
  }
});

test('the harbour\'s scenery is quieter than any target: pencil only on the sketch, nothing filled, no closed ring, ink no darker than SKETCH_INK.line, no piece the size of a ground target', () => {
  assert.ok(SKETCH_INK.line <= 0.45, 'the valley\'s scatter pencil is 0.45');
  assert.ok(HARBOUR_REACH < GROUND_R);
  for (const k of [3, 9]) {
    const c = counting();
    paintHarbourScenery(c.ctx, false, k, leg.seed, leg.course, END);
    assert.ok(c.calls.length > 0);
    assert.ok(!c.calls.some(([n]) => n === 'fill' || n === 'fillRect' || n === 'closePath'), 'no fill and no closed ring on the sketch');
    const colours = new Set();
    const g = new Proxy(c.ctx, { set: (o, p, v) => { if (p === 'fillStyle' || p === 'strokeStyle') colours.add(v); o[p] = v; return true; } });
    paintHarbourScenery(g, false, k, leg.seed, leg.course, END);
    for (const s of colours) assert.ok(/^rgba\(84,\s*74,\s*62,\s*([\d.]+)\)$/.test(s) && Number(RegExp.$1) <= SKETCH_INK.line, `sketch ink ${s}`);
  }
});

test('under a seed\'s mark the harbour\'s scenery is in colour: quay stone, boat hulls, pier planks, rope, water lines', () => {
  const seen = new Set();
  for (const k of [3, 9, 15]) {
    const g = new Proxy(recorder().ctx, { set: (o, p, v) => { if (p === 'fillStyle' || p === 'strokeStyle') seen.add(v); o[p] = v; return true; } });
    paintHarbourScenery(g, true, k, leg.seed, leg.course, END);
  }
  for (const c of [PAL.stoneLight, PAL.brick, PAL.bridge, PAL.sandLine, PAL.riverDeep]) assert.ok(seen.has(c), c);
});

test('the harbour\'s scenery is nothing past the land\'s end', () => {
  const c = counting();
  paintHarbourScenery(c.ctx, false, WHOLE.at(-1) + 3, leg.seed, leg.course, END);
  assert.equal(c.calls.filter(([n]) => n === 'stroke').length, 0);
});

test('the harbour\'s strips changed (the scenery is baked in) and no other land\'s did', () => {
  const hash = (id, painted, k) => {
    const l = levelById(id);
    const r = recorder();
    paintStrip(r.ctx, painted, k, l.seed, l.course);
    return createHash('sha1').update(JSON.stringify(r.calls)).digest('hex');
  };
  const before = ['0504b18b47b4491df8ec5c5b28c81fba7b4a9999', '54e51fb676244c86740a8560d756e670d0f0c054', 'ad7a8cc53337e2a4cd080cb5436bc5aa3257f79f', '056a7ba978626c9327eb14e2c1d8124db145a67b'];
  const now = [3, 20].flatMap((k) => [false, true].map((p) => hash('w22-5', p, k)));
  now.forEach((h, i) => assert.notEqual(h, before[i], `strip hash ${i} still the old land's`));
});

test('a piece keeps off the buoys and ripples the harbour already draws', () => {
  const { scatterWater } = awaitedWater;
  for (const k of [3, 9, 15]) {
    const water = scatterWater(leg.seed, k, leg.course, END);
    for (const p of scatterHarbourScenery(leg.seed, k, leg.course).pieces) {
      for (const w of water) assert.ok(Math.hypot(p.x - w.x, p.y - w.y) > 11, `strip ${k} ${p.kind} sits on the water's mark`);
    }
  }
});
