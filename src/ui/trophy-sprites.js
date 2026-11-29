// The trophies' cached sprites, baked once each (trophy-view.js draws them, a frame making no gradient): the ink curtain, the bramble ring, a kite
// and a dragon's segment.
import { cached, rgba } from './sprites.js';
import { TAU } from '../core/math.js';
import { CURTAIN_W } from '../core/patterns.js';
import { THORNS_R } from '../core/trophy-thorns.js';
import { CURTAIN_H } from '../core/trophy-curtain.js';
import {
  TROPHY_COLOURS as C, TROPHY_EDGE, CURTAIN_PAD, CURTAIN_DRIPS, THORN_N, THORN_LEN, KITE_SIZE, COIL_SPRITE,
} from './trophy-kit.js';

export const CURTAIN_SPRITE = [CURTAIN_W + 2 * CURTAIN_PAD, CURTAIN_H + 2 * CURTAIN_PAD];
export const THORNS_SPRITE = 2 * (THORNS_R + THORN_LEN + 4);
const DRIP_W = 10;
const DRIP_LEN = CURTAIN_PAD - 4;

export const curtainSprite = () => cached('trophyCurtain', ...CURTAIN_SPRITE, (g) => {
  const y0 = CURTAIN_PAD;
  g.fillStyle = rgba(C.curtain, 0.5);
  g.fillRect(CURTAIN_PAD, y0, CURTAIN_W, CURTAIN_H);
  g.fillStyle = rgba(C.curtain, 0.85);
  for (let i = 0; i < CURTAIN_DRIPS; i++) {
    const x = CURTAIN_PAD + ((i + 0.5) * CURTAIN_W) / CURTAIN_DRIPS;
    g.fillRect(x - DRIP_W / 2, y0 + CURTAIN_H - 2, DRIP_W, DRIP_LEN * (i % 2 ? 0.6 : 1));
  }
  g.strokeStyle = rgba(TROPHY_EDGE, 0.7);
  g.lineWidth = 2;
  g.strokeRect(CURTAIN_PAD, y0, CURTAIN_W, CURTAIN_H);
});

export const thornsSprite = () => cached('trophyThorns', THORNS_SPRITE, THORNS_SPRITE, (g, w) => {
  const c = w / 2;
  g.strokeStyle = rgba(C.thorns, 0.9);
  g.lineWidth = 5;
  g.beginPath();
  g.arc(c, c, THORNS_R, 0, TAU);
  g.stroke();
  g.fillStyle = C.thorns;
  g.strokeStyle = rgba(TROPHY_EDGE, 0.8);
  g.lineWidth = 1.5;
  for (let i = 0; i < THORN_N; i++) {
    const a = (i * TAU) / THORN_N;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    g.beginPath();
    g.moveTo(c + ca * (THORNS_R - 2) - sa * 5, c + sa * (THORNS_R - 2) + ca * 5);
    g.lineTo(c + ca * (THORNS_R + THORN_LEN), c + sa * (THORNS_R + THORN_LEN));
    g.lineTo(c + ca * (THORNS_R - 2) + sa * 5, c + sa * (THORNS_R - 2) - ca * 5);
    g.closePath();
    g.fill();
    g.stroke();
  }
});

export const kiteSprite = () => cached('trophyKite', ...KITE_SIZE, (g, w, h) => {
  const body = w * 0.9;
  g.fillStyle = C.kites;
  g.strokeStyle = TROPHY_EDGE;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(w / 2, 1);
  g.lineTo(w - 1, body * 0.45);
  g.lineTo(w / 2, body);
  g.lineTo(1, body * 0.45);
  g.closePath();
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(w / 2, 1);
  g.lineTo(w / 2, body);
  g.moveTo(1, body * 0.45);
  g.lineTo(w - 1, body * 0.45);
  g.stroke();
  g.beginPath();
  g.moveTo(w / 2, body);
  g.quadraticCurveTo(w * 0.2, body + (h - body) * 0.5, w / 2, h - 1);
  g.stroke();
});

export const segmentSprite = () => cached('trophySegment', COIL_SPRITE, COIL_SPRITE, (g, w) => {
  const c = w / 2;
  g.fillStyle = C.coil;
  g.strokeStyle = TROPHY_EDGE;
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(c, c, c - 3, 0, TAU);
  g.fill();
  g.stroke();
  g.strokeStyle = rgba(TROPHY_EDGE, 0.5);
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(c, c, c * 0.55, Math.PI * 1.1, Math.PI * 1.9);
  g.stroke();
});
