// World 22's guns on screen: the drones round the glider (arsenal-view.js calls drawGuns, under the ship), and the chain lightning's strokes
// (fx-view.js calls drawChainArcs; fx.arcs, fx/react-guns.js: one a fork). A drone is one cached sprite; the lightning is two plain strokes, its joints swinging off the straight line as it flickers out. No gradient, no shadow blur.
import { cached, line } from './sprites.js';
import { TAU } from '../core/math.js';
import { dronesOf } from '../core/drones.js';
import { PAL } from './wander-kit.js';
import W22 from './looks/w22.js';

const DRONE_PX = 26; // px: a drone's sprite
const ARC_JAG = 12; // px a lightning segment's middle swings off the straight line at most
const ARC_FLICKER = 40; // how fast it swings, by the arc's life
const ARC_STROKES = [[W22.power.chain, 7], ['#ffffff', 2.5]]; // the lightning's outer stroke (its gun's tint, looks/w22.js: never the enemy's violet) and its core: colour, px wide
const ARC_PHASE = 7.3; // rad between two pieces' swings, so neighbours bend apart
const ARC_STEP = 40; // px: each segment is cut into pieces about this long, each bent off the straight line, so a long fork crackles

const droneSprite = () => cached('gunDrone', DRONE_PX, DRONE_PX, (g, w) => {
  const h = w / 2;
  for (const [colour, r] of [[PAL.pencil, h - 1], [W22.power.drones, h - 3], ['#ffd98a', h / 3]]) { // its rim, its body (its gun's tint), its light
    g.fillStyle = colour;
    g.beginPath();
    g.arc(h, h, r, 0, TAU);
    g.fill();
  }
});

export function drawGuns(ctx, world) {
  const ds = dronesOf(world.ship, world.tick);
  if (ds.length === 0) return;
  const drone = droneSprite();
  for (const d of ds) ctx.drawImage(drone, d.x - DRONE_PX / 2, d.y - DRONE_PX / 2);
}

// A jagged path through the points (not stroked): each segment cut into pieces about ARC_STEP long (two at least), every joint between them
// bent off the straight line, the bends swinging with the arc's life.
function jagged(ctx, points, life) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  let k = 0; // the joints so far, so each bends its own way
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const n = Math.max(2, Math.round(len / ARC_STEP));
    for (let j = 1; j < n; j++) {
      const swing = ARC_JAG * Math.sin(++k * ARC_PHASE + life * ARC_FLICKER);
      ctx.lineTo(a.x + ((b.x - a.x) * j) / n - ((b.y - a.y) / len) * swing, a.y + ((b.y - a.y) * j) / n + ((b.x - a.x) / len) * swing);
    }
    ctx.lineTo(b.x, b.y);
  }
}

export function drawChainArcs(ctx, fx) {
  if (!fx.arcs?.length) return;
  ctx.save();
  for (const arc of fx.arcs) {
    ctx.globalAlpha = arc.life / arc.max;
    jagged(ctx, arc.points, arc.life);
    for (const [colour, width] of ARC_STROKES) line(ctx, colour, width);
  }
  ctx.restore();
}
