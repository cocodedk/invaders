// Sound patches of the Harbour of Bells (world 22, Leg 5; the road style of sfx-road.js: soft and plain).
//   dragonCall    a loop calls a dragon: a low harbour bell, two strokes a gap apart, each ringing out
//   dragonBreath  a dragon breathes: a heavy paper hiss, noise only, its filter falling as the breath leaves
import { fm, hiss, noteHz } from './audio-kit.js';

export const CHIME = { degrees: [0, 4], bells: 2, octave: 4, gap: 0.16, dur: 0.9, peak: 0.09, ratio: 2.76, index: 0.7 }; // the strokes climb the scale, one degree each
export const HISS = { f0: 2600, f1: 700, q: 0.7, dur: 0.45, attack: 0.05, peak: 0.1 }; // the hiss's filter falls f0 -> f1 Hz
export const HARBOUR_GAP = { dragonCall: 0.3, dragonBreath: 0.35 }; // seconds audio.js thins each by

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

export const HARBOUR = { dragonCall, dragonBreath };
