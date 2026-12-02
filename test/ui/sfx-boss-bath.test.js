import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BOSS } from '../../src/ui/sfx-boss.js';
import { SQUEAK, QUACK, RASP, LIPS, VALVE } from '../../src/ui/sfx-bath.js';
import { kitFor } from '../../src/ui/sound-data.js';
import { LOOKS } from '../../src/ui/looks/index.js';
import w19 from '../../src/ui/looks/w19.js';
import { fakeVoice } from './audio-kit.js';

// The Dowager Duck's roar and death (sfx-bath.js duckRoar and duckDeath, picked by sfx-boss.js for the bath style), in F.
const BATH = kitFor(w19.music);
const oscillators = (nodes) => nodes.filter((x) => x.kind === 'Oscillator');
const played = (nodes) => oscillators(nodes).filter((x) => x.frequency.calls.length);
const start = (x) => x.frequency.calls[0][1];
const when = (x) => x.frequency.calls[0][2];
const hz2 = (hz) => Math.round(hz * 100) / 100;
const glide = (x) => x.frequency.calls.map((c) => hz2(c[1]));
const filters = (nodes, type) => nodes.filter((x) => x.kind === 'BiquadFilter' && x.type === type);
const sweep = (nodes, type, f0, f1) => filters(nodes, type).filter((x) => x.frequency.calls[0][1] === f0 && x.frequency.calls[1]?.[1] === f1);
const peak = (nodes, filter) => nodes[nodes.indexOf(filter) + 1].gain.calls[1][1]; // a hiss: its filter, then its envelope
const noLeak = (a, nodes, secs) => {
  for (const s of nodes.filter((x) => x.kind === 'Oscillator' || x.kind === 'BufferSource')) assert.ok(s.started && s.stopAt <= a.t + secs + 0.5, 'a source left running');
};
const roar = (o = { phase: 1 }, patch = BOSS.phase, kit = BATH) => {
  const { a, nodes } = fakeVoice(kit);
  const secs = patch(a, o);
  return { a, nodes, secs };
};

test('her roar is a giant quack: two sawtooths a hair apart sagging from A2 to F2 through the bill\'s nasal band and one crush, a round body under them, the bill\'s clap on top', () => {
  const { a, nodes, secs } = roar();
  const saws = played(nodes).filter((x) => x.type === 'sawtooth');
  assert.equal(saws.length, 3);
  assert.ok(saws.every((x) => glide(x).join() === '110,87.31'), 'the third sagging to the root');
  assert.deepEqual(saws.map((x) => x.detune.value).filter(Boolean).sort((p, q) => p - q), [-10, 10], 'two voices a hair apart');
  assert.equal(sweep(nodes, 'bandpass', 1100, 760).length, 1, 'the bill: a nasal band closing as the quack ends');
  assert.equal(nodes.filter((x) => x.kind === 'WaveShaper').length, 1, 'one crush');
  const [clap] = filters(nodes, 'bandpass').filter((x) => x.frequency.calls[0][1] === 1800);
  assert.ok(clap && clap.frequency.calls[0][2] === a.t, 'the bill claps at once');
  assert.ok(Math.min(...played(nodes).map(start)) >= 87, "a giant's quack, but over world 9's roar floor");
  noLeak(a, nodes, secs);
});

test('each phase springs a leak: air hissing out of her after the quack, louder in the last phase, where the valve squeals over it', () => {
  const leak = (r) => sweep(r.nodes, 'bandpass', 3400, 3900);
  const squeal = (r) => played(r.nodes).filter((x) => hz2(start(x)) === 1046.5);
  const p1 = roar({ phase: 1 });
  const p2 = roar({ phase: 2 });
  for (const r of [p1, p2]) {
    assert.equal(leak(r).length, 1);
    assert.ok(leak(r)[0].frequency.calls[0][2] > r.a.t + QUACK / 2, 'after the quack');
    noLeak(r.a, r.nodes, r.secs);
  }
  assert.ok(peak(p2.nodes, leak(p2)[0]) > peak(p1.nodes, leak(p1)[0]), 'a louder leak');
  assert.equal(squeal(p1).length, 0);
  assert.equal(squeal(p2).length, 1, 'the valve goes in the last phase');
  assert.ok(oscillators(p2.nodes).some((x) => !x.frequency.calls.length && x.frequency.value === VALVE), 'squealing with a flutter');
});

test('her death is one enormous raspberry ending on a tiny squeak: lips flapping on sawtooths sagging from F2 to C2 through a buzzing band and one crush, and no hull groan', () => {
  const { a, nodes, secs } = roar({}, BOSS.bossDeath);
  assert.ok(secs > RASP && secs < RASP * 2, `${secs} s: the raspberry and a moment after`);
  noLeak(a, nodes, secs);
  assert.equal(nodes.filter((x) => x.kind === 'WaveShaper').length, 1);
  assert.equal(sweep(nodes, 'bandpass', 700, 420).length, 1, 'the buzz of the lips');
  assert.ok(oscillators(nodes).some((x) => x.type === 'square' && !x.frequency.calls.length && x.frequency.value === LIPS), 'the lips flap');
  const saws = played(nodes).filter((x) => x.type === 'sawtooth');
  assert.deepEqual(saws.map(glide), [[87.31, 65.41], [174.61, 130.81]], 'F2 sagging to C2, and its octave');
  const squeak = played(nodes).at(-1);
  assert.deepEqual([squeak.type, hz2(start(squeak))], ['square', 1396.91], 'the last sound: a squeak on F6');
  assert.ok(when(squeak) > a.t + RASP, 'once the raspberry has run out');
  assert.equal(nodes[nodes.indexOf(squeak) + 1].gain.calls[1][1], SQUEAK.peak, 'the knock-outs\' squeak');
  assert.ok(!played(nodes).some((x) => start(x) === 62 && x.frequency.calls[1][1] === 30), 'no hull groaning as it snaps');
});

// What a patch asks of the audio graph, hashed: every node's kind, type, values and automation, in order, and its length.
const digest = (patch, o, kit) => {
  const { a, nodes } = fakeVoice(kit);
  const secs = patch(a, o);
  const trace = JSON.stringify([secs, nodes.map((x) => [x.kind, x.type, x.frequency.value, x.frequency.calls, x.gain.value, x.gain.calls,
    x.detune.value, x.detune.calls, x.Q.value, x.Q.calls, x.curve?.[700] ?? null, x.stopAt])]);
  return createHash('sha256').update(trace).digest('hex').slice(0, 12);
};
// Taken before world 19 was added: phase 1, phase 2, phase 1 opening the trench, and the death, for each world. Re-taken 2026-12-01 when
// every envelope began at its floor rather than gain 1 (audio-kit.js env, a one-sample click): with that value put back, all 18 matched.
const BEFORE_WORLD_19 = {
  1: 'bdcba249b643 7d84fa1d3ac6 340673ca79d2 e5cd459bc4d9',
  2: '6c09ee2d729e 16f0c44206b4 056634c53808 14103a6bf931',
  3: 'ca811b68c2e4 6bdf5c992e86 aeb874e2ffb7 f87cec354bfb',
  4: '11dc61dfc8c9 62f4743d0d60 ad81ac6a5e0e b76b83cb423a',
  5: 'b4e1737ed342 95ef121e5206 a0e5206932a8 ffce6ada60e0',
  6: 'b1661cdcc034 606da4492ac2 4b00ba903e31 cb5afdbea640',
  7: '66dd163ccd8d 352b999b1ea6 f1007e18d562 25224a40676d',
  8: '19f6169f77ee 6c7dbf4e754d f04a00a82d72 f2d6bf908a44',
  9: 'e9c7028320dc 07e66aed21b5 dea46207269a 7596395c620f',
  10: 'fde20552485a 1245430f10af f7b74949e118 d352723e1a18',
  11: 'bc07d1b258c7 cf8cda626beb dbc9a74738ce f66803187520',
  12: '3b97b5429326 97fb73704165 abdf4769ddc0 10ba799977b7',
  13: 'f9035f2e23f2 8114fea36f28 d02f8b4651ce 08aeaed3d1a4',
  14: '703a5ab50e15 3fdd4418b023 34a3d3f65a98 9c9940102d20',
  15: 'c807880d3408 fdd0328d71cc 173e81c6cae9 2053504b4b03',
  16: 'ca82111a2315 610b04a129ca ea00456df64f edca92a38d1c',
  17: 'cf4df2e5cdef 09340001597d e4fcf8981fb7 7708398d64fc',
  18: 'c7154ae062f4 ab678936baba 6cdcaa7d5886 a8d59a6cbf7f',
};

test("every other world's roar and death are called call for call as they were before world 19", () => {
  const others = LOOKS.filter((l) => l.world < 19);
  assert.equal(others.length, Object.keys(BEFORE_WORLD_19).length);
  for (const look of others) {
    const kit = kitFor(look.music);
    const got = [digest(BOSS.phase, { phase: 1 }, kit), digest(BOSS.phase, { phase: 2 }, kit), digest(BOSS.phase, { phase: 1, open: true }, kit), digest(BOSS.bossDeath, {}, kit)];
    assert.equal(got.join(' '), BEFORE_WORLD_19[look.world], `w${look.world}`);
  }
});
