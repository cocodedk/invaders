// The rotational beat under Wanderlight's score (music-epic.js), played a beat at a time into the dry bus, past the echo, so every hit lands
// once. The owner, 2026-12-01: "lacks beat, like a rotational beat which give exitement". A bar is sixteen sixteenths cut 3, 3, 3, 3, 2, 2
// (GROUPS): the figure rolls round against the beat and lands on the next bar.
//   level 1  a kick tuned to the bass on the 3-3-2 (KICKS) and a soft shaker on every eighth
//   level 2  and a tom on the first sixteenth of every group, and a snare on two and four
//   level 3  and the toms roll on every sixteenth: each group falls from the chord's octave through its fifth to its root (a group of two
//            stops on the fifth), accented as it starts
// The toms circle the stereo field once a bar. drive(a, t, len, beat, level, bass, tom): bass the kick's note (Hz), tom(degrees over the
// chord's root) a tom's.
import { tone, hiss } from './audio-kit.js';

export const STEPS = 4; // sixteenths a beat
export const GROUPS = [3, 3, 3, 3, 2, 2]; // sixteenths, a bar
export const KICKS = [0, 6, 12]; // sixteenths: 3-3-2 in eighths
export const SNARES = [4, 12]; // two and four
export const FALL = [7, 4, 0]; // degrees over the chord's root a group falls through
export const KICK = { from: 3, dur: 0.28, peak: 0.24, click: 0.05, clickHz: 2200, clickDur: 0.01 }; // from: how far above its note it starts
export const TOM = { from: 1.25, dur: 0.22, peak: 0.13, soft: 0.55, thud: 0.3, thudHz: 900, thudDur: 0.03 }; // soft: an unaccented stroke
export const SNARE = { hz: 1900, q: 0.9, dur: 0.14, peak: 0.22 };
export const SHAKER = { hz: 7000, dur: 0.035, peak: 0.05 };
export const PAN = 0.7; // how far round the field the toms swing

const BAR = GROUPS.reduce((n, g) => n + g, 0);
const PLACE = GROUPS.flatMap((n) => Array.from({ length: n }, (_, i) => i)); // each sixteenth's place in its group

function kick(a, t, f) {
  tone(a, { t, f0: f * KICK.from, f1: f, dur: KICK.dur, peak: KICK.peak });
  hiss(a, { t, type: 'lowpass', f0: KICK.clickHz, dur: KICK.clickDur, peak: KICK.click });
}

function tom(a, t, f, peak, pan) {
  const p = a.ctx.createStereoPanner();
  p.pan.value = pan;
  p.connect(a.out);
  tone(a, { t, f0: f * TOM.from, f1: f, dur: TOM.dur, peak, dest: p });
  hiss(a, { t, type: 'bandpass', f0: TOM.thudHz, dur: TOM.thudDur, peak: peak * TOM.thud, dest: p });
}

export function drive(a, t, len, beat, level, bass, tomHz) {
  for (let k = 0; k < STEPS; k++) {
    const s = beat * STEPS + k;
    const at = t + (k * len) / STEPS;
    if (KICKS.includes(s)) kick(a, at, bass);
    if (s % 2 === 0) hiss(a, { t: at, type: 'highpass', f0: SHAKER.hz, dur: SHAKER.dur, peak: SHAKER.peak });
    if (level < 2) continue;
    if (SNARES.includes(s)) hiss(a, { t: at, type: 'bandpass', f0: SNARE.hz, q: SNARE.q, dur: SNARE.dur, peak: SNARE.peak });
    const place = PLACE[s];
    if (level >= 3 || place === 0) tom(a, at, tomHz(FALL[place]), TOM.peak * (place === 0 ? 1 : TOM.soft), PAN * Math.sin((2 * Math.PI * s) / BAR));
  }
}
