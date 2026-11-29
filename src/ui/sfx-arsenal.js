// Sound patches of World 22's arsenal (the road style of sfx-road.js: soft, warm and bright, never gloomy).
//   stealthOn / stealthOff  a shimmer of noise, its band sinking as the light fades from view and lifting as it comes back
//   lockOn                  a short bright tick for each target the sweep marks, one step higher each time (the event's n)
//   missileLaunch           a quick whoosh of noise, its band rising, the missile leaving
//   superReady              the meter fills: a bright chime climbing the scale
//   sonicArc                a round, ringing bell that drops a little as the wave leaves (one for each arc)
//   flameBurn               a soft puff of noise, a band lifting and falling, one for each beat of a lit flame (flame.js FLAME_BEAT)
//   superOn                 the super begins: a low tone dropping under a chord of bells
import { fm, hiss, noteHz, tone, TAIL_SECS } from './audio-kit.js';

export const STEALTH_IN = { f0: 4200, f1: 900, q: 1.2, attack: 0.05, dur: 0.45, peak: 0.07 }; // the shimmer's band sinks f0 -> f1 Hz
export const STEALTH_OUT = { f0: 900, f1: 4200, q: 1.2, attack: 0.03, dur: 0.3, peak: 0.07 }; // and lifts
export const LOCK = { degree: 4, step: 1, octave: 5, dur: 0.12, peak: 0.07, ratio: 3, index: 0.4, steps: 5 }; // the tick's note: degree + n * step, n capped at steps
export const LAUNCH = { f0: 700, f1: 3200, q: 0.9, attack: 0.02, dur: 0.28, peak: 0.08 };
export const READY = { degrees: [0, 2, 4, 7, 9], octave: 5, gap: 0.07, dur: 0.6, peak: 0.08, ratio: 2, index: 0.5 };
export const ON = { degrees: [0, 4, 7], octave: 4, dur: 0.9, peak: 0.07, ratio: 2, index: 0.6, drop: { f0: 260, f1: 70, dur: 0.35, peak: 0.12 } };
export const SONIC_BELL = { degree: 0, octave: 4, ratio: 1.5, index: 1.2, dur: 0.3, peak: 0.1, drop: { f0: 900, f1: 380, dur: 0.18, peak: 0.07 } };
export const FLAME_PUFF = { f0: 500, f1: 1500, q: 0.7, attack: 0.03, dur: 0.2, peak: 0.07 };

const stealthOn = (a) => {
  hiss(a, { type: 'bandpass', ...STEALTH_IN });
  return STEALTH_IN.dur + TAIL_SECS;
};
const stealthOff = (a) => {
  hiss(a, { type: 'bandpass', ...STEALTH_OUT });
  return STEALTH_OUT.dur + TAIL_SECS;
};

function lockOn(a, o) {
  const n = Math.min(o.n ?? 0, LOCK.steps);
  fm(a, { t: a.t, f0: noteHz(a.kit, LOCK.degree + n * LOCK.step, LOCK.octave), ratio: LOCK.ratio, index: LOCK.index, dur: LOCK.dur, peak: LOCK.peak, cut: 6000 });
  return LOCK.dur + TAIL_SECS;
}

function missileLaunch(a) {
  hiss(a, { type: 'bandpass', ...LAUNCH });
  return LAUNCH.dur + TAIL_SECS;
}

function superReady(a) {
  READY.degrees.forEach((deg, i) => fm(a, { t: a.t + i * READY.gap, f0: noteHz(a.kit, deg, READY.octave), ratio: READY.ratio, index: READY.index, dur: READY.dur, peak: READY.peak, cut: 6000 }));
  return (READY.degrees.length - 1) * READY.gap + READY.dur + TAIL_SECS;
}

function superOn(a) {
  const k = a.kit.pitch;
  tone(a, { f0: ON.drop.f0 * k, f1: ON.drop.f1 * k, dur: ON.drop.dur, peak: ON.drop.peak });
  for (const deg of ON.degrees) fm(a, { t: a.t, f0: noteHz(a.kit, deg, ON.octave), ratio: ON.ratio, index: ON.index, dur: ON.dur, peak: ON.peak, cut: 6000 });
  return Math.max(ON.dur, ON.drop.dur) + TAIL_SECS;
}

function sonicArc(a) {
  const k = a.kit.pitch;
  fm(a, { t: a.t, f0: noteHz(a.kit, SONIC_BELL.degree, SONIC_BELL.octave), ratio: SONIC_BELL.ratio, index: SONIC_BELL.index, dur: SONIC_BELL.dur, peak: SONIC_BELL.peak, cut: 5000 });
  tone(a, { f0: SONIC_BELL.drop.f0 * k, f1: SONIC_BELL.drop.f1 * k, dur: SONIC_BELL.drop.dur, peak: SONIC_BELL.drop.peak });
  return SONIC_BELL.dur + TAIL_SECS;
}

function flameBurn(a) {
  hiss(a, { type: 'bandpass', ...FLAME_PUFF });
  return FLAME_PUFF.dur + TAIL_SECS;
}

export const ARSENAL = {
  sounds: { sonicArc, flameBurn, stealthOn, stealthOff, lockOn, missileLaunch, superReady, superOn },
  gaps: { sonicArc: 0.12, flameBurn: 0.1, stealthOn: 0.3, stealthOff: 0.3, lockOn: 0.08, missileLaunch: 0.1, superReady: 0.5, superOn: 0.5 }, // seconds audio.js thins each by
};
