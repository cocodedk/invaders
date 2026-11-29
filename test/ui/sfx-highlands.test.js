import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HIGHLANDS, STROKE, SNAP, BREATH } from '../../src/ui/sfx-highlands.js';
import { SFX, WANDER_GAPS } from '../../src/ui/sfx.js';
import { eventSounds, SILENT } from '../../src/ui/sounds.js';
import { kitFor } from '../../src/ui/sound-data.js';
import { fakeVoice } from './audio-kit.js';
import w22 from '../../src/ui/looks/w22.js';

const KIT = kitFor(w22.music);
const NAMES = ['runBurst', 'brushCut', 'gustIn'];
const EVENTS = { runBurst: 'runBurst', brushCut: 'brushCut', gustIn: 'gustIn' };
const build = (patch, o = {}) => {
  const { a, nodes } = fakeVoice(KIT);
  return { a, nodes, secs: patch(a, o) };
};
const sources = (nodes) => nodes.filter((n) => n.kind === 'Oscillator' || n.kind === 'BufferSource');

test('the leg 4 patches are in the sound table, build a sound that ends, and have a gap', () => {
  for (const name of NAMES) {
    assert.equal(SFX[name], HIGHLANDS.sounds[name], name);
    const { a, nodes, secs } = build(SFX[name], { v: 1 });
    assert.ok(Number.isFinite(secs) && secs > 0, name);
    assert.ok(sources(nodes).length > 0, name);
    for (const s of sources(nodes)) assert.ok(s.started && s.stopAt !== null && s.stopAt <= a.t + secs + 0.1, `${name}: a source runs past its end`);
    assert.ok(HIGHLANDS.gaps[name] > 0 && Object.hasOwn(WANDER_GAPS, name), name);
  }
});

test('the brush stroke falls in pitch; the string snap is a short high crack; the gust is soft noise', () => {
  const stroke = build(HIGHLANDS.sounds.runBurst).nodes.filter((n) => n.kind === 'Oscillator');
  assert.ok(stroke.length > 0 && stroke.every((n) => { const c = n.frequency.calls.at(-1)?.[1]; return c < STROKE.f0; }), 'ends below where it starts');
  assert.ok(stroke.some((n) => n.frequency.calls[0]?.[1] === STROKE.f0));
  const snap = build(HIGHLANDS.sounds.brushCut);
  assert.ok(snap.secs < 0.6 && SNAP.f0 > 1500);
  const breath = build(HIGHLANDS.sounds.gustIn);
  assert.ok(sources(breath.nodes).every((n) => n.kind === 'BufferSource'), 'no tone');
  assert.ok(BREATH.peak < 0.2);
});

test('each of the three events sounds, and none is silent any more', () => {
  for (const type of Object.keys(EVENTS)) {
    assert.ok(!Object.hasOwn(SILENT, type), `${type} is not silent`);
    const out = [];
    eventSounds([{ type, x: 640, y: 300, v: 1 }], { boss: null }, (name, o) => out.push({ name, ...o }));
    assert.equal(out.length, 1, type);
    assert.equal(out[0].name, type);
    assert.equal(typeof SFX[out[0].name], 'function');
  }
});
