// Sound patches of World 22's trophies (the road style of sfx-road.js: soft, warm and bright, never gloomy).
//   curtain, thorns, motes, kites, coil   what each plays when caught (ON, by kind: powerOn in sfx-power.js)
//   curtainCut, coilCut   the break of a bullet the curtain or the coil stops (CUT_BY: sounds.js picks it by the cut's `by`)
//   rebirth   the phoenix's trophy spends itself: a whoosh of noise rising as the glider bursts into flame, under a bright chime climbing the scale
import { fm, hiss, tone, noteHz, TAIL_SECS } from './audio-kit.js';
import { CURTAIN_T, COIL_T } from '../core/kinds.js';

export const REBIRTH_BURST = { f0: 500, f1: 3600, q: 0.8, attack: 0.02, dur: 0.4, peak: 0.09 }; // the flame's rush, f0 -> f1 Hz
export const REBIRTH_CHIME = { degrees: [0, 4, 7, 11], octave: 5, gap: 0.06, dur: 0.5, peak: 0.08, ratio: 2, index: 0.5 }; // the notes climb, one a gap after the last

function rebirth(a) {
  hiss(a, { type: 'bandpass', ...REBIRTH_BURST });
  REBIRTH_CHIME.degrees.forEach((deg, i) => fm(a, { t: a.t + i * REBIRTH_CHIME.gap, f0: noteHz(a.kit, deg, REBIRTH_CHIME.octave), ratio: REBIRTH_CHIME.ratio, index: REBIRTH_CHIME.index, dur: REBIRTH_CHIME.dur, peak: REBIRTH_CHIME.peak, cut: 6000 }));
  return (REBIRTH_CHIME.degrees.length - 1) * REBIRTH_CHIME.gap + REBIRTH_CHIME.dur + TAIL_SECS;
}

// Caught: each in the scale, soft and bright. degrees climb the scale from octave; `kind` picks the voice.
export const CAUGHT = {
  curtain: { degrees: [0, 2, 4], octave: 4, gap: 0.08, dur: 0.5, peak: 0.07, wave: 'triangle', sweep: { f0: 300, f1: 1400, dur: 0.3, peak: 0.06 } }, // a cloth drawn across: a soft swish under a rising wash of notes
  thorns: { degrees: [0, 3, 5, 7], octave: 5, gap: 0.04, dur: 0.14, peak: 0.08, wave: 'square', cut: 3200 }, // brambles snapping: short bright plucks climbing
  motes: { degrees: [4, 7, 9, 11, 14], octave: 5, gap: 0.05, dur: 0.18, peak: 0.06, ratio: 3.51, index: 0.6 }, // a scatter of glass pips
  kites: { degrees: [0, 4, 7], octave: 5, gap: 0.09, dur: 0.3, peak: 0.07, wave: 'triangle', glide: { f0: 500, f1: 1100, dur: 0.35, peak: 0.05 } }, // a string tightening and a lift
  coil: { degrees: [0, 2, 4, 7, 4, 2], octave: 4, gap: 0.06, dur: 0.22, peak: 0.07, ratio: 2, index: 0.5 }, // a body winding round: notes up and back down the scale
  rebirth: { degrees: [0, 4, 7], octave: 4, gap: 0.1, dur: 0.6, peak: 0.06, ratio: 2, index: 0.4 }, // a warm low chord rising: the flame is held, not yet spent (the burst is `rebirth` below)
};
const caught = (a, o) => o.degrees.forEach((deg, i) => (o.ratio
  ? fm(a, { t: a.t + i * o.gap, f0: noteHz(a.kit, deg, o.octave), ratio: o.ratio, index: o.index, dur: o.dur, peak: o.peak, cut: 7000 })
  : tone(a, { type: o.wave, t: a.t + i * o.gap, f0: noteHz(a.kit, deg, o.octave), dur: o.dur, peak: o.peak, cut: o.cut ?? 4000 })));
export const TROPHY_ON = {
  curtain(a) { hiss(a, { type: 'bandpass', q: 0.8, attack: 0.05, ...CAUGHT.curtain.sweep }); caught(a, CAUGHT.curtain); },
  thorns(a) { caught(a, CAUGHT.thorns); },
  motes(a) { caught(a, CAUGHT.motes); },
  kites(a) { tone(a, { type: 'triangle', ...CAUGHT.kites.glide }); caught(a, CAUGHT.kites); },
  coil(a) { caught(a, CAUGHT.coil); },
  rebirth(a) { caught(a, CAUGHT.rebirth); },
};

// A bullet the curtain breaks: a cloth's soft thud. One the coil breaks: a bright paper snap.
export const CURTAIN_CUT = { f0: 420, f1: 180, dur: 0.14, peak: 0.07 }; // Hz, falling
export const COIL_CUT = { f0: 5200, f1: 2400, q: 1, dur: 0.05, peak: 0.08 }; // Hz, the snap's band
function curtainCut(a) { tone(a, { type: 'triangle', ...CURTAIN_CUT, cut: 1800 }); return CURTAIN_CUT.dur + 0.05; }
function coilCut(a) { hiss(a, { type: 'bandpass', ...COIL_CUT }); return COIL_CUT.dur + 0.05; }
export const CUT_BY = { [CURTAIN_T]: 'curtainCut', [COIL_T]: 'coilCut' }; // the cut event's `by` -> its sound

export const TROPHY = {
  sounds: { rebirth, curtainCut, coilCut },
  gaps: { rebirth: 0.5, curtainCut: 0.08, coilCut: 0.08 }, // seconds audio.js thins each by
};
