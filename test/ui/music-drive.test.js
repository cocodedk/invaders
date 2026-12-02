import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drive, STEPS, GROUPS, KICKS, SNARES, FALL, KICK, TOM, SNARE } from '../../src/ui/music-drive.js';
import { fakeAudio } from './audio-kit.js';

// The rotational beat under Wanderlight's score (music-drive.js): the owner's "rotational beat which give exitement" (2026-12-01).
const LEN = 0.5; // s a beat
const BASS = 73.4;
const ROOT = 146.8;
const tomHz = (d) => ROOT * 2 ** (d / 7); // a stand-in scale: what matters is which degree each stroke asks for
const BAR = GROUPS.reduce((n, g) => n + g, 0);
const sixteenth = (t) => Math.round(t / (LEN / STEPS));
const startStep = (n) => sixteenth(n.frequency.calls[0][2]);

// One bar at `level`: the kicks, the toms (with their pan) and the snares, each with its sixteenth.
function bar(level) {
  const { ctx } = fakeAudio();
  const out = ctx.createGain();
  const a = { ctx, t: 0, out, noise: {} };
  for (let beat = 0; beat < BAR / STEPS; beat++) drive(a, beat * LEN, LEN, beat, level, BASS, tomHz);
  const osc = ctx.nodes.filter((n) => n.kind === 'Oscillator');
  const toms = osc.filter((n) => [...n.out][0] && [...[...n.out][0].out][0]?.kind === 'StereoPanner');
  const kicks = osc.filter((n) => n.frequency.calls[0][1] === BASS * KICK.from);
  const snares = ctx.nodes.filter((n) => n.kind === 'BiquadFilter' && n.frequency.calls[0]?.[1] === SNARE.hz);
  return {
    kicks: kicks.map(startStep),
    toms: toms.map((n) => ({ s: startStep(n), hz: n.frequency.calls.at(-1)[1], pan: [...[...n.out][0].out][0].pan.value })),
    snares: snares.map((n) => sixteenth(n.frequency.calls[0][2])),
  };
}

test('from level 1 a kick tuned to the bass plays 3-3-2: sixteenths 0, 6 and 12 of every bar', () => {
  for (const level of [1, 2, 3]) assert.deepEqual(bar(level).kicks, KICKS, `level ${level}`);
  assert.deepEqual(KICKS.map((s, i) => (KICKS[i + 1] ?? BAR) - s), [6, 6, 4], 'three eighths, three eighths, two');
});

test('level 1 is the kick and the shaker alone; level 2 adds a tom on each group and the snare on two and four', () => {
  assert.equal(bar(1).toms.length, 0);
  assert.deepEqual(bar(1).snares, []);
  const starts = GROUPS.map((_, g) => GROUPS.slice(0, g).reduce((n, x) => n + x, 0));
  assert.deepEqual(bar(2).toms.map((t) => t.s), starts, 'a tom on the first sixteenth of every group: 3, 3, 3, 3, 2, 2');
  assert.deepEqual(bar(2).snares, SNARES);
});

test('level 3 rolls the toms on every sixteenth, each group falling from the chord\'s octave through its fifth to its root', () => {
  const { toms } = bar(3);
  assert.equal(toms.length, BAR);
  let s = 0;
  for (const n of GROUPS) {
    const fall = toms.slice(s, s + n).map((t) => t.hz);
    assert.deepEqual(fall, FALL.slice(0, n).map(tomHz), `the group from sixteenth ${s}`);
    s += n;
  }
  assert.ok(TOM.soft < 1, 'accented as each group starts');
});

test('the toms circle the stereo field once a bar: left and right of centre, back to the middle on the bar', () => {
  const pans = bar(3).toms.map((t) => t.pan);
  assert.equal(pans[0], 0);
  assert.ok(Math.max(...pans) > 0.5 && Math.min(...pans) < -0.5, pans.map((p) => p.toFixed(2)).join());
});

const hits = (level) => { const b = bar(level); return b.kicks.length + b.toms.length + b.snares.length; };
test('more hits at each level', () => {
  assert.ok(hits(1) < hits(2) && hits(2) < hits(3));
});
