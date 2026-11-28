// World 22, Leg 6: the Cinder Phoenixes' parts, drawn plain like the Hush's kites and the dragons (course-sprites-dragon.js): grey paper in a lit and a shaded
// half under a pencil outline, over a shadow cast to one side; only the fire is warm (the beak's gold, the crest and the feather tips' kiln-rose and gold), so the
// night stays kind. Three kinds, every one painted facing +x on a PHOENIX_SIZE canvas and baked once (cached): the body (a breast, a head, a hooked beak and a
// crest of CREST_FLAMES flames, in CREST_STEPS frames from calm to flared), a wing (broad, five fingered feathers fanned from the shoulder, in WING_STEPS
// frames from flat to lifted; drawn for the side toward -y, the view turns it over for the other) and a tail plume (three plumes in a fan). partKind says
// which a part is; the view (course-phoenix-view.js) moves them.
import { cached } from './sprites.js';
import { path, circle, ellipse } from './aliens/kit.js';
import { PAL } from './wander-kit.js';

export const PHOENIX_SIZE = 160; // px, a sprite canvas's edge: every part lies within half of it of the middle
export const CREST_STEPS = 3; // crest frames, from calm (0) to flared (CREST_STEPS - 1)
export const WING_STEPS = 4; // wing frames, from flat (0) to lifted (WING_STEPS - 1)
export const CREST_FLAMES = 3;
export const BEAK = [[22, -5], [33, -4], [41, 3], [37, 9], [35, 3], [23, 4]]; // the hooked beak, forward of the head, its tip curling toward +y
export const BODY_FILLS = 14; // fills a body paints (shadow, three crest flames and their cores, breast, its shaded half, ember, head, beak, two eyes), pinned by its test
const FEATHERS = 5; // fingers of a wing
const SHOULDER = [6, 58]; // where a wing joins the body, from the wing part's middle (the body sits +y of it, WING_DX away)
const FEATHER_LEN = 104; // px of the longest finger, flat
const LIFT_FORESHORTEN = 0.4; // how much a lifted wing's span is seen shorter, top-down
const LIFT_FAN = 0.45; // how much a lifted wing's fingers close together
const SWEEP = [0.35, -1.05]; // rad from straight out: the leading finger (a little forward), the trailing one (swept back)
const CREST_LEN = 34; // px of the central flame, calm; CREST_GROW more flared
const CREST_GROW = 0.8;
const PLUME_ANGLE = 0.34; // rad between plumes
const PLUME_LEN = [58, 76, 58];
const SHADOW = 'rgba(40,40,50,0.16)';

export const partKind = (a) => (a.i === 0 ? 'body' : a.i <= (a.elder ? 4 : 2) ? 'wing' : 'plume');

function outline(g, fill, width = 2) { // fill the path, then pencil it
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = width;
  g.lineJoin = 'round';
  g.stroke();
}

function flame(g, x, y, ang, len, base, fill) { // a tongue of fire from (x, y) streaming along ang, its tip curling a little
  const [dx, dy] = [Math.cos(ang), Math.sin(ang)];
  path(g, [[x - dy * base, y + dx * base], [x + dx * len * 0.6 - dy * base * 0.6, y + dy * len * 0.6 + dx * base * 0.6], [x + dx * len + dy * 4, y + dy * len - dx * 4],
    [x + dx * len * 0.55 + dy * base * 0.7, y + dy * len * 0.55 - dx * base * 0.7], [x + dy * base, y - dx * base]]);
  g.fillStyle = fill;
  g.fill();
}

function crest(g, grow) { // CREST_FLAMES flames streaming back from the crown, the middle one longest
  for (let k = 0; k < CREST_FLAMES; k++) {
    const side = k - (CREST_FLAMES - 1) / 2;
    const len = CREST_LEN * (1 + CREST_GROW * grow) * (side === 0 ? 1.25 : 1);
    const ang = Math.PI + side * (0.4 + 0.25 * grow);
    flame(g, 17, side * 6, ang, len, 7, PAL.vermilion);
    flame(g, 17, side * 6, ang, len * 0.62, 4, PAL.gold);
  }
}

// The body, its crest flared to frame `step`: the shadow, the crest, the grey breast with an ember glowing in it, the head, the hooked beak, the eyes.
export function paintBody(g, step) {
  ellipse(g, 5, 8, 30, 21);
  g.fillStyle = SHADOW;
  g.fill();
  ellipse(g, -2, 0, 30, 21);
  outline(g, PAL.kite, 2.4);
  ellipse(g, -2, 8, 28, 11);
  g.fillStyle = PAL.kiteShade;
  g.fill();
  circle(g, -8, 0, 7);
  g.fillStyle = PAL.lamp;
  g.fill();
  circle(g, 19, 0, 12);
  outline(g, PAL.kite, 2.2);
  crest(g, step / (CREST_STEPS - 1));
  path(g, BEAK);
  outline(g, PAL.gold, 1.8);
  for (const s of [-1, 1]) {
    circle(g, 18, s * 6, 2.2);
    g.fillStyle = PAL.lid;
    g.fill();
  }
}

function feather(g, ang, len, width, fill) { // one finger from the shoulder along ang (0 straight out toward -y), tipped with a spark of fire
  const [dx, dy] = [Math.sin(ang), -Math.cos(ang)];
  const [sx, sy] = SHOULDER;
  const tip = [sx + dx * len, sy + dy * len];
  path(g, [[sx - dy * width, sy + dx * width], [sx + dx * len * 0.7 - dy * width * 0.8, sy + dy * len * 0.7 + dx * width * 0.8], tip,
    [sx + dx * len * 0.7 + dy * width * 0.8, sy + dy * len * 0.7 - dx * width * 0.8], [sx + dy * width, sy - dx * width]]);
  outline(g, fill, 1.8);
  path(g, [tip, [tip[0] - dx * 16 - dy * 3, tip[1] - dy * 16 + dx * 3], [tip[0] - dx * 16 + dy * 3, tip[1] - dy * 16 - dx * 3]]);
  g.fillStyle = PAL.vermilion;
  g.fill();
}

// A wing lifted to frame `step`: five fingers fanned from the shoulder, the leading one longest, the lit ones to the front; lifted, the span is seen shorter.
export function paintWing(g, step) {
  const lift = step / (WING_STEPS - 1);
  const span = 1 - LIFT_FORESHORTEN * lift;
  const fan = 1 - LIFT_FAN * lift;
  ellipse(g, 6, 8, 18, FEATHER_LEN * 0.45 * span);
  g.fillStyle = SHADOW;
  g.fill();
  for (let k = FEATHERS - 1; k >= 0; k--) {
    const u = k / (FEATHERS - 1);
    feather(g, (SWEEP[0] + (SWEEP[1] - SWEEP[0]) * u) * fan, FEATHER_LEN * span * (1 - 0.3 * u), 8 + 3 * u, k % 2 ? PAL.kiteShade : PAL.kite);
  }
  const lead = SWEEP[0] * fan;
  path(g, [SHOULDER, [SHOULDER[0] + Math.sin(lead) * FEATHER_LEN * span * 0.8, SHOULDER[1] - Math.cos(lead) * FEATHER_LEN * span * 0.8]], true);
  g.strokeStyle = PAL.tail;
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.stroke();
}

export function paintPlume(g) { // three plumes fanned behind a knot, each with a flame at its tip
  for (let k = 0; k < PLUME_LEN.length; k++) {
    const ang = Math.PI + (k - 1) * PLUME_ANGLE;
    const [dx, dy] = [Math.cos(ang), Math.sin(ang)];
    path(g, [[0, -7], [dx * PLUME_LEN[k] * 0.6, dy * PLUME_LEN[k] * 0.6 - 9], [dx * PLUME_LEN[k], dy * PLUME_LEN[k]], [dx * PLUME_LEN[k] * 0.6, dy * PLUME_LEN[k] * 0.6 + 9], [0, 7]]);
    outline(g, k === 1 ? PAL.kite : PAL.kiteShade, 1.8);
    flame(g, dx * PLUME_LEN[k] * 0.78, dy * PLUME_LEN[k] * 0.78, ang, 14, 4, PAL.gold);
  }
  ellipse(g, 0, 0, 13, 11);
  outline(g, PAL.kite, 1.8);
}

const bake = (key, paint) => cached(key, PHOENIX_SIZE, PHOENIX_SIZE, (g) => {
  g.translate(PHOENIX_SIZE / 2, PHOENIX_SIZE / 2);
  paint(g);
});

export const bodySprite = (step) => bake(`phoenixBody${step}`, (g) => paintBody(g, step));
export const wingSprite = (step) => bake(`phoenixWing${step}`, (g) => paintWing(g, step));
export const plumeSprite = () => bake('phoenixPlume', paintPlume);
