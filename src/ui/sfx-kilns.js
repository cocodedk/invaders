// Sound patches of the Kiln Downs (world 22, Leg 6; the road style of sfx-road.js: soft and warm).
//   kindle       a heap is kindled: a bright chime climbing the scale, one degree a stroke, each ringing out
//   phoenixFold  a phoenix folds: one soft whoosh of noise, its band sweeping up as the bird gutters into ash
import { fm, hiss, noteHz } from './audio-kit.js';

export const KINDLE = { degrees: [0, 2, 4, 7], octave: 4, gap: 0.08, dur: 0.7, peak: 0.08, ratio: 2, index: 0.5 };
export const FOLD = { f0: 500, f1: 2400, q: 0.8, attack: 0.08, dur: 0.6, peak: 0.1 }; // the whoosh's filter rises f0 -> f1 Hz
export const KILNS_GAP = { kindle: 0.25, phoenixFold: 0.5 }; // seconds audio.js thins each by

function kindle(a) {
  KINDLE.degrees.forEach((deg, i) => fm(a, { t: a.t + i * KINDLE.gap, f0: noteHz(a.kit, deg, KINDLE.octave), ratio: KINDLE.ratio, index: KINDLE.index, dur: KINDLE.dur, peak: KINDLE.peak, cut: 6000 }));
  return (KINDLE.degrees.length - 1) * KINDLE.gap + KINDLE.dur + 0.1;
}

function phoenixFold(a) {
  hiss(a, { type: 'bandpass', f0: FOLD.f0, f1: FOLD.f1, q: FOLD.q, attack: FOLD.attack, dur: FOLD.dur, peak: FOLD.peak });
  return FOLD.dur + 0.1;
}

export const KILNS = { kindle, phoenixFold };
