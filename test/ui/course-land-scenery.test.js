import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { recorder, paintStrip, STRIP_SPAN, level as leg1, bandAt } from './course-land-kit.js';

// Each leg's own land is drawn with scenery of its place (view only, baked into the strips). Leg 3's Mirror Flats first: salt cracks, mirror pools, salt cones.
const { levelById } = await import('../../src/core/levels.js');
const { landEnd } = await import('../../src/ui/course-land-end.js');
const { GROUND_R } = await import('../../src/core/course-ground.js');
const { scatterFlats, paintFlats, SCENERY_MIN, FLATS_INK, CONE_R, POOL_RX } = await import('../../src/ui/course-land-flats.js');
const { PAL } = await import('../../src/ui/wander-kit.js');
const { scatterValleyScenery, paintValleyScenery, VALLEY_INK, HOUSE, HEDGE_LEN, LANE_LEN, STACK_R } = await import('../../src/ui/course-land-valley-scenery.js');
const { riverAt } = await import('../../src/ui/course-land-valley.js');

export const BAKE_OPS_MAX = 640; // draw calls a strip's whole bake may make: its 500 flecks plus the scenery, the rock and the run-out, with room, none of it per frame
const DRAWS = ['fill', 'stroke', 'fillRect', 'drawImage', 'fillText'];
const leg3 = levelById('w22-3');
const END = landEnd(leg3.course);
const WHOLE = Array.from({ length: Math.floor(END / STRIP_SPAN) }, (_, k) => k);

// A counting context: every draw call counted, and what must never be used (a gradient, a shadow) noted.
export function counting() {
  const r = recorder();
  const seen = { gradient: 0, shadow: 0 };
  const ctx = new Proxy(r.ctx, {
    get: (o, k) => {
      if (k === 'createLinearGradient' || k === 'createRadialGradient') seen.gradient++;
      return o[k];
    },
    set: (o, k, v) => { if (k === 'shadowBlur') seen.shadow++; o[k] = v; return true; },
  });
  return { ctx, calls: r.calls, seen, draws: () => r.calls.filter(([n]) => DRAWS.includes(n)).length };
}

test('every strip of the Mirror Flats before its land\'s end holds at least SCENERY_MIN pieces, all inside the band', () => {
  assert.ok(WHOLE.length > 20, 'the leg is long');
  for (const k of WHOLE) {
    const { pieces } = scatterFlats(leg3.seed, k, leg3.course);
    assert.ok(pieces.length >= SCENERY_MIN, `strip ${k} holds ${pieces.length}`);
    for (const p of pieces) {
      const at = (k + 1) * STRIP_SPAN - p.y;
      const { left, right } = bandAt(leg3.course, at);
      assert.ok(p.x > left && p.x < right && at < END, `strip ${k} piece ${p.kind} at ${p.x},${at}`);
    }
  }
  assert.deepEqual([...new Set(WHOLE.flatMap((k) => scatterFlats(leg3.seed, k, leg3.course).pieces.map((p) => p.kind)))].sort(), ['cone', 'crack', 'pool']);
});

test('a strip of the Mirror Flats bakes in at most BAKE_OPS_MAX draw calls, with no gradient and no shadow, sketch and painted', () => {
  for (const painted of [false, true]) {
    for (const k of [0, 10, WHOLE.at(-1)]) {
      const c = counting();
      paintStrip(c.ctx, painted, k, leg3.seed, leg3.course);
      assert.ok(c.draws() <= BAKE_OPS_MAX, `strip ${k} ${painted}: ${c.draws()}`);
      assert.ok(c.draws() > (painted ? 5 : 500), 'the flecks (on the sketch) and the scenery are counted');
      assert.deepEqual(c.seen, { gradient: 0, shadow: 0 });
    }
  }
});

test('the scenery is quieter than any target: pencil only on the sketch, nothing filled, ink no darker than the valley\'s, no piece the size of a ground target', () => {
  assert.ok(FLATS_INK.line <= 0.45, 'the valley\'s scatter pencil is 0.45');
  assert.ok(2 * Math.max(CONE_R, POOL_RX.max) < 2 * GROUND_R + 1 && POOL_RX.max < GROUND_R);
  for (const k of [3, 9]) {
    const c = counting();
    paintFlats(c.ctx, false, k, leg3.seed, leg3.course, END);
    assert.ok(c.calls.length > 0);
    assert.ok(!c.calls.some(([n]) => n === 'fill' || n === 'fillRect'), 'no fill on the sketch');
    const colours = new Set();
    const g = new Proxy(c.ctx, { set: (o, p, v) => { if (p === 'fillStyle' || p === 'strokeStyle') colours.add(v); o[p] = v; return true; } });
    paintFlats(g, false, k, leg3.seed, leg3.course, END);
    for (const s of colours) assert.ok(/^rgba\(84,\s*74,\s*62,\s*([\d.]+)\)$/.test(s) && Number(RegExp.$1) <= FLATS_INK.line, `sketch ink ${s}`);
  }
});

test('under a seed\'s mark the flats are in colour: salt, a pool that holds the sky, cones; and none of the valley\'s river or green', () => {
  const seen = new Set();
  for (const k of [3, 9, 15]) {
    const g = new Proxy(recorder().ctx, { set: (o, p, v) => { if (p === 'fillStyle' || p === 'strokeStyle') seen.add(v); o[p] = v; return true; } });
    paintStrip(g, true, k, leg3.seed, leg3.course);
  }
  for (const c of [PAL.salt, PAL.pool, PAL.poolSky]) assert.ok(seen.has(c), c);
  assert.ok(!seen.has(PAL.paint) && !seen.has(PAL.river), 'not the valley');
});

const leg1x = levelById('w22-1');
const END1 = landEnd(leg1x.course);
const WHOLE1 = Array.from({ length: Math.floor(END1 / STRIP_SPAN) }, (_, k) => k);

test('every strip of Dawn Valley before its land\'s end holds at least SCENERY_MIN pieces, all in the band, off the river', () => {
  assert.ok(WHOLE1.length > 20, 'the leg is long');
  for (const k of WHOLE1) {
    const { pieces } = scatterValleyScenery(leg1x.seed, k, leg1x.course);
    assert.ok(pieces.length >= SCENERY_MIN, `strip ${k} holds ${pieces.length}`);
    for (const p of pieces) {
      const at = (k + 1) * STRIP_SPAN - p.y;
      const { left, right } = bandAt(leg1x.course, at);
      assert.ok(p.x > left && p.x < right && at < END1 && Math.abs(p.x - riverAt(at).x) > riverAt(at).w, `strip ${k} piece ${p.kind} at ${p.x},${at}`);
    }
  }
  assert.deepEqual([...new Set(WHOLE1.flatMap((k) => scatterValleyScenery(leg1x.seed, k, leg1x.course).pieces.map((p) => p.kind)))].sort(), ['hedge', 'house', 'lane', 'stack']);
});

test('a strip of Dawn Valley bakes in at most BAKE_OPS_MAX draw calls, with no gradient and no shadow, sketch and painted', () => {
  for (const painted of [false, true]) {
    for (const k of [0, 10, WHOLE1.at(-1)]) {
      const c = counting();
      paintStrip(c.ctx, painted, k, leg1x.seed, leg1x.course);
      assert.ok(c.draws() <= BAKE_OPS_MAX, `strip ${k} ${painted}: ${c.draws()}`);
      assert.deepEqual(c.seen, { gradient: 0, shadow: 0 });
    }
  }
});

test('the valley\'s scenery is quieter than any target: pencil only on the sketch, nothing filled, ink no darker than the valley\'s, no piece the size of a ground target', () => {
  assert.ok(VALLEY_INK.line <= 0.45, 'the valley\'s scatter pencil is 0.45');
  assert.ok(Math.max(HOUSE.w, HEDGE_LEN / 2, LANE_LEN / 2, STACK_R) < GROUND_R);
  for (const k of [3, 9]) {
    const c = counting();
    paintValleyScenery(c.ctx, false, k, leg1x.seed, leg1x.course, END1);
    assert.ok(c.calls.length > 0);
    assert.ok(!c.calls.some(([n]) => n === 'fill' || n === 'fillRect' || n === 'closePath'), 'no fill and no closed ring on the sketch');
    const colours = new Set();
    const g = new Proxy(c.ctx, { set: (o, p, v) => { if (p === 'fillStyle' || p === 'strokeStyle') colours.add(v); o[p] = v; return true; } });
    paintValleyScenery(g, false, k, leg1x.seed, leg1x.course, END1);
    for (const s of colours) assert.ok(/^rgba\(84,\s*74,\s*62,\s*([\d.]+)\)$/.test(s) && Number(RegExp.$1) <= VALLEY_INK.line, `sketch ink ${s}`);
  }
});

test('under a seed\'s mark the valley\'s scenery is in colour: roofs, hedges, a lane, haystacks', () => {
  const seen = new Set();
  for (const k of [3, 9, 15]) {
    const g = new Proxy(recorder().ctx, { set: (o, p, v) => { if (p === 'fillStyle' || p === 'strokeStyle') seen.add(v); o[p] = v; return true; } });
    paintStrip(g, true, k, leg1x.seed, leg1x.course);
  }
  for (const c of [PAL.brick, PAL.canopy, PAL.sand, PAL.brass]) assert.ok(seen.has(c), c);
});

test('the valley\'s scenery is nothing past the land\'s end', () => {
  const k = WHOLE1.at(-1) + 3;
  const c = counting();
  paintValleyScenery(c.ctx, false, k, leg1x.seed, leg1x.course, END1);
  assert.equal(c.calls.filter(([n]) => n === 'stroke').length, 0);
});

test('the other lands are unchanged by the Dawn Valley branch', () => {
  const hash = (id, painted, k) => {
    const l = levelById(id);
    const r = recorder();
    paintStrip(r.ctx, painted, k, l.seed, l.course);
    return createHash('sha1').update(JSON.stringify(r.calls)).digest('hex');
  };
  for (const [id, want] of Object.entries(OTHERS_BEFORE)) assert.deepEqual([3, 20].flatMap((k) => [false, true].map((p) => hash(id, p, k))), want, id);
});
// taken before the Dawn Valley branch existed (Legs 2 to 6's lands)
const OTHERS_BEFORE = {
  "w22-2": [
    "8c0db4aa2dd3fedd88d7c164f033abfdf21204cf",
    "23b75c9b5f17304edab9dcc6784440657626b563",
    "5959e6d819d0ecc24157ee85a6d1294182eba058",
    "e3db62880b09de659fb3b8edb5dc5e17bd85c36d"
  ],
  "w22-3": [
    "3b4c51c4632c7d0d5d81fcf3f729699e6006d3ab",
    "8777dd3d08cd1133eca1a91b04191937e7391d1d",
    "4fe3465dbf3ed7a02d78379cd62962b37fcf2c88",
    "caac08ea081c59b94526352154ffda9f09aa3167"
  ],
  "w22-4": [
    "6b8569056a722ee3acb427c24e9291b7a2d0688d",
    "ef7fa6c7ccaaa9cd6559e3c3b4f538c7f8fc9a2f",
    "fde9ae4c1c212ba635a2e0fe0b58e65bee958645",
    "9933d257ee53929dc69cae3e8a56a486a8636d44"
  ],
  "w22-5": [
    "0504b18b47b4491df8ec5c5b28c81fba7b4a9999",
    "54e51fb676244c86740a8560d756e670d0f0c054",
    "ad7a8cc53337e2a4cd080cb5436bc5aa3257f79f",
    "056a7ba978626c9327eb14e2c1d8124db145a67b"
  ],
  "w22-6": [
    "a2a10236e3b9c7362fdd8554be9d88681f4a7526",
    "f0182f885ba715866e8b48ce2073e3cb63d29d57",
    "bb6b9fa292a6898618eb9470907526d050262902",
    "57dd75f1851550ec12a1557ad37275728498a0af"
  ]
};
