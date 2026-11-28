// Sound patches of the Kite Highlands (world 22, Leg 4; the road style of sfx-road.js: soft and plain).
//   runBurst  a wet run leaves its mark: a brush stroke, a soft tone falling in pitch with a wash of noise
//   brushCut  wet ink cuts a kite's string: a short high snap
//   gustIn    a gust lane arrives: a soft breath of noise, rising and fading
import { tone, hiss } from './audio-kit.js';

export const STROKE = { f0: 900, f1: 260, dur: 0.22, peak: 0.07, wash: 0.05, cut: 2400 }; // the stroke falls f0 -> f1 Hz
export const SNAP = { f0: 3400, f1: 1600, dur: 0.07, peak: 0.08, tick: 0.12, tail: 0.1 }; // the string's snap and the tick of it
export const BREATH = { f0: 400, f1: 1100, attack: 0.35, dur: 0.7, peak: 0.12, q: 0.9 }; // the breath's filter opens f0 -> f1 Hz
export const HIGHLANDS_GAP = { runBurst: 0.08, brushCut: 0.07, gustIn: 0.4 }; // seconds audio.js thins each by

function runBurst(a) {
  tone(a, { f0: STROKE.f0, f1: STROKE.f1, dur: STROKE.dur, peak: STROKE.peak, cut: STROKE.cut });
  hiss(a, { type: 'bandpass', f0: STROKE.f0, f1: STROKE.f1, q: 0.8, dur: STROKE.dur, peak: STROKE.wash });
  return STROKE.dur + 0.1;
}

function brushCut(a) {
  tone(a, { type: 'triangle', f0: SNAP.f0, f1: SNAP.f1, dur: SNAP.dur, peak: SNAP.peak });
  hiss(a, { type: 'highpass', f0: 6000, dur: 0.02, peak: SNAP.tick });
  return SNAP.dur + SNAP.tail;
}

function gustIn(a) {
  hiss(a, { type: 'bandpass', f0: BREATH.f0, f1: BREATH.f1, q: BREATH.q, attack: BREATH.attack, dur: BREATH.dur, peak: BREATH.peak });
  return BREATH.attack + BREATH.dur + 0.1;
}

export const HIGHLANDS = { runBurst, brushCut, gustIn };
