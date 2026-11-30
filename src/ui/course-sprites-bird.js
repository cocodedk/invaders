// World 22, Leg 7: the Thirty-Feather Bird's parts, drawn plain like the other Hush (course-sprites-phoenix.js): grey paper in a lit and a shaded half under a
// pencil outline, over a shadow cast to one side. The bird faces down the screen (+y), toward the glider, as the core lays it out (course-bird.js), and every
// part is painted on a BIRD_SIZE canvas about the place the core gives it: the body (a broad breast), the head (a neck up to the body, a hooked beak, the
// Hush's violet eyes), the tail's knot, and each wing in WING_PARTS stretches, one a wing part (BIRD_WING_DX apart), painted for the right side (the view turns
// them over for the left). A stretch is the arm's covert paper between its neighbours, overlapping them unpencilled so the stretches read as one wing that
// tapers from the shoulder to the wrist (WRIST), where the primaries take over, in WING_STEPS frames from spread to lifted; a torn stretch is the bare
// bone and rags the view draws where a middle part is broken. The flight feathers are the thirty feathers, one sprite per kind of Hush (FEATHER_KINDS: kite
// paper, dragon scale, phoenix ember, mote and box-kite slate), and a fallen one leaves a bare pencil quill. Baked once (cached).
import { path, circle, ellipse } from './aliens/kit.js';
import { outline, centred } from './course-creature-kit.js';
import { PAL, SHADOW_SOFT } from './wander-kit.js';
import { BIRD_WING_DX, BIRD_WINGS } from '../core/course-bird.js';
import { ALIEN_R } from '../core/kinds.js';

export const BIRD_SIZE = 200; // px, a part sprite's edge: every part lies within half of it of the middle
export const WING_STEPS = 3; // wing frames, from spread (0) to lifted (WING_STEPS - 1)
export const WING_PARTS = BIRD_WINGS / 2; // stretches a wing
export const FEATHER_SIZE = 96; // px, a feather sprite's edge
export const FEATHER_LEN = 80; // px: a feather's length, quill to tip, painted along +x about the middle
const FEATHER_W = 11; // px: a feather's half width at its broadest
export const FEATHER_KINDS = ['kite', 'scale', 'ember', 'mote', 'slate']; // feather j is FEATHER_KINDS[j % FEATHER_KINDS.length]
const LIFT_RAISE = 18; // px a lifted wing's leading edge rises toward the tail (top-down, the wing seen edge-on)
const SHADOW_OFF = [6, 8]; // px: where a part's shadow falls
export const WRIST = WING_PARTS * BIRD_WING_DX - 2 * ALIEN_R + 12; // px from the body's middle to where the hand's paper ends: past it the primaries splay, out to within ALIEN_R of the outermost disc
const SHOULDER = 24; // px from the body's middle where the wing's paper starts, under the breast
const OVERLAP = 12; // px a stretch reaches past halfway to its neighbour
const WING = { lead: [36, 0], back: [-44, -22] }; // px: the leading and the trailing edge's y at the shoulder and at the wrist: the wing tapers and sweeps back
const along = ([a, b], X) => a + ((b - a) * (X - SHOULDER)) / (WRIST - SHOULDER); // an edge's y at X px out
export const leadY = (X) => along(WING.lead, X);
export const backY = (X) => along(WING.back, X);

const shadow = (g, draw) => { // the part's outline again, offset and soft, under it
  g.save();
  g.translate(...SHADOW_OFF);
  draw();
  g.fillStyle = SHADOW_SOFT;
  g.fill();
  g.restore();
};

export function paintBody(g) { // the breast: a broad oval with its shaded lower half and a ruff of scallops where the neck leaves it
  shadow(g, () => ellipse(g, 0, 0, 52, 62));
  ellipse(g, 0, 0, 52, 62);
  outline(g, PAL.kite, 2.6);
  ellipse(g, 14, 6, 34, 50);
  g.fillStyle = PAL.kiteShade;
  g.fill();
  for (let k = -2; k <= 2; k++) {
    path(g, [[k * 15 - 9, 40], [k * 15, 56], [k * 15 + 9, 40]]);
    outline(g, PAL.kite, 1.6);
  }
}

const BEAK = [[-11, 24], [11, 24], [8, 40], [2, 54], [-3, 48], [-7, 38]]; // the hooked beak, below the head, its tip curling
export function paintHead(g) { // a neck from the body, the head, the beak and two violet eyes
  path(g, [[-24, -52], [24, -52], [20, -6], [-20, -6]]);
  outline(g, PAL.kiteShade, 2.2);
  shadow(g, () => circle(g, 0, 0, 30));
  circle(g, 0, 0, 30);
  outline(g, PAL.kite, 2.4);
  ellipse(g, 6, 4, 18, 22);
  g.fillStyle = PAL.kiteShade;
  g.fill();
  path(g, BEAK);
  outline(g, PAL.stone, 2);
  for (const s of [-1, 1]) {
    circle(g, s * 15, 6, 5);
    g.fillStyle = PAL.violet;
    g.fill();
  }
}

// The k-th stretch of a wing (1 the arm by the shoulder, WING_PARTS the hand), lifted to frame `step`, about its part (k BIRD_WING_DX out): grey paper with
// its trailing edge pencilled, a lit band of scalloped coverts and the bone along its leading edge. Its ends are filled, never pencilled.
export function paintStretch(g, k, step) {
  const px = k * BIRD_WING_DX;
  const r = (LIFT_RAISE * step) / (WING_STEPS - 1);
  const [x0, x1] = [k === 1 ? SHOULDER : px - BIRD_WING_DX / 2 - OVERLAP, k === WING_PARTS ? WRIST : px + BIRD_WING_DX / 2 + OVERLAP];
  const end = k === WING_PARTS ? 14 : 0; // the hand rounds off into its tip
  const lead = [[x0, leadY(x0) - r], [x1 - end, leadY(x1) - r * 0.6]].map(([x, y]) => [x - px, y]);
  const back = [...(end ? [[x1, (leadY(x1) + backY(x1)) / 2]] : []), [x1 - end / 2, backY(x1)], [x0, backY(x0)]].map(([x, y]) => [x - px, y]);
  shadow(g, () => path(g, [...lead, ...back]));
  path(g, [...lead, ...back]);
  g.fillStyle = PAL.kiteShade;
  g.fill();
  path(g, [lead.at(-1), ...back.slice(0, -1)], true);
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = 2.4;
  g.stroke();
  const xs = Array.from({ length: 4 }, (_, j) => x0 + ((j + 0.5) * (x1 - end - x0)) / 4 - px);
  const scallops = () => { for (const x of xs.toReversed()) g.arc(x, backY(x + px) + 16, 11, 0, Math.PI, true); };
  path(g, lead, true);
  scallops();
  g.closePath();
  g.fillStyle = PAL.kite;
  g.fill();
  g.beginPath();
  scallops(); // pencilled alone, so the band's ends leave no seam
  g.lineWidth = 1.6;
  g.stroke();
  path(g, lead, true);
  g.strokeStyle = PAL.tail;
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.stroke();
}

// A torn stretch: its part broken, the bone runs on to the stretches beyond it with rags of paper hanging from it.
export function paintTorn(g, k) {
  const px = k * BIRD_WING_DX;
  const [x0, x1] = [px - BIRD_WING_DX / 2 - OVERLAP, px + BIRD_WING_DX / 2 + OVERLAP];
  const rags = Array.from({ length: 7 }, (_, j) => { const x = x0 + ((x1 - x0) * j) / 6; return [x - px, leadY(x) - (j % 2 ? 26 : 10)]; });
  path(g, [[x0 - px, leadY(x0)], [x1 - px, leadY(x1)], ...rags.toReversed()]);
  outline(g, PAL.kiteShade, 1.6);
  path(g, [[x0 - px, leadY(x0)], [x1 - px, leadY(x1)]], true);
  g.strokeStyle = PAL.tail;
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.stroke();
}

export function paintTail(g) { // the rump's knot, from the body's back edge, where the tail feathers fan from
  shadow(g, () => ellipse(g, 0, 16, 30, 26));
  ellipse(g, 0, 16, 30, 26);
  outline(g, PAL.kiteShade, 2.2);
}

// One feather of a kind along +x: a vane about a quill, its colour and its mark the Hush it came from.
function vane(g, fill) {
  const h = FEATHER_LEN / 2;
  path(g, [[-h, -3], [-h * 0.5, -FEATHER_W], [h * 0.6, -FEATHER_W], [h, -FEATHER_W * 0.35], [h * 0.9, FEATHER_W * 0.5], [h * 0.5, FEATHER_W * 0.85], [-h * 0.5, FEATHER_W * 0.85], [-h, 3]]); // a broad vane, its tip rounded
  outline(g, fill, 1.8);
}
const MARKS = {
  kite: (g) => { vane(g, PAL.kite); path(g, [[-20, -9], [20, 0], [-20, 9]]); g.fillStyle = PAL.kiteShade; g.fill(); }, // the kites' lit and shaded paper
  scale: (g) => { vane(g, PAL.kiteShade); for (const x of [-18, -2, 14]) { circle(g, x, 0, 7); outline(g, PAL.kite, 1.4); } }, // the dragons' scales
  ember: (g) => { vane(g, PAL.kiteShade); ellipse(g, 26, 0, 14, 7); g.fillStyle = PAL.vermilion; g.fill(); circle(g, 28, 0, 3.5); g.fillStyle = PAL.gold; g.fill(); }, // a phoenix's fire tip
  mote: (g) => { vane(g, PAL.lid); for (const [x, y] of [[-16, -3], [-2, 4], [12, -2], [24, 2]]) { circle(g, x, y, 3); g.fillStyle = PAL.tail; g.fill(); } }, // the motes' grey specks
  slate: (g) => { vane(g, PAL.stone); g.fillStyle = PAL.stoneDark; g.fillRect(-4, -9, 8, 18); }, // a box kite's slate cells and the band between them
};
const shaft = (g) => {
  path(g, [[-FEATHER_LEN / 2, 0], [FEATHER_LEN / 2, 0]], true);
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = 1.4;
  g.stroke();
};
export const paintFeather = (g, kind) => {
  MARKS[kind](g);
  shaft(g);
};
export function paintQuill(g) { // a fallen feather's bare quill, a few barbs left at its root
  shaft(g);
  path(g, [[-FEATHER_LEN / 2, -5], [-FEATHER_LEN / 4, 0], [-FEATHER_LEN / 2, 5]], true);
  g.stroke();
}

const bake = centred(BIRD_SIZE);
export const bodySprite = () => bake('birdBody', paintBody);
export const headSprite = () => bake('birdHead', paintHead);
export const stretchSprite = (k, step) => bake(`birdStretch${k}-${step}`, (g) => paintStretch(g, k, step));
export const tornSprite = (k) => bake(`birdTorn${k}`, (g) => paintTorn(g, k));
export const tailSprite = () => bake('birdTail', paintTail);
const bakeFeather = centred(FEATHER_SIZE);
export const featherSprite = (kind) => bakeFeather(`birdFeather-${kind}`, (g) => paintFeather(g, kind));
export const quillSprite = () => bakeFeather('birdQuill', paintQuill);
