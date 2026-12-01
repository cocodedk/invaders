// World 22's four guns on screen: the boomerang's spinning blade and the drones round the glider (arsenal-view.js calls drawGuns, under the
// ship), and the chain lightning's strokes (fx-view.js calls drawChainArcs; fx.arcs, fx/react-guns.js). The blade and a drone are one cached
// sprite each; the lightning is two plain strokes, its middles swinging off the straight line as it flickers out. No gradient, no shadow blur.
import { cached } from './sprites.js';
import { TAU } from '../core/math.js';
import { dronesOf } from '../core/drones.js';
import { BOOMERANG_R } from '../core/boomerang.js';
import { PAL } from './wander-kit.js';

export const GUNS_ART = { blade: '#a8692e', drone: '#3f6f52', light: '#ffd98a', bolt: '#2aa7e6', boltCore: '#ffffff', edge: PAL.pencil }; // warm, green and azure: none the enemy's violet
export const BLADE_SPIN = 14; // rad/s the blade turns at
export const BLADE_PX = 2 * BOOMERANG_R + 8; // px: the blade's sprite
export const DRONE_PX = 26; // px: a drone's sprite
export const ARC_JAG = 12; // px a lightning segment's middle swings off the straight line at most
export const ARC_FLICKER = 40; // how fast it swings, by the arc's life
export const ARC_WIDTHS = [7, 2.5]; // px: the outer stroke and the core

const ARM = [[0, 0], [-0.95, -0.25], [-0.85, -0.55], [0, -0.22], [0.85, -0.55], [0.95, -0.25]]; // the blade, a V of two arms, in units of half its sprite

const bladeSprite = () => cached('gunBlade', BLADE_PX, BLADE_PX, (g, w) => {
  const h = w / 2;
  g.translate(h, h * 1.15);
  for (const [colour, grow] of [[GUNS_ART.edge, 1.12], [GUNS_ART.blade, 1]]) {
    g.fillStyle = colour;
    g.beginPath();
    ARM.forEach(([x, y], i) => (i ? g.lineTo(x * h * grow, y * h * grow) : g.moveTo(x * h * grow, y * h * grow)));
    g.closePath();
    g.fill();
  }
});

const droneSprite = () => cached('gunDrone', DRONE_PX, DRONE_PX, (g, w) => {
  const h = w / 2;
  g.fillStyle = GUNS_ART.edge;
  g.beginPath();
  g.arc(h, h, h - 1, 0, TAU);
  g.fill();
  g.fillStyle = GUNS_ART.drone;
  g.beginPath();
  g.arc(h, h, h - 3, 0, TAU);
  g.fill();
  g.fillStyle = GUNS_ART.light;
  g.beginPath();
  g.arc(h, h, h / 3, 0, TAU);
  g.fill();
});

export function drawGuns(ctx, world) {
  const blade = bladeSprite();
  for (const p of world.shots) {
    if (p.boom === undefined) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.boom * BLADE_SPIN);
    ctx.drawImage(blade, -BLADE_PX / 2, -BLADE_PX / 2);
    ctx.restore();
  }
  const drone = droneSprite();
  for (const d of dronesOf(world.ship, world.tick)) ctx.drawImage(drone, d.x - DRONE_PX / 2, d.y - DRONE_PX / 2);
}

// A jagged line through the points: each segment bent at its middle, the bend swinging with the arc's life.
function jagged(ctx, points, life) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const swing = ARC_JAG * Math.sin(i * 7.3 + life * ARC_FLICKER);
    ctx.lineTo((a.x + b.x) / 2 - ((b.y - a.y) / len) * swing, (a.y + b.y) / 2 + ((b.x - a.x) / len) * swing);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
}

export function drawChainArcs(ctx, fx) {
  if (!fx.arcs?.length) return;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const arc of fx.arcs) {
    ctx.globalAlpha = arc.life / arc.max;
    [GUNS_ART.bolt, GUNS_ART.boltCore].forEach((colour, k) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = ARC_WIDTHS[k];
      jagged(ctx, arc.points, arc.life);
    });
  }
  ctx.restore();
}
