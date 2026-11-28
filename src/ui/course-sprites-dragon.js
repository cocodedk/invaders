// World 22, Leg 5: the Margin Dragons' parts, drawn plain like the Hush's kites (aliens/w22.js): grey paper, a lit half and a shaded half, in pencil outline
// over a shadow cast off to one side, the head's eyes the Hush's violet. Four kinds, every one painted facing +x on a DRAGON_SIZE canvas and baked once
// (cached): the head, bigger than the disc that hurts it (a horned skull over two jaws, in JAW_STEPS frames from shut to wide open), a scaled body part,
// a clawed body part (two stubby legs, three claws each) and the tail's paper fan. The whiskers and the spine fins are drawn live by the view
// (course-dragon-view.js), since they lag the motion. partKind says which a part is.
import { cached } from './sprites.js';
import { path, circle, ellipse } from './aliens/kit.js';
import { PAL } from './wander-kit.js';
import { DRAGON_N, ELDER_N } from '../core/course-dragon.js';

export const DRAGON_SIZE = 96; // px, a sprite canvas's edge: every part lies within half of it of the middle
export const JAW_STEPS = 4; // jaw frames, from shut (0) to wide open (JAW_STEPS - 1)
export const JAW_OPEN = 0.5; // rad each jaw has turned from the line at the widest
export const CLAW_PARTS = [3, 8]; // the body parts that have claws
const HINGE = 8; // px: where the jaws turn
const JAW = [[0, 0], [0, 8], [14, 8], [28, 4], [32, 0]]; // one jaw (the lower half-plane's, mirrored for the other), from the hinge
const TOOTH_X = [12, 20, 27]; // px along a jaw from the hinge
const SHADOW = 'rgba(40,40,50,0.16)';
const KINDS = ['scale', 'claw', 'tail'];

export const partKind = (a) => {
  const last = (a.elder ? ELDER_N : DRAGON_N) - 1;
  return a.i === 0 ? 'head' : a.i === last ? 'tail' : CLAW_PARTS.includes(a.i) ? 'claw' : 'scale';
};

function outline(g, fill, width = 2) { // fill the path, then pencil it
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = width;
  g.lineJoin = 'round';
  g.stroke();
}

function jaw(g, s, open) { // one jaw turned about the hinge: a half snout, a dark nostril, teeth along its inner edge
  g.save();
  g.translate(HINGE, 0);
  g.rotate(s * open);
  path(g, JAW.map(([x, y]) => [x, y * s]));
  outline(g, s > 0 ? PAL.kiteShade : PAL.kite);
  circle(g, 20, 3.5 * s, 1.5);
  g.fillStyle = PAL.kiteLine;
  g.fill();
  for (const x of TOOTH_X) {
    path(g, [[x, 0], [x + 4, 0], [x + 2, -5 * s]]);
    outline(g, PAL.lid, 1);
  }
  g.restore();
}

// The head, jaws open to frame `step`: horns swept back, the skull, the eyes, the mouth's dark between the jaws, the jaws.
export function paintHead(g, step) {
  const open = (step / (JAW_STEPS - 1)) * JAW_OPEN;
  ellipse(g, 6, 8, 30, 18);
  g.fillStyle = SHADOW;
  g.fill();
  for (const s of [-1, 1]) {
    path(g, [[2, s * 12], [-10, s * 22], [-26, s * 30], [-14, s * 14]]);
    outline(g, PAL.lid);
  }
  path(g, [[-24, 0], [-14, -16], [6, -19], [16, -12], [16, 12], [6, 19], [-14, 16]]);
  outline(g, PAL.kite, 2.4);
  path(g, [[-24, 0], [16, 0], [16, 12], [6, 19], [-14, 16]]);
  g.fillStyle = PAL.kiteShade;
  g.fill();
  for (const s of [-1, 1]) {
    ellipse(g, 3, s * 11, 5.5, 3.6);
    outline(g, PAL.lid, 1.4);
    circle(g, 4, s * 11, 2);
    g.fillStyle = PAL.violet;
    g.fill();
  }
  if (open > 0) {
    path(g, [[HINGE, 0], [HINGE + 30 * Math.cos(open), 30 * Math.sin(open)], [HINGE + 30 * Math.cos(open), -30 * Math.sin(open)]]);
    g.fillStyle = PAL.stoneDark;
    g.fill();
  }
  jaw(g, -1, open);
  jaw(g, 1, open);
}

function scales(g) { // the plate: a shadow, the paper, its shaded half and two chevrons of scales
  ellipse(g, 5, 7, 15, 20);
  g.fillStyle = SHADOW;
  g.fill();
  ellipse(g, 0, 0, 15, 20);
  outline(g, PAL.kite);
  g.save();
  g.scale(15, 20);
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI);
  g.restore();
  g.fillStyle = PAL.kiteShade;
  g.fill();
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = 1.4;
  for (const x of [-6, 4]) {
    path(g, [[x, -11], [x + 8, 0], [x, 11]], true);
    g.stroke();
  }
}

function claws(g) { // two stubby legs, each ending in three claws
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    path(g, [[0, s * 16], [3, s * 26], [8, s * 31]], true);
    g.strokeStyle = PAL.tail;
    g.lineWidth = 5;
    g.stroke();
    g.strokeStyle = PAL.kiteLine;
    g.lineWidth = 2.5;
    for (const [dx, dy] of [[8, -1], [6, 4], [2, 6]]) {
      path(g, [[8, s * 31], [8 + dx, s * (31 + dy)]], true);
      g.stroke();
    }
  }
}

function fan(g) { // the tail: a small knot and a paper fan swept behind it, with ribs
  const rim = [[-26, -20], [-34, -10], [-36, 0], [-34, 10], [-26, 20]];
  path(g, [[-1, 0], ...rim].map(([x, y]) => [x + 5, y + 7]));
  g.fillStyle = SHADOW;
  g.fill();
  path(g, [[-6, 0], ...rim]);
  outline(g, PAL.kiteShade);
  for (const [x, y] of rim) {
    path(g, [[-6, 0], [x, y]], true);
    g.lineWidth = 1.2;
    g.stroke();
  }
  ellipse(g, 0, 0, 11, 9);
  outline(g, PAL.kite);
}

// A body part's art: its kind is 'scale', 'claw' (claws under the scales) or 'tail'.
export function paintBody(g, kind) {
  if (kind === 'tail') return fan(g);
  if (kind === 'claw') claws(g);
  return scales(g);
}

const bake = (key, paint) => cached(key, DRAGON_SIZE, DRAGON_SIZE, (g) => {
  g.translate(DRAGON_SIZE / 2, DRAGON_SIZE / 2);
  paint(g);
});

export const headSprite = (step) => bake(`dragonHead${step}`, (g) => paintHead(g, step));
export const bodySprite = (kind) => (KINDS.includes(kind) ? bake(`dragon-${kind}`, (g) => paintBody(g, kind)) : null);
