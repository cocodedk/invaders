// World 22's four new pickup icons (pickup-skins.js ICONS[22]), ~30 px across, centred, plain paths (the HUD draws them every frame too):
// the nova's sun wheel, the sound wave's arcs, the flame's tongue, a missile and the stealth charge's decoy (a dashed ring round a small ship).
import { TAU } from '../core/math.js';
import { SONIC, FLAME, MISSILES, STEALTH, NOVA } from '../core/kinds.js';

const WAVES = [8, 14, 20]; // radii of the sound wave's arcs
const WAVE_SPAN = 0.75; // rad each side of straight up
const DASHES = 8;
const RAYS = 12; // rays of the nova's sun wheel
const RAY_FROM = 7; // px, where a ray starts and ends
const RAY_TO = 17;

export const ICONS22 = {
  [NOVA](g, color) { // a sun wheel: a disc ringed by rays
    g.strokeStyle = color;
    g.lineWidth = 3;
    g.lineCap = 'round';
    for (let i = 0; i < RAYS; i++) {
      const a = (i * TAU) / RAYS;
      g.beginPath();
      g.moveTo(Math.cos(a) * RAY_FROM, Math.sin(a) * RAY_FROM);
      g.lineTo(Math.cos(a) * RAY_TO, Math.sin(a) * RAY_TO);
      g.stroke();
    }
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, 0, 5, 0, TAU);
    g.fill();
  },
  [SONIC](g, color) {
    g.strokeStyle = color;
    g.lineWidth = 3.5;
    g.lineCap = 'round';
    for (const r of WAVES) {
      g.beginPath();
      g.arc(0, 12, r, -Math.PI / 2 - WAVE_SPAN, -Math.PI / 2 + WAVE_SPAN);
      g.stroke();
    }
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, 12, 3, 0, TAU);
    g.fill();
  },
  [FLAME](g, color) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, -16);
    g.quadraticCurveTo(14, -2, 10, 8);
    g.quadraticCurveTo(7, 16, 0, 16);
    g.quadraticCurveTo(-8, 16, -10, 8);
    g.quadraticCurveTo(-11, 0, -4, -6);
    g.quadraticCurveTo(-3, -1, 0, -16);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(0, 9, 4, 6, 0, 0, TAU);
    g.fill();
  },
  [MISSILES](g, color) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, -16); // the nose
    g.lineTo(6, -6);
    g.lineTo(6, 8);
    g.lineTo(11, 15); // the fins
    g.lineTo(0, 11);
    g.lineTo(-11, 15);
    g.lineTo(-6, 8);
    g.lineTo(-6, -6);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffffff';
    g.fillRect(-1.5, -6, 3, 10);
  },
  [STEALTH](g, color) {
    g.strokeStyle = color;
    g.lineWidth = 3;
    g.lineCap = 'butt';
    for (let i = 0; i < DASHES; i++) { // a dashed ring: the decoy's ghost
      g.beginPath();
      g.arc(0, 0, 15, (i * TAU) / DASHES, ((i + 0.55) * TAU) / DASHES);
      g.stroke();
    }
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, -8);
    g.lineTo(7, 7);
    g.lineTo(0, 4);
    g.lineTo(-7, 7);
    g.closePath();
    g.fill();
  },
};
