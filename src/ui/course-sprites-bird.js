// World 22, Leg 7: the Thirty-Feather Bird's parts, drawn plain like the other Hush (course-sprites-phoenix.js): grey paper in a lit and a shaded half under a
// pencil outline, over a shadow cast to one side. The bird faces down the screen (+y), toward the glider, as the core lays it out (course-bird.js), and every
// part is painted on a BIRD_SIZE canvas about the place the core gives it, reaching out to meet its neighbours so the parts read as one bird: the body (a broad
// breast), the head (a neck up to the body, a hooked beak, the Hush's violet eyes), an inner wing (the arm and its coverts, out to the outer wing) and an outer
// wing (the hand), each in WING_STEPS frames from spread to lifted and painted for the right side (the view turns it over for the left), and the tail's knot.
// The flight feathers are not on these sprites: they are the thirty feathers, one sprite per kind of Hush (FEATHER_KINDS: kite paper, dragon scale, phoenix
// ember, mote and box-kite slate), which the view lays over the bird and takes away as the body loses hp. Baked once (cached).
import { path, circle, ellipse } from './aliens/kit.js';
import { outline, centred } from './course-creature-kit.js';
import { PAL, SHADOW_SOFT } from './wander-kit.js';

export const BIRD_SIZE = 200; // px, a part sprite's edge: every part lies within half of it of the middle
export const WING_STEPS = 3; // wing frames, from spread (0) to lifted (WING_STEPS - 1)
export const FEATHER_SIZE = 96; // px, a feather sprite's edge
export const FEATHER_LEN = 80; // px: a feather's length, quill to tip, painted along +x about the middle
const FEATHER_W = 13; // px: a feather's half width at its broadest
export const FEATHER_KINDS = ['kite', 'scale', 'ember', 'mote', 'slate']; // feather j is FEATHER_KINDS[j % FEATHER_KINDS.length]
const LIFT_RAISE = 18; // px a lifted wing's leading edge rises toward the tail (top-down, the wing seen edge-on)
const SHADOW_OFF = [6, 8]; // px: where a part's shadow falls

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

export const BEAK = [[-11, 36], [11, 36], [8, 52], [2, 66], [-3, 60], [-7, 50]]; // the hooked beak, below the head, its tip curling
export function paintHead(g) { // a neck from the body, the head, the beak and two violet eyes
  path(g, [[-24, -40], [24, -40], [20, 6], [-20, 6]]);
  outline(g, PAL.kiteShade, 2.2);
  shadow(g, () => circle(g, 0, 12, 30));
  circle(g, 0, 12, 30);
  outline(g, PAL.kite, 2.4);
  ellipse(g, 6, 16, 18, 22);
  g.fillStyle = PAL.kiteShade;
  g.fill();
  path(g, BEAK);
  outline(g, PAL.stone, 2);
  for (const s of [-1, 1]) {
    circle(g, s * 15, 18, 5);
    g.fillStyle = PAL.violet;
    g.fill();
  }
}

// A wing part, lifted by r px: `lead` its leading edge from the inner end out, `back` its trailing edge from the outer end in, and its coverts, a lit band
// over the leading edge whose back edge is a row of scallops round `xs` (radius sr) at `sy`. Its inner end is filled, never pencilled, so where the arm
// and the hand overlap they read as one wing.
function wing(g, lead, back, xs, sy, sr) {
  shadow(g, () => path(g, [...lead, ...back]));
  path(g, [...lead, ...back]);
  g.fillStyle = PAL.kiteShade;
  g.fill();
  path(g, [lead.at(-1), ...back], true);
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = 2.4;
  g.stroke();
  const scallops = () => { for (const x of xs.toReversed()) g.arc(x, sy, sr, 0, Math.PI, true); };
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

const lifted = (step) => (LIFT_RAISE * step) / (WING_STEPS - 1);
// The inner wing, lifted to frame `step`: the arm from the body's side out to the hand, its leading edge in front (+y).
export function paintInner(g, step) {
  const r = lifted(step);
  wing(g, [[-70, 26 - r], [0, 32 - r], [70, 24 - r]], [[70, -58], [-70, -62]], [-54, -27, 0, 27, 54], -14, 13.5);
}

// The outer wing, lifted to frame `step`: the hand, tapering from the arm to the wrist well out, its leading edge in front.
export function paintOuter(g, step) {
  const r = lifted(step);
  wing(g, [[-60, 24 - r], [20, 18 - r], [70, 2 - r / 2], [84, -14]], [[30, -44], [-60, -58]], [-46, -20, 6, 32], -14, 13);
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
export const paintFeather = (g, kind) => {
  MARKS[kind](g);
  path(g, [[-FEATHER_LEN / 2, 0], [FEATHER_LEN / 2, 0]], true);
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = 1.4;
  g.stroke();
};

const bake = centred(BIRD_SIZE);
export const bodySprite = () => bake('birdBody', paintBody);
export const headSprite = () => bake('birdHead', paintHead);
export const innerSprite = (step) => bake(`birdInner${step}`, (g) => paintInner(g, step));
export const outerSprite = (step) => bake(`birdOuter${step}`, (g) => paintOuter(g, step));
export const tailSprite = () => bake('birdTail', paintTail);
export const featherSprite = (kind) => centred(FEATHER_SIZE)(`birdFeather-${kind}`, (g) => paintFeather(g, kind));
