// World 22's six trophy icons (pickup-skins.js ICONS[22]), ~30 px across, centred, plain paths (the HUD draws them every frame too): each a token of
// its creature: the Smudge's ink curtain with its drips, the hedge's ring of thorns, the Flock's three motes, a kite, the dragon's coil and the
// phoenix's flame-bird.
import { TAU } from '../core/math.js';
import { CURTAIN_T, THORNS_T, MOTES_T, KITES_T, COIL_T, REBIRTH_T } from '../core/kinds.js';

const THORNS = 8;
const COIL_TURNS = 2.4;
const COIL_STEPS = 24;

export const TROPHY_ICONS = {
  [CURTAIN_T](g, color) { // a rail with ink hanging from it in drips
    g.fillStyle = color;
    g.fillRect(-15, -14, 30, 7);
    for (const [x, len] of [[-11, 22], [-3, 14], [5, 26], [12, 16]]) {
      g.beginPath();
      g.moveTo(x - 3, -8);
      g.lineTo(x + 3, -8);
      g.lineTo(x + 3, -8 + len - 3);
      g.arc(x, -8 + len - 3, 3, 0, Math.PI);
      g.closePath();
      g.fill();
    }
  },
  [THORNS_T](g, color) { // a ring with thorns standing out of it
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineWidth = 3.5;
    g.beginPath();
    g.arc(0, 0, 9, 0, TAU);
    g.stroke();
    for (let i = 0; i < THORNS; i++) {
      const a = (i * TAU) / THORNS;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      g.beginPath();
      g.moveTo(c * 8 - s * 3, s * 8 + c * 3);
      g.lineTo(c * 16, s * 16);
      g.lineTo(c * 8 + s * 3, s * 8 - c * 3);
      g.fill();
    }
  },
  [MOTES_T](g, color) { // three motes round a dot
    g.fillStyle = color;
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 3;
      g.beginPath();
      g.arc(Math.cos(a) * 10, Math.sin(a) * 10, 5, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(0, 0, 2.5, 0, TAU);
    g.fill();
  },
  [KITES_T](g, color) { // a diamond kite with a cross and a tail
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, -16);
    g.lineTo(11, -4);
    g.lineTo(0, 8);
    g.lineTo(-11, -4);
    g.closePath();
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -14);
    g.lineTo(0, 7);
    g.moveTo(-9, -4);
    g.lineTo(9, -4);
    g.stroke();
    g.strokeStyle = color;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 8);
    g.quadraticCurveTo(-8, 12, 0, 16);
    g.stroke();
  },
  [COIL_T](g, color) { // a spiral, thick at the head
    g.strokeStyle = color;
    g.lineCap = 'round';
    for (let i = 0; i < COIL_STEPS; i++) {
      const a = (i / COIL_STEPS) * COIL_TURNS * TAU;
      const b = ((i + 1) / COIL_STEPS) * COIL_TURNS * TAU;
      g.lineWidth = 2 + (4 * (COIL_STEPS - i)) / COIL_STEPS;
      g.beginPath();
      g.moveTo(Math.cos(a) * (3 + (i * 12) / COIL_STEPS), Math.sin(a) * (3 + (i * 12) / COIL_STEPS));
      g.lineTo(Math.cos(b) * (3 + ((i + 1) * 12) / COIL_STEPS), Math.sin(b) * (3 + ((i + 1) * 12) / COIL_STEPS));
      g.stroke();
    }
  },
  [REBIRTH_T](g, color) { // a bird of flame: a body with a crest and two raised wings
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, -16);
    g.quadraticCurveTo(14, -10, 16, -14);
    g.quadraticCurveTo(15, 4, 4, 8);
    g.quadraticCurveTo(3, 15, 0, 16);
    g.quadraticCurveTo(-3, 15, -4, 8);
    g.quadraticCurveTo(-15, 4, -16, -14);
    g.quadraticCurveTo(-14, -10, 0, -16);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(0, 0, 3, 8, 0, 0, TAU);
    g.fill();
  },
};
