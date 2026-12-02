// World 22, Leg 7: the Thirty-Feather Bird's body, head and tail (course-sprites-bird.js has the wings and the feathers and bakes them all). Grey paper
// under a pencil outline like the other Hush, but the last of them and the fiercest (the owner asked for it smarter, nicer and meaner, 2026-12-02):
// seen from above, its back is armoured in pointed scale feathers with a row of dark spines down it, its talons reach forward beside the head, and the
// head is a raptor's, heavy dark brows slanting down to a long hooked beak, narrow violet slit eyes under them, and a crest of plumes swept back over the
// body, the middle ones marked with the Hush's violet eye. The bird faces down the screen (+y), toward the glider; light falls from the upper left.
import { path, circle, ellipse, sym } from './aliens/kit.js';
import { outline } from './course-creature-kit.js';
import { PAL, SHADOW_SOFT } from './wander-kit.js';

const SHADOW_OFF = [6, 8]; // px: where a part's shadow falls
export const EYE = { dx: 15, dy: 4 }; // px from the head's middle to each eye (the view's glow sits there too)
const CALM_EYE = { r: 6.5, pupil: 3, glint: 1.5 }; // px: the freed bird's round eye, its pupil and its glint

export const shadow = (g, draw) => { // the part's outline again, offset and soft, under it
  g.save();
  g.translate(...SHADOW_OFF);
  draw();
  g.fillStyle = SHADOW_SOFT;
  g.fill();
  g.restore();
};

const SHADE_BOX = 90; // px: the shading's box, past any shape it shades and inside the part's canvas
const shadeRight = (g, draw, from = 0) => { // the shaded half of a filled shape: its part right of x = from
  g.save();
  draw();
  g.clip();
  g.fillStyle = PAL.kiteShade;
  g.fillRect(from, -SHADE_BOX, SHADE_BOX - from, 2 * SHADE_BOX);
  g.restore();
};

const BACK = sym([[0, -64], [24, -58], [42, -38], [52, -6], [50, 24], [38, 48], [18, 60], [0, 62]]); // the back, broadest at the shoulders
const SCALE_ROWS = [42, 26, 10, -6, -22, -38]; // px: the rows of scale feathers, front to back
const SPINES = [44, 28, 12, -4, -20, -36]; // px: the dark spines down the middle

function talon(g, s) { // a foot reaching forward beside the head: the shank, three toes spread and a hooked claw on each
  const ankle = [s * 40, 66];
  const toes = [[s * 32, 86], [s * 43, 90], [s * 54, 82]];
  g.lineCap = 'round';
  g.strokeStyle = PAL.stone;
  path(g, [[s * 30, 44], ankle], true);
  g.lineWidth = 7;
  g.stroke();
  g.lineWidth = 4.5;
  for (const toe of toes) {
    path(g, [ankle, toe], true);
    g.stroke();
  }
  g.strokeStyle = PAL.stoneDark;
  g.lineWidth = 3;
  for (const [x, y] of toes) { // each claw hooks in toward the middle
    path(g, [[x, y], [x - s * 3, y + 6], [x - s * 8, y + 7]], true);
    g.stroke();
  }
}

export function paintBody(g) {
  for (const s of [-1, 1]) talon(g, s);
  shadow(g, () => path(g, BACK));
  path(g, BACK);
  outline(g, PAL.kite, 2.6);
  shadeRight(g, () => path(g, BACK), 4);
  g.save();
  path(g, BACK);
  g.clip();
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = 1.4;
  SCALE_ROWS.forEach((y, r) => { // each scale's tip points back, toward the tail
    for (let x = -48 + (r % 2) * 8; x <= 48; x += 16) {
      path(g, [[x - 8, y + 4], [x, y - 7], [x + 8, y + 4]], true);
      g.stroke();
    }
  });
  g.restore();
  path(g, BACK);
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = 2.6;
  g.stroke();
  for (const y of SPINES) {
    path(g, [[-5, y + 6], [0, y - 9], [5, y + 6]]);
    g.fillStyle = PAL.stoneDark;
    g.fill();
  }
}

const PLUMES = [-0.62, -0.42, -0.21, 0, 0.21, 0.42, 0.62]; // rad from straight back: the crest's plumes
const PLUME = { len: 78, inner: 64, w: 6, root: -12 }; // px: the middle plume's length (the outer ones shorter), its half width, its root's y
const SKULL = sym([[0, -34], [16, -30], [25, -14], [26, 2], [20, 16], [11, 24], [0, 26]]);
const BEAK = sym([[0, 16], [11, 18], [9, 30], [4, 46], [0, 58]]);
const BEAK_TIP = [[4, 46], [0, 58], [-4, 46], [0, 41]];

function plume(g, a, len, eyeSpot) { // one plume of the crest along angle a (0 straight back, toward -y), its tip dark or marked with a violet eye
  const u = [Math.sin(a), -Math.cos(a)];
  const n = [-u[1], u[0]];
  const at = (d, w) => [d * u[0] + w * n[0], PLUME.root + d * u[1] + w * n[1]];
  path(g, [at(0, -3), at(len * 0.45, -PLUME.w), at(len, 0), at(len * 0.45, PLUME.w), at(0, 3)]);
  outline(g, eyeSpot ? PAL.kite : PAL.kiteShade, 1.6);
  if (eyeSpot) {
    circle(g, ...at(len * 0.72, 0), 4.5);
    g.fillStyle = PAL.violet;
    g.fill();
    circle(g, ...at(len * 0.72, 0), 1.8);
    g.fillStyle = PAL.violetRim;
    g.fill();
  } else {
    path(g, [at(len * 0.78, -3), at(len, 0), at(len * 0.78, 3)]);
    g.fillStyle = PAL.stoneDark;
    g.fill();
  }
}

export function paintHead(g, calm = false) { // calm: the face of the freed bird in the gold reveal, round open eyes and no brows
  PLUMES.forEach((a, j) => plume(g, a, PLUME.inner + (PLUME.len - PLUME.inner) * (1 - Math.abs(a) / PLUMES.at(-1)), Math.abs(j - 3) <= 1));
  shadow(g, () => path(g, SKULL));
  path(g, SKULL);
  outline(g, PAL.kite, 2.4);
  shadeRight(g, () => path(g, SKULL), 3);
  path(g, SKULL);
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = 2.4;
  g.stroke();
  path(g, BEAK);
  outline(g, PAL.stoneLight, 2);
  path(g, BEAK_TIP);
  g.fillStyle = PAL.stoneDark;
  g.fill();
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = 1.4;
  for (const line of [[[-10, 22], [10, 22]], [[0, 24], [0, 44]]]) { // the cere's edge, the ridge down the beak
    path(g, line, true);
    g.stroke();
  }
  for (const s of [-1, 1]) {
    if (calm) {
      circle(g, s * EYE.dx, EYE.dy, CALM_EYE.r);
      outline(g, PAL.lid, 1.4);
      circle(g, s * EYE.dx, EYE.dy + 1, CALM_EYE.pupil);
      g.fillStyle = PAL.violetRim;
      g.fill();
      circle(g, s * EYE.dx + CALM_EYE.glint, EYE.dy - CALM_EYE.glint, CALM_EYE.glint);
      g.fillStyle = PAL.lid;
      g.fill();
      continue;
    }
    path(g, [[s * 5, 8], [s * 14, 1], [s * 24, -1], [s * 16, 9]]); // the slit eye, its inner corner lower, toward the beak
    outline(g, PAL.violet, 1.2);
    path(g, [[s * EYE.dx, 1], [s * EYE.dx, 8]], true); // the slit pupil
    g.strokeStyle = PAL.violetRim;
    g.lineWidth = 1.6;
    g.stroke();
    circle(g, s * (EYE.dx + 2), 3, 1.5);
    g.fillStyle = PAL.lid;
    g.fill();
    path(g, [[s * 3, 2], [s * 25, -11], [s * 27, -5], [s * 6, 6]]); // the brow, heavy and slanting down to the beak
    g.fillStyle = PAL.stoneDark;
    g.fill();
  }
}

export function paintTail(g) { // the rump's knot, from the body's back edge, where the tail feathers fan from
  shadow(g, () => ellipse(g, 0, 16, 30, 26));
  ellipse(g, 0, 16, 30, 26);
  outline(g, PAL.kiteShade, 2.2);
}
