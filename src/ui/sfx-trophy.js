// Sound patches of World 22's trophies (the road style of sfx-road.js: soft, warm and bright, never gloomy).
//   rebirth   the phoenix's trophy spends itself: a whoosh of noise rising as the glider bursts into flame, under a bright chime climbing the scale
import { fm, hiss, noteHz } from './audio-kit.js';

export const REBIRTH_BURST = { f0: 500, f1: 3600, q: 0.8, attack: 0.02, dur: 0.4, peak: 0.09 }; // the flame's rush, f0 -> f1 Hz
export const REBIRTH_CHIME = { degrees: [0, 4, 7, 11], octave: 5, gap: 0.06, dur: 0.5, peak: 0.08, ratio: 2, index: 0.5 }; // the notes climb, one a gap after the last
export const TROPHY_GAP = { rebirth: 0.5 }; // seconds audio.js thins each by

function rebirth(a) {
  hiss(a, { type: 'bandpass', ...REBIRTH_BURST });
  REBIRTH_CHIME.degrees.forEach((deg, i) => fm(a, { t: a.t + i * REBIRTH_CHIME.gap, f0: noteHz(a.kit, deg, REBIRTH_CHIME.octave), ratio: REBIRTH_CHIME.ratio, index: REBIRTH_CHIME.index, dur: REBIRTH_CHIME.dur, peak: REBIRTH_CHIME.peak, cut: 6000 }));
  return (REBIRTH_CHIME.degrees.length - 1) * REBIRTH_CHIME.gap + REBIRTH_CHIME.dur + 0.1;
}

export const TROPHY = { rebirth };
