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

test('Leg 1\'s land is unchanged by the Mirror Flats branch', () => {
  const hash = (painted, k) => {
    const r = recorder();
    paintStrip(r.ctx, painted, k, leg1.seed, leg1.course);
    return createHash('sha1').update(JSON.stringify(r.calls)).digest('hex');
  };
  const got = [3, 20].flatMap((k) => [false, true].map((p) => hash(p, k)));
  assert.deepEqual(got, LEG1_BEFORE);
});
// taken before the Mirror Flats branch existed
const LEG1_BEFORE = ['37037cf8bb34370b5a9e7c3f05594aa6a1c5733e', 'fc34d3a968819de3be953af31dca361e1ea219bc', '58f8dd7d13fe987bb1e6d057e3a8de4e3c1ce434', '99f13af22a264c1da92ce1fa86f11ab1dc055b3e'];
