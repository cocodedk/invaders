import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eventSounds, SILENT } from '../../src/ui/sounds.js';
import { SFX } from '../../src/ui/sfx.js';
import { sampleEvent as sample } from '../event-sample.js';

test("'prize' sounds the fanfare, and is not silent", () => {
  assert.ok(!Object.hasOwn(SILENT, 'prize'));
  const played = [];
  eventSounds([sample('prize')], { boss: null }, (name) => played.push(name));
  assert.deepEqual(played, ['prize']);
  assert.equal(typeof SFX.prize, 'function');
});
