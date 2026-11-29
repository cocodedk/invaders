import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HARBOUR, CHIME, HISS, CLANG, CRUMPLE } from '../../src/ui/sfx-harbour.js';
import { SFX, WANDER_GAPS } from '../../src/ui/sfx.js';
import { eventSounds, SILENT } from '../../src/ui/sounds.js';
import { kitFor } from '../../src/ui/sound-data.js';
import { fakeVoice } from './audio-kit.js';
import w22 from '../../src/ui/looks/w22.js';

const KIT = kitFor(w22.music);
const NAMES = ['dragonCall', 'dragonBreath', 'craneClang', 'dragonFold'];
const build = (patch) => {
  const { a, nodes } = fakeVoice(KIT);
  return { a, nodes, secs: patch(a, { v: 1 }) };
};
const sources = (nodes) => nodes.filter((n) => n.kind === 'Oscillator' || n.kind === 'BufferSource');

test('the dragon patches are in the sound table, end, and have a gap', () => {
  for (const name of NAMES) {
    assert.equal(SFX[name], HARBOUR.sounds[name], name);
    const { a, nodes, secs } = build(SFX[name]);
    assert.ok(Number.isFinite(secs) && secs > 0, name);
    assert.ok(sources(nodes).length > 0, name);
    for (const s of sources(nodes)) assert.ok(s.started && s.stopAt !== null && s.stopAt <= a.t + secs + 0.1, `${name}: a source runs past its end`);
    assert.ok(HARBOUR.gaps[name] > 0 && Object.hasOwn(WANDER_GAPS, name), name);
  }
});

test('the call is a bell chime (tones); the breath is a hiss (noise only, soft)', () => {
  const call = build(HARBOUR.sounds.dragonCall);
  assert.ok(call.nodes.some((n) => n.kind === 'Oscillator'), 'a tone');
  assert.ok(sources(call.nodes).length >= CHIME.bells);
  const breath = build(HARBOUR.sounds.dragonBreath);
  assert.ok(sources(breath.nodes).every((n) => n.kind === 'BufferSource'), 'no tone');
  assert.ok(HISS.peak < 0.2);
});

test('the clang is an iron bell (tones with a long ring); the fold is a paper crumple (noise only, a run of beats)', () => {
  const clang = build(HARBOUR.sounds.craneClang);
  assert.ok(clang.nodes.some((n) => n.kind === 'Oscillator'), 'a tone');
  assert.ok(clang.secs >= CLANG.dur, 'rings out');
  const fold = build(HARBOUR.sounds.dragonFold);
  assert.ok(sources(fold.nodes).every((n) => n.kind === 'BufferSource'), 'no tone');
  assert.ok(sources(fold.nodes).length >= CRUMPLE.beats.length);
  assert.ok(CLANG.peak < 0.2 && CRUMPLE.peak < 0.2);
});

test('the dragon and crane events sound at their x and none is silent any more', () => {
  for (const type of NAMES) {
    assert.ok(!Object.hasOwn(SILENT, type), `${type} is not silent`);
    const out = [];
    eventSounds([{ type, x: 640, y: 300 }], { boss: null }, (name, o) => out.push({ name, ...o }));
    assert.deepEqual(out, [{ name: type, x: 640 }]);
  }
});
