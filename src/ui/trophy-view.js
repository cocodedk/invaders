// The trophies in a course, drawn under the ship (arsenal-view.js calls drawTrophies): the Smudge's ink curtain above the glider, the hedge's bramble
// ring, the Flock's motes round it and darting at enemies, the Kite Train's kites along its path, the dragon's coil, and a faint glow while the
// phoenix's rebirth waits (its burst is fx/react-trophy.js). Each is a cached sprite, drawn only while its power runs.
import { glow, star, addGlow } from './sprites.js';
import { CURTAIN_T, THORNS_T, MOTES_T, KITES_T, COIL_T, REBIRTH_T } from '../core/kinds.js';
import { curtainY } from '../core/trophy-curtain.js';
import { moteAt, moteShots, MOTE_R } from '../core/trophy-motes.js';
import { kitesOf } from '../core/trophy-kites.js';
import { coilSegments, COIL_SEG_R } from '../core/trophy-coil.js';
import {
  TROPHY_COLOURS as C, CURTAIN_ALPHA, THORN_SPIN, THORN_ALPHA, MOTE_GLOW, KITE_SIZE, KITE_ALPHA, COIL_TAPER, ARMED_R, ARMED_ALPHA,
} from './trophy-kit.js';
import { curtainSprite, thornsSprite, kiteSprite, segmentSprite, CURTAIN_SPRITE, THORNS_SPRITE } from './trophy-sprites.js';

function drawCurtain(ctx, s) {
  const [w, h] = CURTAIN_SPRITE;
  ctx.globalAlpha = CURTAIN_ALPHA + 0.3;
  ctx.drawImage(curtainSprite(), s.x - w / 2, curtainY(s) - h / 2 + 4, w, h);
  ctx.globalAlpha = 1;
}

function drawThorns(ctx, s, t) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(t * THORN_SPIN);
  ctx.globalAlpha = THORN_ALPHA;
  ctx.drawImage(thornsSprite(), -THORNS_SPRITE / 2, -THORNS_SPRITE / 2);
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawMotes(ctx, world, shots) {
  const sprite = star(C.motes);
  const put = (x, y, r, a) => { // solid, not 'lighter': light added to the parchment's light would vanish
    ctx.globalAlpha = a;
    ctx.drawImage(sprite, x - r, y - r, 2 * r, 2 * r);
    ctx.globalAlpha = 1;
  };
  for (const a of world.ship.motes) {
    const p = moteAt(world.ship, a);
    put(p.x, p.y, MOTE_GLOW, 0.95);
  }
  for (const m of shots) put(m.x, m.y, MOTE_GLOW * (m.r / MOTE_R), 1);
}

function drawKites(ctx, s) {
  const [w, h] = KITE_SIZE;
  ctx.globalAlpha = KITE_ALPHA;
  for (const p of kitesOf(s)) ctx.drawImage(kiteSprite(), p.x - w / 2, p.y - h / 3, w, h);
  ctx.globalAlpha = 1;
}

function drawCoil(ctx, s) {
  const segs = coilSegments(s);
  const sprite = segmentSprite();
  for (let i = segs.length - 1; i >= 0; i--) { // the tail first, so the head lies on top
    const r = COIL_SEG_R * (1 - COIL_TAPER * (i / (segs.length - 1)));
    ctx.drawImage(sprite, segs[i].x - r, segs[i].y - r, 2 * r, 2 * r);
  }
  addGlow(ctx, glow(C.coil), segs[0].x, segs[0].y, COIL_SEG_R * 1.6, 0.6);
}

export function drawTrophies(ctx, world, t) {
  const s = world.ship;
  if (!s.alive) return;
  const kind = s.power?.kind;
  if (kind === CURTAIN_T) drawCurtain(ctx, s);
  else if (kind === THORNS_T) drawThorns(ctx, s, t);
  else if (kind === KITES_T) drawKites(ctx, s);
  else if (kind === COIL_T) drawCoil(ctx, s);
  else if (kind === REBIRTH_T) addGlow(ctx, glow(C.rebirth), s.x, s.y, ARMED_R, ARMED_ALPHA);
  const shots = moteShots(world);
  if (kind === MOTES_T || shots.length) drawMotes(ctx, world, shots);
}
