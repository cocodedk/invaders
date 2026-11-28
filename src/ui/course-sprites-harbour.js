// Leg 5's things on the ground (world 22, the Harbour of Bells), drawn plain like the rest: a bell crane is a grey quay pad round a brass pivot, a lattice arm
// as long as it reaches (CRANE_L), a brass bell at its tip and, under it all, the pencil arc of the arm's sweep on the water, so that its reach is always
// seen. The belfry is a hold's gate here: a small stone tower with a vermilion roof and a bell in its arch, brass while the hold stands, grey after. Every
// sprite is baked once (cached); the arm is turned and the bell swung live by drawCrane (course-objects.js calls it), from the same armOf the rules read.
// The pad and the belfry are round objects inside GROUND_R (course-sprites.js round).
import { cached } from './sprites.js';
import { TAU } from '../core/math.js';
import { GROUND_R } from '../core/course-ground.js';
import { CRANE_L, CRANE_SWING, ARM_W, armOf } from '../core/course-crane.js';
import { PAL } from './wander-kit.js';
import { round, SHADOW_DX, SHADOW_DY } from './course-sprites.js';

export const ARM_PAD = 3; // px of outline above and below the arm's bar in its sprite
export const ARM_STEP = 22; // px between the lattice's struts
export const BELL_R = 15; // px: the crane's bell
export const BELL_SWAY = 0.35; // rad: how far the bell swings either side of hanging
export const BELL_RATE = 5; // rad/s: how fast
export const DROPPED = 0.35; // a broken crane's arm lies level at this share of its length
export const SWEEP_PAD = 8; // px round the sweep's arc in its sprite
export const SWEEP_DASH = [14, 10]; // px drawn, px gap
export const SWEEP_INK = 'rgba(84,74,62,0.5)'; // the pencil
const SHADOW = 'rgba(40,40,50,0.18)';
const SWEEP_H = Math.ceil(2 * CRANE_L * Math.sin(CRANE_SWING)) + 2 * SWEEP_PAD;

const disc = (g, x, y, r, fill, line) => {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fillStyle = fill;
  g.fill();
  if (!line) return;
  g.strokeStyle = line;
  g.lineWidth = 2;
  g.stroke();
};

// The quay pad: a grey disc over its shadow, a ring of bolts and the brass pivot.
export const craneBaseSprite = () => round('harbourCraneBase', (g) => {
  disc(g, SHADOW_DX, SHADOW_DY, GROUND_R * 0.9, SHADOW);
  disc(g, 0, 0, GROUND_R * 0.9, PAL.stone, PAL.stoneDark);
  disc(g, 0, 0, GROUND_R * 0.6, PAL.stoneLight, PAL.stoneDark);
  for (let i = 0; i < 6; i++) disc(g, Math.cos(i * TAU / 6) * GROUND_R * 0.75, Math.sin(i * TAU / 6) * GROUND_R * 0.75, 2.5, PAL.stoneDark);
  disc(g, 0, 0, GROUND_R * 0.3, PAL.brass, PAL.stoneDark);
});

// The arm, level, its pivot end at the sprite's left edge, mid height: a pale bar with a zigzag lattice and a vermilion tip. It is CRANE_L long, drawn at (0, -height / 2).
export const craneArmSprite = () => cached('harbourCraneArm', CRANE_L, ARM_W + 2 * ARM_PAD, (g) => {
  const [y0, h] = [ARM_PAD, ARM_W];
  g.fillStyle = PAL.bridge;
  g.fillRect(0, y0, CRANE_L, h);
  g.strokeStyle = PAL.bridgeLine;
  g.lineWidth = 1.5;
  g.beginPath();
  for (let x = 0; x < CRANE_L; x += ARM_STEP) {
    g.moveTo(x, y0 + h);
    g.lineTo(x + ARM_STEP / 2, y0);
    g.lineTo(x + ARM_STEP, y0 + h);
  }
  g.stroke();
  g.strokeStyle = PAL.stoneDark;
  g.lineWidth = 2;
  g.strokeRect(1, y0, CRANE_L - 2, h);
  g.fillStyle = PAL.vermilion;
  g.fillRect(CRANE_L - ARM_STEP, y0 + 1, ARM_STEP - 1, h - 2);
});

const bellShape = (g, x, y, r, fill) => { // a bell: a dome and its flared lip, hung from (x, y - r)
  g.beginPath();
  g.moveTo(x - r, y + r * 0.7);
  g.quadraticCurveTo(x - r, y - r, x, y - r);
  g.quadraticCurveTo(x + r, y - r, x + r, y + r * 0.7);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = PAL.stoneDark;
  g.lineWidth = 2;
  g.stroke();
  disc(g, x, y + r * 0.85, r * 0.22, PAL.stoneDark);
};

export const bellSprite = () => cached('harbourBell', BELL_R * 2 + 4, BELL_R * 2 + 4, (g) => bellShape(g, BELL_R + 2, BELL_R + 1, BELL_R, PAL.brass));

// The arc the arm sweeps when it reaches left from a pivot on the right quay: dashed pencil with an end mark at each swing's end. The sprite's pivot is at
// (width - SWEEP_PAD, height / 2); a crane on the left quay draws it mirrored.
export const sweepSprite = () => cached('harbourSweep', CRANE_L + 2 * SWEEP_PAD, SWEEP_H, (g) => {
  g.translate(CRANE_L + SWEEP_PAD, SWEEP_H / 2);
  g.strokeStyle = SWEEP_INK;
  g.lineWidth = 2;
  g.setLineDash(SWEEP_DASH);
  g.beginPath();
  g.arc(0, 0, CRANE_L, Math.PI - CRANE_SWING, Math.PI + CRANE_SWING);
  g.stroke();
  g.setLineDash([]);
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(-CRANE_L * Math.cos(CRANE_SWING), s * CRANE_L * Math.sin(CRANE_SWING));
    g.lineTo(-CRANE_L * Math.cos(CRANE_SWING) * 0.85, s * CRANE_L * Math.sin(CRANE_SWING) * 0.85);
  }
  g.stroke();
});

// A belfry: a stone tower on its shadow, a vermilion roof, a bell in the arch (brass while it stands in a hold, grey after).
export const belfrySprite = (awake) => round(awake ? 'harbourBelfryAwake' : 'harbourBelfryAsleep', (g) => {
  const [w, top, foot] = [GROUND_R * 0.6, -GROUND_R * 0.45, GROUND_R * 0.85];
  g.fillStyle = SHADOW;
  g.fillRect(-w + SHADOW_DX, top + SHADOW_DY, w * 2, foot - top);
  g.fillStyle = PAL.stone;
  g.fillRect(-w, top, w * 2, foot - top);
  g.strokeStyle = PAL.stoneDark;
  g.lineWidth = 2.5;
  g.strokeRect(-w, top, w * 2, foot - top);
  g.beginPath();
  g.moveTo(-w - 4, top);
  g.lineTo(0, -GROUND_R + 2);
  g.lineTo(w + 4, top);
  g.closePath();
  g.fillStyle = awake ? PAL.vermilion : PAL.kiteShade;
  g.fill();
  g.stroke();
  disc(g, 0, top + (foot - top) * 0.45, w * 0.62, PAL.stoneDark);
  bellShape(g, 0, top + (foot - top) * 0.45, w * 0.5, awake ? PAL.brass : PAL.kiteShade);
});

// A crane, the context at its pivot: the sweep's arc, the pad, the arm turned to armOf's, and the bell hanging at the tip, swinging a little. A broken one has
// dropped its arm: the pad and a short level stub, no bell and no arc.
export function drawCrane(ctx, g, course, t) {
  const sweep = sweepSprite();
  const arm = craneArmSprite();
  const standing = g.hp > 0;
  if (standing) {
    ctx.save();
    if (g.side < 0) ctx.scale(-1, 1);
    ctx.drawImage(sweep, -sweep.width + SWEEP_PAD, -sweep.height / 2);
    ctx.restore();
  }
  ctx.drawImage(craneBaseSprite(), -craneBaseSprite().width / 2, -craneBaseSprite().height / 2);
  const a = standing ? armOf(course, g) : { x1: 0, y1: 0, x2: -g.side * CRANE_L * DROPPED, y2: 0 };
  ctx.save();
  ctx.rotate(Math.atan2(a.y2 - a.y1, a.x2 - a.x1));
  ctx.drawImage(arm, 0, -arm.height / 2, standing ? CRANE_L : CRANE_L * DROPPED, arm.height);
  ctx.restore();
  if (!standing) return;
  const bell = bellSprite();
  ctx.save();
  ctx.translate(a.x2 - a.x1, a.y2 - a.y1);
  ctx.rotate(Math.sin(t * BELL_RATE) * BELL_SWAY);
  ctx.drawImage(bell, -bell.width / 2, -BELL_R - 1);
  ctx.restore();
}
