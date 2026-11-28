import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HARBOUR, CHIME, HISS, HARBOUR_GAP } from '../../src/ui/sfx-harbour.js';
import { SFX, ROAD_GAPS } from '../../src/ui/sfx.js';
import { eventSounds, SILENT } from '../../src/ui/sounds.js';
import { kitFor } from '../../src/ui/sound-data.js';
import { fakeVoice } from './audio-kit.js';
import w22 from '../../src/ui/looks/w22.js';

const KIT = kitFor(w22.music);
const NAMES = ['dragonCall', 'dragonBreath'];
const build = (patch) => {
  const { a, nodes } = fakeVoice(KIT);
  return { a, nodes, secs: patch(a, { v: 1 }) };
};
const sources = (nodes) => nodes.filter((n) => n.kind === 'Oscillator' || n.kind === 'BufferSource');

test('the dragon patches are in the sound table, end, and have a gap', () => {
  for (const name of NAMES) {
    assert.equal(SFX[name], HARBOUR[name], name);
    const { a, nodes, secs } = build(SFX[name]);
    assert.ok(Number.isFinite(secs) && secs > 0, name);
    assert.ok(sources(nodes).length > 0, name);
    for (const s of sources(nodes)) assert.ok(s.started && s.stopAt !== null && s.stopAt <= a.t + secs + 0.1, `${name}: a source runs past its end`);
    assert.ok(HARBOUR_GAP[name] > 0 && Object.hasOwn(ROAD_GAPS, name), name);
  }
});

test('the call is a bell chime (tones); the breath is a hiss (noise only, soft)', () => {
  const call = build(HARBOUR.dragonCall);
  assert.ok(call.nodes.some((n) => n.kind === 'Oscillator'), 'a tone');
  assert.ok(sources(call.nodes).length >= CHIME.bells);
  const breath = build(HARBOUR.dragonBreath);
  assert.ok(sources(breath.nodes).every((n) => n.kind === 'BufferSource'), 'no tone');
  assert.ok(HISS.peak < 0.2);
});

test('both events sound at the dragon head and neither is silent any more', () => {
  for (const type of NAMES) {
    assert.ok(!Object.hasOwn(SILENT, type), `${type} is not silent`);
    const out = [];
    eventSounds([{ type, x: 640, y: 300 }], { boss: null }, (name, o) => out.push({ name, ...o }));
    assert.deepEqual(out, [{ name: type, x: 640 }]);
  }
});
