// Sound patches of World 22's four guns (the road style of sfx-road.js: soft, warm and bright, never gloomy).
//   ON.chain / ricochet / boomerang / drones   each gun switches on with its own gesture (sfx-power.js powerOn)
//   chain                                      the chain lightning jumps: a crackle and a chirp up, a step higher for each jump
import { tone, hiss, fm, noteHz, TAIL_SECS } from './audio-kit.js';

export const CRACKLE = { f0: 6000, f1: 2500, dur: 0.07, peak: 0.12 }; // the zap's noise
export const CHIRP = { f0: 400, f1: 2400, dur: 0.09, peak: 0.05, cut: 4000 }; // and its sawtooth, rising
export const PINGS = { degrees: [0, 2, 4], octave: 5, gaps: [0, 0.12, 0.2], dur: 0.18, peak: 0.07, ratio: 3, index: 0.6, cut: 7000 }; // the ricochet: bounces quickening up the scale
export const SWISH = { out: { f0: 500, f1: 2600 }, back: { f0: 2600, f1: 600 }, q: 1.1, attack: 0.05, dur: 0.22, peak: 0.08 }; // the boomerang flying out and back
export const KNOCK = { degree: 0, octave: 3, dur: 0.12, peak: 0.12 }; // and caught: a wooden knock
export const ZAPS = { gap: 0.1, lift: 1.5, note: { degree: 7, octave: 5, at: 0.2, dur: 0.2, peak: 0.07 } }; // the chain switching on: two zaps, the second higher, and a bright note
export const JUMP = { lift: 0.1, most: 4, gap: 0.08 }; // a chain's zap: a tenth higher for each jump, up to four; s between two
export const BLIPS = { degrees: [0, 4], octave: 5, gap: 0.09, rounds: 3, dur: 0.06, peak: 0.05, cut: 3000 }; // the drones: a pair of blips, round and round

const swish = (a, t, { f0, f1 }) => hiss(a, { t, type: 'bandpass', f0, f1, q: SWISH.q, attack: SWISH.attack, dur: SWISH.dur, peak: SWISH.peak });

function zap(a, t, lift = 1) {
  hiss(a, { t, type: 'highpass', f0: CRACKLE.f0, f1: CRACKLE.f1, dur: CRACKLE.dur, peak: CRACKLE.peak });
  tone(a, { type: 'sawtooth', t, f0: CHIRP.f0 * lift, f1: CHIRP.f1 * lift, dur: CHIRP.dur, peak: CHIRP.peak, cut: CHIRP.cut });
}

export const GUNS_ON = {
  chain(a) { // two zaps and a bright note
    zap(a, a.t);
    zap(a, a.t + ZAPS.gap, ZAPS.lift);
    const { degree, octave, at, dur, peak } = ZAPS.note;
    tone(a, { t: a.t + at, f0: noteHz(a.kit, degree, octave), dur, peak });
  },
  ricochet(a) {
    PINGS.degrees.forEach((d, i) => fm(a, { t: a.t + PINGS.gaps[i], f0: noteHz(a.kit, d, PINGS.octave), ratio: PINGS.ratio, index: PINGS.index, dur: PINGS.dur, peak: PINGS.peak, cut: PINGS.cut }));
  },
  boomerang(a) {
    swish(a, a.t, SWISH.out);
    swish(a, a.t + SWISH.dur, SWISH.back);
    tone(a, { type: 'triangle', t: a.t + 2 * SWISH.dur, f0: noteHz(a.kit, KNOCK.degree, KNOCK.octave), dur: KNOCK.dur, peak: KNOCK.peak });
  },
  drones(a) {
    for (let r = 0; r < BLIPS.rounds; r++) {
      BLIPS.degrees.forEach((d, i) => tone(a, { type: 'square', t: a.t + (r * BLIPS.degrees.length + i) * BLIPS.gap, f0: noteHz(a.kit, d, BLIPS.octave), dur: BLIPS.dur, peak: BLIPS.peak, cut: BLIPS.cut }));
    }
  },
};

function chain(a, o) {
  zap(a, a.t, 1 + JUMP.lift * Math.min(o.n ?? 1, JUMP.most));
  return CRACKLE.dur + CHIRP.dur + TAIL_SECS;
}

export const GUNS_SFX = { sounds: { chain }, gaps: { chain: JUMP.gap } };
