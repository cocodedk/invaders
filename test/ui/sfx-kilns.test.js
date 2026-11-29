import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KILNS, KINDLE, FOLD, HISS_OUT, POP } from '../../src/ui/sfx-kilns.js';
import { SFX, WANDER_GAPS } from '../../src/ui/sfx.js';
import { eventSounds, SILENT } from '../../src/ui/sounds.js';
import { kitFor } from '../../src/ui/sound-data.js';
import { fakeVoice } from './audio-kit.js';
import w22 from '../../src/ui/looks/w22.js';

const KIT = kitFor(w22.music);
const NAMES = ['kindle', 'phoenixFold'];
const build = (patch) => {
  const { a, nodes } = fakeVoice(KIT);
  return { a, nodes, secs: patch(a, { v: 1 }) };
};
const sources = (nodes) => nodes.filter((n) => n.kind === 'Oscillator' || n.kind === 'BufferSource');

test('the kiln patches are in the sound table, end, and have a gap', () => {
  for (const name of NAMES) {
    assert.equal(SFX[name], KILNS.sounds[name], name);
    const { a, nodes, secs } = build(SFX[name]);
    assert.ok(Number.isFinite(secs) && secs > 0, name);
    assert.ok(sources(nodes).length > 0, name);
    for (const s of sources(nodes)) assert.ok(s.started && s.stopAt !== null && s.stopAt <= a.t + secs + 0.1, `${name}: a source runs past its end`);
    assert.ok(KILNS.gaps[name] > 0 && Object.hasOwn(WANDER_GAPS, name), name);
  }
});

test('the kindle is a rising chime (tones, each higher than the last); the fold is a whoosh (noise only, soft)', () => {
  const chime = build(KILNS.sounds.kindle);
  const tones = chime.nodes.filter((n) => n.kind === 'Oscillator');
  assert.ok(tones.length >= KINDLE.degrees.length, 'a tone for each step');
  assert.ok(KINDLE.degrees.every((g, i) => i === 0 || g > KINDLE.degrees[i - 1]), 'it climbs');
  const fold = build(KILNS.sounds.phoenixFold);
  assert.ok(sources(fold.nodes).every((n) => n.kind === 'BufferSource'), 'no tone');
  assert.ok(FOLD.f1 > FOLD.f0, 'the whoosh rises');
  assert.ok(KINDLE.peak < 0.2 && FOLD.peak < 0.2);
});

test('kindle and phoenixFold sound at their x and neither is silent any more', () => {
  for (const type of NAMES) {
    assert.ok(!Object.hasOwn(SILENT, type), `${type} is not silent`);
    const out = [];
    eventSounds([{ type, x: 640, y: 300 }], { boss: null }, (name, o) => out.push({ name, ...o }));
    assert.deepEqual(out, [{ name: type, x: 640 }]);
  }
});

test('the ember\'s hiss and the stack\'s pop are in the table, end, and have a gap', () => {
  for (const name of ['emberOut', 'stackPuff']) {
    assert.equal(SFX[name], KILNS.sounds[name], name);
    const { a, nodes, secs } = build(SFX[name]);
    assert.ok(Number.isFinite(secs) && secs > 0, name);
    for (const s of sources(nodes)) assert.ok(s.started && s.stopAt !== null && s.stopAt <= a.t + secs + 0.1, `${name}: a source runs past its end`);
    assert.ok(KILNS.gaps[name] > 0 && Object.hasOwn(WANDER_GAPS, name), name);
  }
  assert.ok(HISS_OUT.peak < 0.2 && POP.peak < 0.2);
});

test('the hiss is noise only; the pop has a tone that drops', () => {
  assert.ok(sources(build(KILNS.sounds.emberOut).nodes).every((n) => n.kind === 'BufferSource'), 'no tone');
  assert.ok(build(KILNS.sounds.stackPuff).nodes.some((n) => n.kind === 'Oscillator'), 'a tone');
  assert.ok(POP.f1 < POP.f0, 'the pop drops');
});

test('emberOut and stackPuff sound at their x and neither is silent any more', () => {
  for (const type of ['emberOut', 'stackPuff']) {
    assert.ok(!Object.hasOwn(SILENT, type), `${type} is not silent`);
    const out = [];
    eventSounds([{ type, x: 640, y: 300 }], { boss: null }, (name, o) => out.push({ name, ...o }));
    assert.deepEqual(out, [{ name: type, x: 640 }]);
  }
});
