// The voices of Wanderlight's score (music-epic.js), each a few short-lived nodes from audio-kit.js that stop a moment after the note ends.
//   organ(a, t, f, secs, peak, stops)  a pipe organ's note held secs: the 8' rank, then the 4' and the 2' as more stops are drawn, and the
//                                      16' under them for the full organ (stops = FULL). All octaves, so every pipe sounds a note of the key
//   pluck(a, t, f, peak)               the ostinato's note: a sine, struck and ringing out
//   flute(a, t, f, secs, peak)         the theme on a flute stop: a sine and a faint octave swelling in, with a slow vibrato
//   reed(a, t, f, secs, peak)          the theme on a reed stop: a triangle swelling in and closing its lowpass as it sounds
//   timpani(a, t, f, peak)             a kettle drum tuned to f: a low sine on the note, and the felt's thud
//   swell(a, t, secs, peak)            noise rising through an opening lowpass for secs, then a cymbal dying away: into a summit
//   star(a, t, f, peak)                a high, soft chime on a whole ratio: a star coming out
// The owner found the first cut "very sharp" (2026-12-01): the voices are kept round (no sawtooth, no bright octave over the tune, a quiet
// 2', a soft cymbal) and in tune (no drum falling onto its note from above, no inharmonic bell).
import { tone, hiss, fm, wobble } from './audio-kit.js';

export const RANKS = [[1, 1], [2, 0.4], [4, 0.08], [0.5, 0.5]]; // [pitch multiple, level]: the 8', 4', 2' and 16' ranks, in the order drawn
export const FULL = RANKS.length; // stops drawn for the full organ
export const ORGAN = { attack: 0.16, release: 0.45 }; // s: a pipe speaks a little late and stops soon after the key is let go
export const PLUCK = { dur: 0.6 };
export const FLUTE = { attack: 0.12, release: 0.35, octave: 0.06, vibrato: 4.8, depth: 0.003 }; // vibrato Hz, its depth a share of f
export const REED = { attack: 0.1, release: 0.3, cut: 1500, cut1: 800 };
export const TIMPANI = { dur: 1.3, thud: 0.4, thudHz: 320, thudDur: 0.07 };
export const SWELL = { f0: 300, f1: 4500, tail: 0.5, crash: 0.3, crashHz: 4000, crashDur: 1.8 };
export const STAR = { ratio: 2, index: 0.5, dur: 2.6, cut: 3500 }; // a whole ratio: a chime that stays in tune

export function organ(a, t, f, secs, peak, stops) {
  const hold = Math.max(0, secs - ORGAN.attack);
  const rank = (mult, level) => tone(a, { t, f0: f * mult, attack: ORGAN.attack, hold, dur: ORGAN.release, peak: peak * level });
  for (const [mult, level] of RANKS.slice(0, stops)) rank(mult, level);
}

export function pluck(a, t, f, peak) {
  tone(a, { t, f0: f, dur: PLUCK.dur, peak });
}

export function flute(a, t, f, secs, peak) {
  const hold = Math.max(0, secs - FLUTE.attack);
  const pipe = tone(a, { t, f0: f, attack: FLUTE.attack, hold, dur: FLUTE.release, peak });
  wobble(a, pipe.frequency, FLUTE.vibrato, f * FLUTE.depth, t, secs + FLUTE.release);
  tone(a, { t, f0: f * 2, attack: FLUTE.attack, hold, dur: FLUTE.release, peak: peak * FLUTE.octave });
}

export function reed(a, t, f, secs, peak) {
  const hold = Math.max(0, secs - REED.attack);
  tone(a, { t, type: 'triangle', f0: f, attack: REED.attack, hold, dur: REED.release, peak, cut: REED.cut, cut1: REED.cut1 });
}

export function timpani(a, t, f, peak) {
  tone(a, { t, f0: f, dur: TIMPANI.dur, peak });
  hiss(a, { t, type: 'lowpass', f0: TIMPANI.thudHz, dur: TIMPANI.thudDur, peak: peak * TIMPANI.thud });
}

export function swell(a, t, secs, peak) {
  hiss(a, { t, type: 'lowpass', f0: SWELL.f0, f1: SWELL.f1, attack: secs, dur: SWELL.tail, peak });
  hiss(a, { t: t + secs, type: 'highpass', f0: SWELL.crashHz, dur: SWELL.crashDur, peak: peak * SWELL.crash });
}

export function star(a, t, f, peak) {
  fm(a, { t, f0: f, ratio: STAR.ratio, index: STAR.index, dur: STAR.dur, peak, cut: STAR.cut });
}
