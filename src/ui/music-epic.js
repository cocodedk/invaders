// Wanderlight's music (world 22): not a phrase looped but a long piece, a pipe organ's hymn to the road home, PIECE_BARS bars of 4/4 (about
// six minutes at the look's tempo) that ends on its loudest, busiest bars and starts again from its short, quiet dawn. The owner, 2026-12-01: "now I
// want an epic sound track ... for the world 22. long", then "music's ending must have great action", then (2026-12-02) "it could be more tempoish
// and longer". Original music in that manner: an organ, a rocking ostinato, a broad theme over a rolling beat, three builds to three summits, each
// a whole step over the last (lifts 0, 2, 4), and a finale with the timpani rolling into every bar and a last big stroke. Major throughout, never gloomy (music-not-gloomy).
//   PHRASES   four bars of chords each, a chord being a triad on a scale degree of the look's key over a bass degree
//   THEMES    each phrase's tune: [degree, beats] notes, 16 beats a phrase, a chord tone on every strong beat
//   SECTIONS  the piece in order: its phrases and what plays (organ stops, ostinato notes a beat, theme voice, the beat's level, timpani, a swell
//             into the next section, stars, timpani rolls into every bar, a lift in semitones, a level)
//   SCORES    { epic: (c, t) -> beat length }: music.js calls it once a beat with the loop (c.step the beats played) and the beat's time
import { noteHz, semis } from './audio-kit.js';
import { organ, pluck, flute, reed, timpani, swell, star, FULL } from './music-organ.js';
import { drive } from './music-drive.js';

export const BEATS = 4; // a bar
export const PHRASE_BARS = 4;
export const OCTAVE = 7; // degrees to the octave of a seven-note scale
export const OCT = { chord: 3, bass: 2, drum: 3, tom: 2, arp: 4, theme: 4, star: 5 }; // the octave each part plays in (degree 0 = the root)
export const PEAK = { organ: 0.02, pedal: 0.6, pluck: 0.05, flute: 0.07, reed: 0.045, timpani: 0.26, hit: 0.34, swell: 0.07, star: 0.025 };
export const ARP = [0, 4, 7, 4, 9, 4, 7, 4]; // the ostinato: degrees over the chord's root, rocking up through the chord and back
export const ROLL = 4; // timpani strokes on the last beat of a summit's phrase, a sixteenth apart, growing

const chord = (r, b) => ({ r, b });
export const PHRASES = {
  home: [chord(0, 0), chord(4, -1), chord(5, -2), chord(3, -4)], // I, V over its third, vi, IV
  wide: [chord(1, -6), chord(3, -4), chord(0, -5), chord(4, -3)], // ii, IV, I over its third, V
  rise: [chord(3, -4), chord(4, -3), chord(2, -5), chord(5, -2)], // IV, V, iii, vi
  homeward: [chord(3, -4), chord(4, -3), chord(0, 0), chord(0, 0)], // IV, V, then home, held
};
export const THEMES = {
  home: [[4, 2], [2, 1], [4, 1], [6, 3], [4, 1], [5, 2], [7, 2], [7, 4]],
  wide: [[8, 3], [5, 1], [7, 2], [5, 2], [4, 2], [2, 1], [4, 1], [6, 4]],
  rise: [[10, 3], [9, 1], [8, 2], [11, 2], [9, 3], [8, 1], [7, 2], [5, 2]],
  homeward: [[10, 2], [7, 2], [8, 2], [6, 2], [7, 8]],
};

const S = (name, phrases, layers = {}) => ({ name, phrases, stops: 1, arp: 0, theme: null, drive: 0, timpani: false, rolls: false, swell: false, stars: false, lift: 0, level: 1, ...layers });
export const SECTIONS = [
  S('dawn', ['home'], { level: 0.8, stars: true }),
  S('ostinato', ['home', 'wide'], { level: 0.85, arp: 2, drive: 1 }),
  S('theme', ['home', 'wide'], { level: 0.75, stops: 2, arp: 2, theme: 'flute', drive: 2 }),
  S('theme again', ['home', 'wide'], { stops: 2, arp: 2, theme: 'reed', drive: 2 }),
  S('drive', ['wide', 'rise'], { stops: 2, arp: 4, theme: 'reed', drive: 3 }),
  S('rise', ['rise', 'rise'], { stops: 3, arp: 4, theme: 'reed', drive: 3, swell: true }),
  S('summit', ['home', 'wide', 'rise', 'homeward'], { stops: FULL, arp: 4, theme: 'full', drive: 3, timpani: true }),
  S('clearing', ['wide', 'home'], { level: 0.8, arp: 2, drive: 1, stars: true }),
  S('theme high', ['home', 'wide'], { stops: 2, arp: 2, theme: 'flute', drive: 2, lift: 2 }),
  S('theme high again', ['home', 'wide'], { stops: 2, arp: 4, theme: 'reed', drive: 3, lift: 2 }),
  S('rise again', ['rise', 'rise'], { stops: 3, arp: 4, theme: 'flute', drive: 3, swell: true, lift: 2 }),
  S('second summit', ['home', 'wide', 'rise', 'homeward'], { stops: FULL, arp: 4, theme: 'full', drive: 3, timpani: true, lift: 2 }),
  S('breath', ['wide', 'home'], { level: 0.85, arp: 2, drive: 2, stars: true, lift: 2 }),
  S('climb', ['rise', 'rise'], { stops: 3, arp: 4, theme: 'reed', drive: 3, swell: true, lift: 4 }),
  S('last summit', ['home', 'wide', 'rise', 'homeward'], { stops: FULL, arp: 4, theme: 'full', drive: 3, timpani: true, lift: 4 }),
  S('finale', ['rise', 'homeward'], { stops: FULL, arp: 4, theme: 'full', drive: 3, timpani: true, rolls: true, lift: 4 }),
];

// Every bar of the piece: its section, its phrase, the chord and where it stands.
export const BARS = SECTIONS.flatMap((sec, s) => sec.phrases.flatMap((name, p) => PHRASES[name].map((ch, i) => ({
  sec, s, name, chord: ch, inPhrase: i, inSection: p * PHRASE_BARS + i, first: p === 0 && i === 0, last: p === sec.phrases.length - 1 && i === PHRASE_BARS - 1,
}))));
export const PIECE_BARS = BARS.length;

// Each theme as notes with their start beat in the phrase.
const NOTES = Object.fromEntries(Object.entries(THEMES).map(([name, tune]) => {
  let at = 0;
  return [name, tune.map(([deg, beats]) => ({ deg, beats, at: (at += beats) - beats }))];
}));

const dry = (a) => ({ ...a, out: a.dry ?? a.out });
const struck = (sec, at) => sec.timpani && (at.first || (sec.rolls && at.last)); // a big stroke opens the bar: a summit's first, the finale's last
const tri = (r) => [r, r + 2, r + 4];

function bar(a, t, len, at, hz) { // beat one: the organ holds the bar's chord over the pedal, and the stars come out
  const { sec, chord: ch } = at;
  const secs = len * BEATS;
  const voices = sec.stops >= 2 ? [...tri(ch.r), ch.r + OCTAVE] : tri(ch.r);
  for (const d of voices) organ(a, t, hz(d, OCT.chord), secs, PEAK.organ * sec.level, sec.stops);
  organ(a, t, hz(ch.b, OCT.bass), secs, PEAK.organ * PEAK.pedal * sec.level, Math.min(sec.stops + 1, FULL - 1)); // no 16' under the pedal
  if (sec.stars && at.inPhrase % 2) star(a, t + len * 2, hz(ch.r + 4, OCT.star), PEAK.star * sec.level); // on the chord's fifth, every second bar
  if (sec.swell && at.last) swell(dry(a), t, secs, PEAK.swell);
  if (struck(sec, at)) timpani(dry(a), t, hz(ch.b, OCT.drum), PEAK.hit);
  if (sec.rolls && at.inSection === sec.phrases.length * PHRASE_BARS - 2) swell(dry(a), t, secs, PEAK.swell); // its crash lands on that stroke
}

function beatAt(a, t, len, at, beat, hz) {
  const { sec, chord: ch } = at;
  if (beat === 0) bar(a, t, len, at, hz);
  const inPhrase = at.inPhrase * BEATS + beat;
  for (const n of NOTES[at.name]) if (n.at === inPhrase && sec.theme) themeNote(a, t, len * n.beats, hz, n.deg, sec);
  const base = ch.r > 3 ? ch.r - OCTAVE : ch.r; // the ostinato stays in one register through the progression
  for (let k = 0; k < sec.arp; k++) pluck(a, t + (k * len) / sec.arp, hz(base + ARP[(beat * sec.arp + k) % ARP.length], OCT.arp), PEAK.pluck * sec.level);
  const low = hz(ch.b, OCT.drum);
  if (sec.drive) drive(dry(a), t, len, beat, sec.drive, hz(ch.b, OCT.bass), (d) => hz(ch.r + d, OCT.tom));
  if (sec.timpani && beat % 2 === 0 && !(struck(sec, at) && beat === 0)) timpani(dry(a), t, low, PEAK.timpani * (beat === 0 ? 1 : 0.75));
  if (sec.timpani && beat === BEATS - 1 && (sec.rolls || at.inPhrase === PHRASE_BARS - 1)) {
    for (let k = 0; k < ROLL; k++) timpani(dry(a), t + (k * len) / ROLL, low, PEAK.timpani * (0.4 + (0.6 * k) / ROLL));
  }
}

function themeNote(a, t, secs, hz, deg, sec) {
  const f = hz(deg, OCT.theme);
  if (sec.theme === 'flute') flute(a, t, f, secs, PEAK.flute * sec.level);
  else if (sec.theme === 'reed') reed(a, t, f, secs, PEAK.reed * sec.level);
  else { // the summits: the reed, the flute on the same note and the organ under both
    reed(a, t, f, secs, PEAK.reed);
    flute(a, t, f, secs, PEAK.flute);
    organ(a, t, f, secs, PEAK.organ, 2);
  }
}

export const SCORES = {
  epic(c, t) {
    const len = 60 / c.kit.bpm;
    const p = c.step % (PIECE_BARS * BEATS);
    const at = BARS[Math.floor(p / BEATS)];
    const hz = (deg, oct) => noteHz(c.kit, deg, oct) * semis(at.sec.lift);
    beatAt(c.a, t, len, at, p % BEATS, hz);
    c.step += 1;
    return len;
  },
};
