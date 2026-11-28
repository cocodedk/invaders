// Sound patches of the Harbour of Bells (world 22, Leg 5; the road style of sfx-road.js: soft and plain).
//   dragonCall    a loop calls a dragon: a low harbour bell, two strokes a gap apart, each ringing out
//   dragonBreath  a dragon breathes: a heavy paper hiss, noise only, its filter falling as the breath leaves
//   craneClang    a crane's bell clangs at the end of its swing: an iron bell, two tones beating, ringing long
//   dragonFold    a dragon folds: paper crumpling, a run of short bandpassed rustles, each lower than the last
import { fm, hiss, noteHz } from './audio-kit.js';

export const CHIME = { degrees: [0, 4], bells: 2, octave: 4, gap: 0.16, dur: 0.9, peak: 0.09, ratio: 2.76, index: 0.7 }; // the strokes climb the scale, one degree each
export const HISS = { f0: 2600, f1: 700, q: 0.7, dur: 0.45, attack: 0.05, peak: 0.1 }; // the hiss's filter falls f0 -> f1 Hz
export const CLANG = { degree: 0, octave: 3, ratio: 1.41, index: 1.4, dur: 1.4, peak: 0.1, tick: 0.03 }; // the iron bell: a low FM bell, an inharmonic ratio, and the tick of the strike
export const CRUMPLE = { beats: [0, 0.05, 0.11, 0.16, 0.24, 0.31], f0: 3800, drop: 0.82, dur: 0.07, peak: 0.08, q: 1.4, tail: 0.1 }; // when each rustle starts (s), the first's centre (Hz), each next's fraction of it
export const HARBOUR_GAP = { dragonCall: 0.3, dragonBreath: 0.35, craneClang: 0.4, dragonFold: 0.5 }; // seconds audio.js thins each by

function dragonCall(a) {
  for (let i = 0; i < CHIME.bells; i++) {
    fm(a, { t: a.t + i * CHIME.gap, f0: noteHz(a.kit, CHIME.degrees[i], CHIME.octave), ratio: CHIME.ratio, index: CHIME.index, dur: CHIME.dur, peak: CHIME.peak, cut: 5000 });
  }
  return (CHIME.bells - 1) * CHIME.gap + CHIME.dur + 0.1;
}

function dragonBreath(a) {
  hiss(a, { type: 'bandpass', f0: HISS.f0, f1: HISS.f1, q: HISS.q, attack: HISS.attack, dur: HISS.dur, peak: HISS.peak });
  return HISS.dur + 0.1;
}

function craneClang(a) {
  fm(a, { f0: noteHz(a.kit, CLANG.degree, CLANG.octave), ratio: CLANG.ratio, index: CLANG.index, dur: CLANG.dur, peak: CLANG.peak, cut: 4000 });
  hiss(a, { type: 'highpass', f0: 3000, dur: CLANG.tick, peak: CLANG.peak });
  return CLANG.dur + 0.1;
}

function dragonFold(a) {
  CRUMPLE.beats.forEach((d, i) => hiss(a, { t: a.t + d, type: 'bandpass', f0: CRUMPLE.f0 * CRUMPLE.drop ** i, q: CRUMPLE.q, dur: CRUMPLE.dur, peak: CRUMPLE.peak }));
  return CRUMPLE.beats.at(-1) + CRUMPLE.dur + CRUMPLE.tail;
}

export const HARBOUR = { dragonCall, dragonBreath, craneClang, dragonFold };
