// World 22's four guns on screen: the boomerang's spinning blade and the drones round the glider (arsenal-view.js calls drawGuns, under the
// ship), and the chain lightning's strokes (fx-view.js calls drawChainArcs; fx.arcs, fx/react-guns.js). The blade and a drone are one cached
// sprite each; the lightning is two plain strokes, its middles swinging off the straight line as it flickers out. No gradient, no shadow blur.
import { cached } from './sprites.js';
import { TAU } from '../core/math.js';
import { dronesOf } from '../core/drones.js';
import { BOOMERANG_R } from '../core/boomerang.js';
import { PAL } from './wander-kit.js';
import { poly } from './glass-kit.js';
import W22 from './looks/w22.js';

const GUNS_ART = { blade: W22.power.boomerang, drone: W22.power.drones, light: '#ffd98a', bolt: W22.power.chain, boltCore: '#ffffff', edge: PAL.pencil }; // each gun's own tint (looks/w22.js): none the enemy's violet
const BLADE_SPIN = 14; // rad/s the blade turns at
const BLADE_PX = 2 * BOOMERANG_R + 8; // px: the blade's sprite
const DRONE_PX = 26; // px: a drone's sprite
const ARC_JAG = 12; // px a lightning segment's middle swings off the straight line at most
const ARC_FLICKER = 40; // how fast it swings, by the arc's life
const ARC_STROKES = [[GUNS_ART.bolt, 7], [GUNS_ART.boltCore, 2.5]]; // the lightning's outer stroke and its core: colour, px wide
const ARC_PHASE = 7.3; // rad between two segments' swings, so neighbours bend apart

const ARM = [[0, 0], [-0.95, -0.25], [-0.85, -0.55], [0, -0.22], [0.85, -0.55], [0.95, -0.25]]; // the blade, a V of two arms, in units of half its sprite

const bladeSprite = () => cached('gunBlade', BLADE_PX, BLADE_PX, (g, w) => {
  const h = w / 2;
  g.translate(h, h * 1.15);
  for (const [colour, grow] of [[GUNS_ART.edge, 1.12], [GUNS_ART.blade, 1]]) {
    g.fillStyle = colour;
    poly(g, ARM.map(([x, y]) => [x * h * grow, y * h * grow]));
    g.fill();
  }
});

const droneSprite = () => cached('gunDrone', DRONE_PX, DRONE_PX, (g, w) => {
  const h = w / 2;
  for (const [colour, r] of [[GUNS_ART.edge, h - 1], [GUNS_ART.drone, h - 3], [GUNS_ART.light, h / 3]]) { // its rim, its body, its light
    g.fillStyle = colour;
    g.beginPath();
    g.arc(h, h, r, 0, TAU);
    g.fill();
  }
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

// A jagged path through the points (not stroked): each segment bent at its middle, the bend swinging with the arc's life.
function jagged(ctx, points, life) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const swing = ARC_JAG * Math.sin(i * ARC_PHASE + life * ARC_FLICKER);
    ctx.lineTo((a.x + b.x) / 2 - ((b.y - a.y) / len) * swing, (a.y + b.y) / 2 + ((b.x - a.x) / len) * swing);
    ctx.lineTo(b.x, b.y);
  }
}

export function drawChainArcs(ctx, fx) {
  if (!fx.arcs?.length) return;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const arc of fx.arcs) {
    ctx.globalAlpha = arc.life / arc.max;
    jagged(ctx, arc.points, arc.life);
    for (const [colour, width] of ARC_STROKES) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  ctx.restore();
}
