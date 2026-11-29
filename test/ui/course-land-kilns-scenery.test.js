import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { recorder, paintStrip, STRIP_SPAN, bandAt } from './course-land-kit.js';

// Leg 6's land (the Kiln Downs) is drawn with scenery of its place: striped hay meadows, hayricks, hedges, small kilns, a stream with stars (view only, in the strip bake).
const { levelById } = await import('../../src/core/levels.js');
const { landEnd } = await import('../../src/ui/course-land-end.js');
const { GROUND_R } = await import('../../src/core/course-ground.js');
const { SCENERY_MIN, BAKE_OPS_MAX } = await import('../../src/ui/course-land-valley.js');
const { scatterKilnsScenery, paintKilnsScenery, KILNS_REACH } = await import('../../src/ui/course-land-kilns-scenery.js');
const { PAL } = await import('../../src/ui/wander-kit.js');

const { scatterDowns, HEAP_R } = await import('../../src/ui/course-land-kilns.js');
const { SKETCH_INK } = await import('../../src/ui/course-land-kit.js');
const DRAWS = ['fill', 'stroke', 'fillRect', 'drawImage', 'fillText'];
const leg = levelById('w22-6');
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

test('every strip of the Kiln Downs before its land\'s end holds at least SCENERY_MIN pieces, all in the band, off the downs\' marks', () => {
  assert.ok(WHOLE.length > 20, 'the leg is long');
  for (const k of WHOLE) {
    const { pieces } = scatterKilnsScenery(leg.seed, k, leg.course);
    assert.ok(pieces.length >= SCENERY_MIN, `strip ${k} holds ${pieces.length}`);
    for (const p of pieces) {
      const at = (k + 1) * STRIP_SPAN - p.y;
      const { left, right } = bandAt(leg.course, at);
      assert.ok(p.x > left && p.x < right && at < END, `strip ${k} piece ${p.kind} at ${p.x},${at}`);
    }
  }
  assert.deepEqual([...new Set(WHOLE.flatMap((k) => scatterKilnsScenery(leg.seed, k, leg.course).pieces.map((p) => p.kind)))].sort(), ['hedge', 'kiln', 'meadow', 'rick', 'stream']);
});

test('a strip of the Kiln Downs bakes in at most BAKE_OPS_MAX draw calls, with no gradient and no shadow, sketch and painted', () => {
  for (const painted of [false, true]) {
    for (const k of [0, 10, WHOLE.at(-1)]) {
      const c = counting();
      paintStrip(c.ctx, painted, k, leg.seed, leg.course);
      assert.ok(c.draws() <= BAKE_OPS_MAX, `strip ${k} ${painted}: ${c.draws()}`);
      assert.deepEqual(c.seen, { gradient: 0, shadow: 0 });
    }
  }
});

test('the downs\'s scenery is quieter than any target: pencil only on the sketch, nothing filled, no closed ring, ink no darker than SKETCH_INK.line, no piece the size of a ground target', () => {
  assert.ok(SKETCH_INK.line <= 0.45, 'the valley\'s scatter pencil is 0.45');
  assert.ok(KILNS_REACH < GROUND_R);
  for (const k of [3, 9]) {
    const c = counting();
    paintKilnsScenery(c.ctx, false, k, leg.seed, leg.course, END);
    assert.ok(c.calls.length > 0);
    assert.ok(!c.calls.some(([n]) => n === 'fill' || n === 'fillRect' || n === 'closePath'), 'no fill and no closed ring on the sketch');
    const colours = new Set();
    const g = new Proxy(c.ctx, { set: (o, p, v) => { if (p === 'fillStyle' || p === 'strokeStyle') colours.add(v); o[p] = v; return true; } });
    paintKilnsScenery(g, false, k, leg.seed, leg.course, END);
    for (const s of colours) assert.ok(/^rgba\(84,\s*74,\s*62,\s*([\d.]+)\)$/.test(s) && Number(RegExp.$1) <= SKETCH_INK.line, `sketch ink ${s}`);
  }
});

test('under a seed\'s mark the downs\'s scenery is in colour: hay stripes, hayricks, hedges, kiln brick, a stream', () => {
  const seen = new Set();
  for (const k of [3, 9, 15]) {
    const g = new Proxy(recorder().ctx, { set: (o, p, v) => { if (p === 'fillStyle' || p === 'strokeStyle') seen.add(v); o[p] = v; return true; } });
    paintKilnsScenery(g, true, k, leg.seed, leg.course, END);
  }
  for (const c of [PAL.field, PAL.leaf, PAL.brick, PAL.river, PAL.fieldLine]) assert.ok(seen.has(c), c);
});

test('the downs\'s scenery is nothing past the land\'s end', () => {
  const c = counting();
  paintKilnsScenery(c.ctx, false, WHOLE.at(-1) + 3, leg.seed, leg.course, END);
  assert.equal(c.calls.filter(([n]) => n === 'stroke').length, 0);
});

test('the downs\'s strips changed (the scenery is baked in) and no other land\'s did', () => {
  const hash = (id, painted, k) => {
    const l = levelById(id);
    const r = recorder();
    paintStrip(r.ctx, painted, k, l.seed, l.course);
    return createHash('sha1').update(JSON.stringify(r.calls)).digest('hex');
  };
  const before = ['a2a10236e3b9c7362fdd8554be9d88681f4a7526', 'f0182f885ba715866e8b48ce2073e3cb63d29d57', 'bb6b9fa292a6898618eb9470907526d050262902', '57dd75f1851550ec12a1557ad37275728498a0af'];
  const now = [3, 20].flatMap((k) => [false, true].map((p) => hash('w22-6', p, k)));
  now.forEach((h, i) => assert.notEqual(h, before[i], `strip hash ${i} still the old land's`));
});

test('a piece keeps off the firefly dots and heaps the downs already draw', () => {
  for (const k of [3, 9, 15]) {
    const marks = scatterDowns(leg.seed, k, leg.course, END);
    for (const p of scatterKilnsScenery(leg.seed, k, leg.course).pieces) {
      for (const w of marks) assert.ok(Math.hypot(p.x - w.x, p.y - w.y) > HEAP_R, `strip ${k} ${p.kind} sits on a mark`);
    }
  }
});

test('no other land\'s strips changed with the Kiln Downs\' scenery', () => {
  const others = {
  "w22-1": [
    "fc5851efe52d56909fb48b9234c97b81298fd64d",
    "8db8cb10e6236f4bc046e171991f5f71ceafaf8f",
    "5126f080b6b7df49f89d4b81605b8ae51dd4dcc3",
    "ed4d38f084a977732fe4d1c403f7ee514d92ff5e"
  ],
  "w22-2": [
    "ed04122820436395b2a826cf2b7114950dc472cc",
    "e8c49899139468fd5bc3b7c4d609b5c6a5eb95a1",
    "8b382736283ca1ef71d1f486e5de1b6a1efb3c7a",
    "44c1964268b7e845466fb07ea6566311d9db3819"
  ],
  "w22-3": [
    "3b4c51c4632c7d0d5d81fcf3f729699e6006d3ab",
    "8777dd3d08cd1133eca1a91b04191937e7391d1d",
    "4fe3465dbf3ed7a02d78379cd62962b37fcf2c88",
    "caac08ea081c59b94526352154ffda9f09aa3167"
  ],
  "w22-4": [
    "799d78212d025c3c26b11c08f1736db3d6c0339a",
    "91d66ec13760d2f72492ca9430f1ea0df518b805",
    "afa24466aeea23e51aca1ea1b00767784a446a7d",
    "0af4e1095dc0a42a4e110e337d7faec0161bf16d"
  ],
  "w22-5": [
    "22f908350bbe96ef316a3a82f2e3c156b3663c6f",
    "426a7f83a619e36b846a7a760f3e27cfaf5daef9",
    "b924a75d2cb1aea48f3ce4dcec958693e613aab9",
    "1590fd32335a5904fed6f90d793ca7eda0dacb12"
  ]
};
  for (const [id, want] of Object.entries(others)) {
    const l = levelById(id);
    const got = [3, 20].flatMap((n) => [false, true].map((p) => {
      const r = recorder();
      paintStrip(r.ctx, p, n, l.seed, l.course);
      return createHash('sha1').update(JSON.stringify(r.calls)).digest('hex');
    }));
    assert.deepEqual(got, want, id);
  }
});
