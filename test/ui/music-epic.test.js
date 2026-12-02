import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STYLES, SCALES, NOTES } from '../../src/ui/sound-data.js';
import { startLoop, fillLoop, stopLoop } from '../../src/ui/music.js';
import { SECTIONS, PHRASES, THEMES, BARS, PIECE_BARS, BEATS, PHRASE_BARS, OCTAVE, PEAK } from '../../src/ui/music-epic.js';
import { fakeAudio } from './audio-kit.js';
import w22 from '../../src/ui/looks/w22.js';

// Wanderlight's music (looks/w22.js, music-epic.js): a long organ piece that grows from a short, quiet dawn to three summits and a finale, the
// owner's "epic sound track ... long" (2026-12-01), then "more tempoish and longer" (2026-12-02). Never gloomy: a major key. Its loudness is matched offline (memory/music-loudness.md).
const MUSIC = w22.music;
const BEAT = 60 / MUSIC.bpm;
const START = 0.1; // music.js starts a loop this long after the clock
const MIN_MINUTES = 5.5; // "more tempoish and longer" (2026-12-02): faster and still longer than the 4.6 minutes before
const pitchClass = (hz) => (Math.round(12 * Math.log2(hz / 440)) + 69) % 12;
const startOf = (n) => n.frequency.calls[0]?.[2];
const firstHz = (n) => n.frequency.calls[0]?.[1];
const barStart = (bar) => START + bar * BEATS * BEAT;
const steers = (n) => [...n.out].some((g) => [...g.out].some((p) => !p.kind)); // an FM modulator or a vibrato: it moves another note's pitch
const settled = (n) => n.frequency.calls.at(-1)[1]; // where a note comes to rest (a kettle drum strikes a hair sharp)

// The piece from bar `from` for `bars` bars: every oscillator and noise source it started, and the loop.
function play(from, bars) {
  const nodes = fakeAudio();
  const c = startLoop(nodes, { music: MUSIC });
  c.step = from * BEATS;
  fillLoop(c, barStart(bars) - 0.01);
  const made = nodes.ctx.nodes.filter((n) => (n.kind === 'Oscillator' || n.kind === 'BufferSource') && !c.sources.includes(n)); // not the drone
  return { c, nodes, made, notes: made.filter((n) => n.kind === 'Oscillator' && startOf(n) >= START && !steers(n)) };
}
const endOf = (c, n) => { // where a note leaves the score: the dry bus or the echo
  let at = n;
  while (at && at !== c.a.dry && at !== c.a.out) at = [...at.out][0];
  return at;
};
const barsOf = (name) => BARS.map((b, i) => [b, i]).filter(([b]) => b.sec.name === name).map(([, i]) => i);

test("world 22 plays the score, not a loop, and it lasts minutes before it starts again from its dawn", () => {
  assert.equal(STYLES.road.music.score, 'epic');
  assert.equal(STYLES.road.music.drone, undefined, 'no drone: a fixed root could not follow the lift');
  assert.equal(PIECE_BARS, SECTIONS.reduce((n, s) => n + s.phrases.length * PHRASE_BARS, 0));
  assert.ok(PIECE_BARS * BEATS * BEAT >= MIN_MINUTES * 60, `${(PIECE_BARS * BEATS * BEAT / 60).toFixed(1)} minutes`);
  const { c } = play(PIECE_BARS - 1, 2);
  assert.equal(c.step, (PIECE_BARS + 1) * BEATS, 'it played on past its last bar');
  const again = play(PIECE_BARS, 1).notes.map(firstHz).toSorted();
  assert.deepEqual(again, play(0, 1).notes.map(firstHz).toSorted(), 'the bar after the last is the first bar again');
});

test('never gloomy: a major key, and every phrase begins and ends in it without a minor chord at home', () => {
  assert.equal(MUSIC.scale, 'major');
  assert.equal(SCALES.major[2], 4, 'a major third');
  assert.equal(PHRASES.home[0].r, 0, 'home is the major chord on the root');
  assert.equal(PHRASES.homeward.at(-1).r, 0, 'and the road comes home to it');
});

test('every theme fills its phrase, and every strong beat of it is a note of the chord under it', () => {
  for (const [name, tune] of Object.entries(THEMES)) {
    assert.equal(tune.reduce((n, [, beats]) => n + beats, 0), PHRASE_BARS * BEATS, name);
    let at = 0;
    const sounding = [];
    for (const [deg, beats] of tune) for (let k = 0; k < beats; k++) sounding[at++] = deg;
    PHRASES[name].forEach((ch, bar) => {
      for (const beat of [0, 2]) {
        const deg = sounding[bar * BEATS + beat];
        const tones = [ch.r, ch.r + 2, ch.r + 4].map((d) => d % OCTAVE);
        assert.ok(tones.includes(deg % OCTAVE), `${name}: bar ${bar + 1} beat ${beat + 1} plays degree ${deg} over the chord on ${ch.r}`);
      }
    });
  }
});

test('every note is on the scale: the home key, and the key a whole step up through the lifted sections', () => {
  for (const sec of SECTIONS) {
    const scale = SCALES.major.map((s) => (s + NOTES[MUSIC.root] + sec.lift) % 12);
    const { notes } = play(barsOf(sec.name)[0], sec.phrases.length * PHRASE_BARS);
    for (const n of notes) assert.ok(scale.includes(pitchClass(settled(n))), `${sec.name}: ${settled(n).toFixed(1)} Hz`);
  }
});

test('it grows: the dawn is the organ alone, the ostinato and the theme come in, the summits bring the timpani and the full organ', () => {
  const counts = SECTIONS.map((s) => play(barsOf(s.name)[0], PHRASE_BARS).notes.length);
  const at = (name) => counts[SECTIONS.findIndex((s) => s.name === name)];
  assert.ok(at('dawn') < at('ostinato') && at('ostinato') < at('theme') && at('theme') < at('rise') && at('rise') < at('summit'), counts.join());
  assert.ok(at('clearing') < at('summit'), 'it falls quiet after the first summit');
  assert.ok(at('finale') >= at('last summit'), 'and ends on its busiest bars: "music\'s ending must have great action"');
  assert.ok(SECTIONS.at(-1).rolls && SECTIONS.at(-1).timpani && SECTIONS.at(-1).drive === Math.max(...SECTIONS.map((s) => s.drive)), 'the finale rolls the timpani over the full beat');
  const first = SECTIONS[0];
  assert.ok(!first.arp && !first.theme && !first.drive && !first.timpani, 'the dawn is the organ, its pedal and the stars');
  assert.ok(SECTIONS.filter((s) => s.timpani).every((s) => s.stops === Math.max(...SECTIONS.map((x) => x.stops))), 'the summits draw every stop');
  const summits = SECTIONS.filter((s) => s.timpani && !s.rolls).map((s) => s.lift);
  assert.ok(summits.length === 3 && summits.every((l, i) => i === 0 || l > summits[i - 1]), `three summits, each a step over the last: ${summits}`);
  assert.ok(SECTIONS.every((s, i) => i === 0 || s.lift >= SECTIONS[i - 1].lift), 'the key only climbs');
});

test('every voice is a short-lived node: each source it starts is stopped, and the loop ends cleanly', () => {
  const [bar] = barsOf('summit');
  const { c, made } = play(bar, PHRASE_BARS * 2);
  assert.ok(made.length > 0);
  assert.ok(made.every((n) => n.stopAt !== null), 'every source stops');
  stopLoop(c);
});

test('the beat, the timpani and the swell play dry, past the echo; the organ and the theme ring through it', () => {
  const [bar] = barsOf('summit');
  const routes = () => {
    const { c, notes } = play(bar, 1);
    return { dry: notes.filter((n) => endOf(c, n) === c.a.dry).length, wet: notes.filter((n) => endOf(c, n) === c.a.out).length };
  };
  const sec = SECTIONS[BARS[bar].s];
  const { drive, timpani } = sec;
  assert.ok(routes().dry > 0 && routes().wet > 0, 'the drums dry, the rest through the echo');
  try {
    Object.assign(sec, { drive: 0, timpani: false });
    assert.equal(routes().dry, 0, 'with the drums out, nothing else goes dry');
  } finally {
    Object.assign(sec, { drive, timpani });
  }
  assert.ok(PEAK.timpani < 0.3 && PEAK.flute < 0.2, 'no voice louder than a loop\'s lead');
});

test('the finale ends on one big stroke, not two drums struck at once on the same note', () => {
  const { c, notes } = play(PIECE_BARS - 1, 1);
  const drums = notes.filter((n) => startOf(n) === START && endOf(c, n) === c.a.dry).map(firstHz);
  assert.ok(drums.length > 0);
  assert.equal(new Set(drums).size, drums.length, drums.join());
});
