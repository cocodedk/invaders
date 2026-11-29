// The salt of Leg 3's land (world 22, the Mirror Flats): salt cracks, mirror pools that hold a little sky and small salt cones on pale salt, drawn into a strip as
// pencil or as colour (course-land-art.js calls it for a course whose land is LAND_FLATS; the salt itself is the strip's fill). As the moor's, a function of `at`
// and of the seed, never of a clock or dice: each piece lies whole inside its strip, rolled from the strip's own dice, in the band and before the land's end.
// Scenery is quieter than any target: on the sketch pencil lines only (no fill, ink no darker than the valley's scatter, no closed ring), and every piece is
// smaller than a ground target (GROUND_R); the colour lives on the painted twin, which a seed's burst lets through.
//   scatterFlats(seed, k, course) -> { pieces }   the strip's pieces, { x, y, kind } with kind 'crack', 'pool' or 'cone' (y down from the strip's top)
//   paintFlats(g, painted, k, seed, course, end)  draws them
import { W } from './sprites.js';
import { PAL } from './wander-kit.js';
import { landEnd } from './course-land-end.js';
import { STRIP_SPAN } from './course-land-valley.js';
import { SKETCH_INK, ink, scatterPieces } from './course-land-kit.js';
import { TAU } from '../core/math.js';

export const FLATS_TRIES = 40; // pieces tried on a strip: the ones in the band and before the end stay
export const FLATS_MARGIN = 40; // px one keeps from its strip's edges
export const CRACK_SHARE = 0.5; // the share of tries that are a crack network, POOL_SHARE a pool; the rest are cones
export const POOL_SHARE = 0.25;
export const CRACK_R = 34; // px: a crack network's reach from its centre
export const CRACK_ARMS = 4; // arms from its centre, each of CRACK_STEPS steps
export const CRACK_STEPS = 3;
export const POOL_RX = { min: 16, max: 30 }; // px: a pool's half width; it is flat, its height THIN of it
export const THIN = 0.35;
export const CONE_R = 14; // px: a cone's half width, and its height
export const GAP = 12; // px a piece keeps from the band's edge

const REACH = Math.max(CRACK_R, POOL_RX.max, CONE_R);

const flatOf = (r) => {
  const x = r();
  const y = r();
  const roll = r();
  const turn = r() * TAU; // a crack's first arm; a pool's wideness is its own roll
  return { x: x * W, y: FLATS_MARGIN + y * (STRIP_SPAN - 2 * FLATS_MARGIN), turn, kind: roll < CRACK_SHARE ? 'crack' : roll < CRACK_SHARE + POOL_SHARE ? 'pool' : 'cone', rx: POOL_RX.min + turn / TAU * (POOL_RX.max - POOL_RX.min) };
};

export const scatterFlats = (seed, k, course) => ({ pieces: scatterPieces({ seed: seed + 7, k, course, end: landEnd(course), tries: FLATS_TRIES, make: flatOf, fit: () => [REACH, REACH, GAP] }) });


// Every crack of a strip in one path: arms wander out from the centre, each step a little off the last.
function cracks(g, list, painted) {
  ink(g, painted, PAL.saltLine, SKETCH_INK.width);
  g.beginPath();
  for (const p of list) {
    for (let a = 0; a < CRACK_ARMS; a++) {
      let ang = p.turn + a * TAU / CRACK_ARMS;
      let x = p.x;
      let y = p.y;
      g.moveTo(x, y);
      for (let s = 0; s < CRACK_STEPS; s++) {
        ang += (s % 2 ? -0.5 : 0.5);
        x += Math.cos(ang) * CRACK_R / CRACK_STEPS;
        y += Math.sin(ang) * CRACK_R / CRACK_STEPS;
        g.lineTo(x, y);
      }
    }
  }
  g.stroke();
}

// A pool: on the sketch its lower lip and a ripple under it, open lines; in colour a pale oval with a stripe of sky across it.
function pools(g, list, painted) {
  if (painted) {
    g.fillStyle = PAL.pool;
    g.beginPath();
    for (const p of list) { g.moveTo(p.x + p.rx, p.y); g.ellipse(p.x, p.y, p.rx, p.rx * THIN, 0, 0, TAU); }
    g.fill();
    g.fillStyle = PAL.poolSky;
    for (const p of list) g.fillRect(p.x - p.rx * 0.5, p.y - p.rx * THIN * 0.3, p.rx, p.rx * THIN * 0.4);
    return;
  }
  ink(g, false);
  g.beginPath();
  for (const p of list) {
    g.moveTo(p.x + p.rx, p.y);
    g.ellipse(p.x, p.y, p.rx, p.rx * THIN, 0, 0, Math.PI);
    g.moveTo(p.x - p.rx * 0.5, p.y + p.rx * THIN * 0.4);
    g.lineTo(p.x + p.rx * 0.5, p.y + p.rx * THIN * 0.4);
  }
  g.stroke();
}

// A cone: two slanted sides meeting at a peak, and a short base line on the sketch; in colour the same, snowy inside.
function cones(g, list, painted) {
  g.beginPath();
  for (const p of list) {
    g.moveTo(p.x - CONE_R, p.y + CONE_R * 0.5);
    g.lineTo(p.x, p.y - CONE_R * 0.5);
    g.lineTo(p.x + CONE_R, p.y + CONE_R * 0.5);
    if (painted) g.closePath();
  }
  if (painted) { g.fillStyle = '#ffffff'; g.fill(); }
  ink(g, painted, PAL.saltLine, SKETCH_INK.width);
  g.stroke();
}

export function paintFlats(g, painted, k, seed, course) {
  const { pieces } = scatterFlats(seed, k, course);
  for (const [kind, draw] of [['crack', cracks], ['pool', pools], ['cone', cones]]) draw(g, pieces.filter((p) => p.kind === kind), painted);
}
