// Your line (world 22, Leg 2 on) as the view draws it: the ink in course.line (core/course-line.js), a dark graphite stroke that fades as it ages.
//   Each run's path is stroked three times, widest first: turquoise (LINE_WIDTH + TEAL_EDGES * LINE_EDGE), gold (+ GOLD_EDGES * LINE_EDGE), graphite on top, all at the run's alpha.
//   drawCourseLine(ctx, course)   each segment is stroked at alpha 1 - t / LINE_LIFE, rounded to the middle of one of LINE_ALPHA_STEPS steps. The ink is
//                                 oldest first, so the steps come in runs: one path and one stroke style for each run, never a state change for
//                                 each segment (there are LINE_SEGS of them at most). Nothing here is drawn from a
//                                 clock: the age is the segment's own.
import { rgba } from './sprites.js';
import { lineLife } from '../core/course-line.js';
import { PAL } from './wander-kit.js';
import { star } from './sprites.js';
import { WET_SECS } from '../core/course-run.js';
import { TAU } from '../core/math.js';

export const LINE_ALPHA_STEPS = 6; // the fade is drawn in this many alphas, a path each at most
export const LINE_WIDTH = 5; // px
export const LINE_EDGE = 1.5; // px: the gold ribbon edge shows this much each side of the graphite, the turquoise twice that
const GOLD_EDGES = 2; // the gold ribbon edge is this many LINE_EDGEs each side of the graphite
const TEAL_EDGES = 4; // and the turquoise this many
export const LINE_COLOUR = '#34302c'; // graphite, darker than the pencil of the ground (PAL.pencil) so it reads over the land

export const SPARKLE_EVERY = 6; // with the lasso, a star sits on one segment in this many
export const SPARKLE_SIZE = 22; // px radius of a star at its fullest
const SPARKLE_TWINKLE = 9; // rad a second the stars swell and shrink, each from its own age and place
const SPARKLE_FLOOR = 0.35; // the least a star swells to, of SPARKLE_SIZE
export const SPARKLE_DIM = 0.3; // the stars' alpha while the lasso recharges (course.lassoCool > 0)
const SPARKLE_COLOUR = '#e08a00'; // deep amber: pale stars vanish on the parchment, so they are drawn in this, over it

export const RUN_COLOURS = [PAL.heather, PAL.gorse]; // watercolour, Leg 4's heather purple then gorse yellow, taken in turn by a segment's place in its run (s.n)
export const WET_STEPS = 6; // the wash fades in this many alphas
export const WET_EDGE = 3; // px: the wash is this much wider than the graphite
export const BEAD_R = 9; // px: the bright bead on the newest wet segment
export const BEAD_COLOUR = '#fffbe8';

// Each ribbon layer's stroke style and width for each alpha step (widest first), and the wash's style for each colour and wet step: built once, never in a frame.
const alphaOf = (k) => 1 - (k + 0.5) / LINE_ALPHA_STEPS;
const INK_STROKES = Array.from({ length: LINE_ALPHA_STEPS }, (_, k) => [[PAL.teal, TEAL_EDGES], [PAL.gold, GOLD_EDGES], [LINE_COLOUR, 0]].map(([colour, edges]) => ({ style: rgba(colour, alphaOf(k)), width: LINE_WIDTH + edges * LINE_EDGE })));
const WASH_STYLES = RUN_COLOURS.flatMap((colour) => Array.from({ length: WET_STEPS }, (_, k) => rgba(colour, 1 - (k + 0.5) / WET_STEPS)));
const WASH_GROUPS = WASH_STYLES.map(() => []); // the wet segments by colour, then alpha step: the same arrays every frame, emptied first

const stepOf = (s, life) => Math.min(LINE_ALPHA_STEPS - 1, Math.floor((Math.max(0, s.t) / life) * LINE_ALPHA_STEPS));

// The glitter: a cached star on every SPARKLE_EVERY-th segment, drawn source-over (additive light does not show on cream), its swell from the segment's own age (no clock), its alpha the ink's.
function sparkle(ctx, line, life, cool) {
  const sprite = star(SPARKLE_COLOUR);
  for (let i = 0; i < line.length; i += SPARKLE_EVERY) {
    const s = line[i];
    const swell = SPARKLE_FLOOR + (1 - SPARKLE_FLOOR) * (0.5 + 0.5 * Math.sin(s.t * SPARKLE_TWINKLE + i));
    const fade = Math.max(0, 1 - s.t / life);
    const r = SPARKLE_SIZE * swell;
    ctx.globalAlpha = fade * (cool > 0 ? SPARKLE_DIM : 1);
    ctx.drawImage(sprite, (s.x1 + s.x2) / 2 - r, (s.y1 + s.y2) / 2 - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }
}

// The brush: each wet segment (w under WET_SECS) is washed over its ink in watercolour, its alpha fading to the ink over WET_SECS. One path for each colour
// and alpha step; a bright bead rides the segment that turned wet last, the front of the colour.
function wash(ctx, line) {
  for (const group of WASH_GROUPS) group.length = 0;
  let head = null;
  for (const s of line) {
    if (!(s.w < WET_SECS)) continue;
    WASH_GROUPS[(s.n % RUN_COLOURS.length) * WET_STEPS + Math.min(WET_STEPS - 1, Math.floor((s.w / WET_SECS) * WET_STEPS))].push(s);
    if (!head || s.w < head.w) head = s;
  }
  if (!head) return;
  ctx.lineWidth = LINE_WIDTH + WET_EDGE;
  WASH_GROUPS.forEach((group, g) => {
    if (group.length === 0) return;
    ctx.beginPath();
    for (const s of group) {
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
    }
    ctx.strokeStyle = WASH_STYLES[g];
    ctx.stroke();
  });
  ctx.fillStyle = BEAD_COLOUR;
  ctx.beginPath();
  ctx.arc((head.x1 + head.x2) / 2, (head.y1 + head.y2) / 2, BEAD_R, 0, TAU);
  ctx.fill();
}

export function drawCourseLine(ctx, course) {
  const { line } = course;
  if (line.length === 0) return;
  const life = lineLife(course);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const stroke = (k) => { // the ribbon, widest first
    for (const { style, width } of INK_STROKES[k]) {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  };
  let step = -1; // the alpha step of the path being laid
  let end = null; // where it has got to, the previous segment's far end
  for (const s of line) {
    const k = stepOf(s, life);
    if (k !== step) {
      if (step >= 0) stroke(step);
      ctx.beginPath();
      step = k;
      end = null;
    }
    if (end === null || end.x2 !== s.x1 || end.y2 !== s.y1) ctx.moveTo(s.x1, s.y1); // the ink is one stroke while it is whole; a bitten line has a gap
    ctx.lineTo(s.x2, s.y2);
    end = s;
  }
  stroke(step);
  wash(ctx, line);
  if (course.abilities.includes('lasso')) sparkle(ctx, line, life, course.lassoCool);
  ctx.restore();
}
