import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARSENAL, LOCK, LAUNCH, READY, ON, STEALTH_IN, STEALTH_OUT } from '../../src/ui/sfx-arsenal.js';
import { SFX, WANDER_GAPS } from '../../src/ui/sfx.js';
import { eventSounds, SILENT } from '../../src/ui/sounds.js';
import { kitFor } from '../../src/ui/sound-data.js';
import { fakeVoice } from './audio-kit.js';
import w22 from '../../src/ui/looks/w22.js';

const KIT = kitFor(w22.music);
const TYPES = ['stealthOn', 'stealthOff', 'lockOn', 'missileLaunch', 'superReady', 'superOn'];
const VOICES = ['sonicArc', 'flameBurn']; // the patches the 'fire' event of a sound wave and of a lit flame play
const build = (patch, o = { v: 1 }) => {
  const { a, nodes } = fakeVoice(KIT);
  return { a, nodes, secs: patch(a, o) };
};
const sources = (nodes) => nodes.filter((n) => n.kind === 'Oscillator' || n.kind === 'BufferSource');

test('each arsenal event has a patch in the sound table that ends, and a gap', () => {
  for (const name of [...TYPES, ...VOICES]) {
    assert.equal(SFX[name], ARSENAL.sounds[name], name);
    const { a, nodes, secs } = build(SFX[name]);
    assert.ok(Number.isFinite(secs) && secs > 0, name);
    assert.ok(sources(nodes).length > 0, name);
    for (const s of sources(nodes)) assert.ok(s.started && s.stopAt !== null && s.stopAt <= a.t + secs + 0.1, `${name}: a source runs past its end`);
    assert.ok(ARSENAL.gaps[name] > 0 && Object.hasOwn(WANDER_GAPS, name), name);
  }
});

test('no arsenal event is silent any more: each sounds at its x, the lock and the launch with their number', () => {
  for (const type of TYPES) {
    assert.ok(!Object.hasOwn(SILENT, type), `${type} is silent`);
    const out = [];
    eventSounds([{ type, x: 640, y: 300, n: 2 }], { boss: null }, (name, o) => out.push({ name, ...o }));
    assert.equal(out.length, 1, type);
    assert.equal(out[0].name, type);
    assert.equal(out[0].x, 640);
  }
  const out = [];
  eventSounds([{ type: 'lockOn', x: 1, y: 1, n: 2 }, { type: 'missileLaunch', x: 1, y: 1, n: 1 }], { boss: null }, (name, o) => out.push({ name, ...o }));
  assert.deepEqual(out.map((o) => o.n), [2, 1]);
});

test('the lock climbs with each target, the launch is a whoosh, the ready a rising chime, the super a chord over a drop', () => {
  const tones = (patch, o) => build(patch, o).nodes.filter((n) => n.kind === 'Oscillator');
  assert.ok(LOCK.step > 0, 'each lock sits higher');
  assert.ok(tones(ARSENAL.sounds.lockOn, { v: 1, n: 0 }).length > 0 && tones(ARSENAL.sounds.lockOn, { v: 1, n: 3 }).length > 0);
  assert.ok(sources(build(ARSENAL.sounds.missileLaunch).nodes).every((n) => n.kind === 'BufferSource'), 'no tone');
  assert.ok(LAUNCH.f1 > LAUNCH.f0, 'the whoosh rises');
  assert.ok(tones(ARSENAL.sounds.superReady).length >= READY.degrees.length, 'a tone for each step');
  assert.ok(READY.degrees.every((g, i) => i === 0 || g > READY.degrees[i - 1]), 'it climbs');
  assert.ok(tones(ARSENAL.sounds.superOn).length >= ON.degrees.length + 1, 'a chord and a drop');
  assert.ok(STEALTH_IN.f1 < STEALTH_IN.f0 && STEALTH_OUT.f1 > STEALTH_OUT.f0, 'the shimmer sinks in and lifts out');
  for (const p of [LOCK, LAUNCH, READY, ON, STEALTH_IN, STEALTH_OUT]) assert.ok(p.peak < 0.2, 'soft');
});

test('a sound wave and a flame have their own sounds, not the generic drum hit', () => {
  for (const [power, voice] of [['sonic', 'sonicArc'], ['flame', 'flameBurn']]) {
    const out = [];
    eventSounds([{ type: 'fire', side: 'ship', x: 700, y: 900, power }], { boss: null }, (name, o) => out.push({ name, ...o }));
    assert.deepEqual(out.map((o) => o.name), [voice], power);
    assert.equal(out[0].x, 700);
  }
});
