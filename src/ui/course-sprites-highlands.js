// World 22, Leg 4: the Kite Train's box kites, drawn plain like the Hush's other kites (aliens/w22.js): a box of two cells on cross-sticks, a lit
// half and a shaded half, in pencil outline over a shadow cast off to one side. The head, the one that shoots, has a violet eye in its middle band
// (the Watcher's); the body kites have none. Two painters, baked as the roles 'trainKite' and 'trainHead' (bake.js), picked by trainRole for any
// craft on the 'train' path. All of a kite, its shadow included, lies within TRAIN_REACH of the middle, inside the ALIEN_R disc the shots and the
// loop test against. drawTrainStrings runs the string through the live kites of each train (aliens/index.js draws it under the kites).
import { path, circle, ellipse } from './aliens/kit.js';
import { tidy } from './aliens/w16-kit.js';
import { PAL, SHADOW_SOFT } from './wander-kit.js';

export const TRAIN_BODY = 'trainKite';
export const TRAIN_HEAD = 'trainHead';
export const TRAIN_ROLES = [TRAIN_BODY, TRAIN_HEAD];
export const TRAIN_SIZE = 64; // px, a sprite canvas's edge
export const TRAIN_BOX = { w: 14, h: 16, gap: 2 }; // px: the box's half width and half height, the gap between its two cells
export const TRAIN_SHADOW = [6, 8]; // px: the shadow's offset, as the other kites'
export const TRAIN_SWAY = 1.5; // px the top cell leans to one side on a beat and the other on the next
export const TRAIN_REACH = Math.max(TRAIN_BOX.w + TRAIN_SHADOW[0], TRAIN_BOX.h + TRAIN_SHADOW[1]); // px: how far from the middle anything of it reaches
export const TRAIN_STRING = { width: 2, alpha: 0.8 }; // the string's pencil

const cells = (dx = 0) => { // the two cells of the box, the upper one leaning dx
  const { w, h, gap } = TRAIN_BOX;
  return [
    [[-w + dx, -h], [w + dx, -h], [w, -gap / 2], [-w, -gap / 2]],
    [[-w, gap / 2], [w, gap / 2], [w, h], [-w, h]],
  ];
};

function box(b, f) {
  const lean = (f ? 1 : -1) * TRAIN_SWAY;
  path(b, [[-TRAIN_BOX.w, -TRAIN_BOX.h], [TRAIN_BOX.w, -TRAIN_BOX.h], [TRAIN_BOX.w, TRAIN_BOX.h], [-TRAIN_BOX.w, TRAIN_BOX.h]].map(([x, y]) => [x + TRAIN_SHADOW[0], y + TRAIN_SHADOW[1]]));
  b.fillStyle = SHADOW_SOFT;
  b.fill();
  b.lineJoin = 'round';
  for (const cell of cells(lean)) {
    path(b, cell);
    b.fillStyle = PAL.kite;
    b.fill();
    path(b, [cell[1], cell[2], cell[3], [(cell[0][0] + cell[1][0]) / 2, (cell[0][1] + cell[3][1]) / 2]]);
    b.fillStyle = PAL.kiteShade;
    b.fill();
    path(b, cell);
    b.strokeStyle = PAL.kiteLine;
    b.lineWidth = 1.6;
    b.stroke();
  }
  b.beginPath(); // the cross-sticks
  b.moveTo(-TRAIN_BOX.w, -TRAIN_BOX.h);
  b.lineTo(TRAIN_BOX.w, TRAIN_BOX.h);
  b.moveTo(TRAIN_BOX.w, -TRAIN_BOX.h);
  b.lineTo(-TRAIN_BOX.w, TRAIN_BOX.h);
  b.lineWidth = 1.2;
  b.stroke();
}

function eye(b, l) { // the head's open eye in the box's middle
  ellipse(b, 0, 0, 7, 4);
  b.fillStyle = PAL.lid;
  b.fill();
  b.strokeStyle = PAL.kiteLine;
  b.lineWidth = 1.2;
  b.stroke();
  circle(b, 0, 0, 2.6);
  b.fillStyle = PAL.violet;
  b.fill();
  circle(l, -0.8, -0.6, 1);
  l.fillStyle = 'rgba(255,255,255,0.9)';
  l.fill();
}

const painter = (mark) => {
  const paint = tidy((b, l, f) => {
    box(b, f);
    mark(b, l);
  });
  paint.size = TRAIN_SIZE;
  return paint;
};

export const trainPainters = { [TRAIN_BODY]: painter(() => {}), [TRAIN_HEAD]: painter(eye) };

// The role a craft on the string is drawn as, or null for any other craft.
export const trainRole = (a) => (a.path !== 'train' ? null : a.i === 0 ? TRAIN_HEAD : TRAIN_BODY);

// One pencil string through the live kites of each train, in their order along it (the kites bob a little, the string does not follow).
export function drawTrainStrings(ctx, aliens) {
  const trains = new Map();
  for (const a of aliens) {
    if (a.path !== 'train' || a.hp <= 0) continue;
    if (!trains.has(a.group)) trains.set(a.group, []);
    trains.get(a.group).push(a);
  }
  if (trains.size === 0) return;
  ctx.strokeStyle = PAL.tail;
  ctx.globalAlpha = TRAIN_STRING.alpha;
  ctx.lineWidth = TRAIN_STRING.width;
  ctx.beginPath();
  for (const kites of trains.values()) {
    kites.sort((p, q) => p.i - q.i).forEach((a, n) => (n ? ctx.lineTo(a.x, a.y) : ctx.moveTo(a.x, a.y)));
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}
