import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TROPHY, TROPHY_GAP, REBIRTH_BURST, REBIRTH_CHIME } from '../../src/ui/sfx-trophy.js';
import { SFX, ROAD_GAPS } from '../../src/ui/sfx.js';
import { eventSounds, SILENT } from '../../src/ui/sounds.js';
import { kitFor } from '../../src/ui/sound-data.js';
import { fakeVoice } from './audio-kit.js';
import w22 from '../../src/ui/looks/w22.js';

const KIT = kitFor(w22.music);

test('the rebirth has a patch in the sound table that ends, and a gap', () => {
  assert.equal(SFX.rebirth, TROPHY.rebirth);
  const { a, nodes } = fakeVoice(KIT);
  const secs = SFX.rebirth(a, { v: 1 });
  assert.ok(Number.isFinite(secs) && secs > 0);
  const sources = nodes.filter((n) => n.kind === 'Oscillator' || n.kind === 'BufferSource');
  assert.ok(sources.length >= REBIRTH_CHIME.degrees.length + 1, 'a rush and a note for each step');
  for (const s of sources) assert.ok(s.started && s.stopAt !== null && s.stopAt <= a.t + secs + 0.1, 'a source runs past its end');
  assert.ok(TROPHY_GAP.rebirth > 0 && Object.hasOwn(ROAD_GAPS, 'rebirth'));
});

test('the rush rises, the chime climbs, both soft', () => {
  assert.ok(REBIRTH_BURST.f1 > REBIRTH_BURST.f0);
  assert.ok(REBIRTH_CHIME.degrees.every((g, i) => i === 0 || g > REBIRTH_CHIME.degrees[i - 1]));
  for (const p of [REBIRTH_BURST, REBIRTH_CHIME]) assert.ok(p.peak < 0.2);
});

test('the rebirth event is no longer silent: it sounds at the glider\'s x', () => {
  assert.ok(!Object.hasOwn(SILENT, 'rebirth'));
  const out = [];
  eventSounds([{ type: 'rebirth', x: 640, y: 900 }], { boss: null }, (name, o) => out.push({ name, ...o }));
  assert.deepEqual(out, [{ name: 'rebirth', x: 640 }]);
});
