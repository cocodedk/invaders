// World 22's four new guns' pickup icons (pickup-skins.js ICONS[22]), ~30 px across, centred, plain paths (the HUD draws them every frame
// too): the chain lightning's forked bolt, the ricochet's bouncing path, the boomerang's blade and the drones round a glider.
import { TAU } from '../core/math.js';
import { CHAIN, RICOCHET, BOOMERANG, DRONES } from '../core/kinds.js';

const BOLT = [[4, -16], [-6, -1], [2, -1], [-4, 16], [8, -3], [0, -3]]; // the lightning bolt's outline
const BOUNCE = [[-14, 14], [-6, -12], [2, 8], [10, -10]]; // the ricochet's path, wall to wall, up the icon
const ARROW = 6; // px: the ricochet's arrowhead
const BARB = 2.4; // rad: each barb of the arrowhead off its point
const BLADE = [[-15, 6], [-2, -14], [3, -12], [-8, 4], [12, 6], [13, 11], [-12, 11]]; // a boomerang's two arms
const ORBIT = 13; // px: the drones' circle
const DRONE = 4.5; // px: a drone's radius
const GLIDER = [[0, -6], [5, 5], [0, 3], [-5, 5]]; // the glider the drones circle

const fillPath = (g, pts) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};

export const GUN_ICONS = {
  [CHAIN](g, color) {
    g.fillStyle = color;
    fillPath(g, BOLT);
  },
  [RICOCHET](g, color) {
    g.strokeStyle = color;
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    BOUNCE.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    const [[x0, y0], [x1, y1]] = BOUNCE.slice(-2);
    const a = Math.atan2(y1 - y0, x1 - x0);
    g.fillStyle = color;
    fillPath(g, [0, BARB, -BARB].map((d) => [x1 + Math.cos(a + d) * ARROW, y1 + Math.sin(a + d) * ARROW]));
  },
  [BOOMERANG](g, color) {
    g.fillStyle = color;
    fillPath(g, BLADE);
  },
  [DRONES](g, color) {
    g.strokeStyle = color;
    g.lineWidth = 1.5;
    g.setLineDash([3, 3]);
    g.beginPath();
    g.arc(0, 0, ORBIT, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = color;
    fillPath(g, GLIDER);
    for (const a of [-Math.PI / 4, (3 * Math.PI) / 4]) {
      g.beginPath();
      g.arc(Math.cos(a) * ORBIT, Math.sin(a) * ORBIT, DRONE, 0, TAU);
      g.fill();
    }
  },
};
