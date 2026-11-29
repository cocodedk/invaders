import { recorder } from './aliens-bath-kit.js';
import { TICK } from '../core/world-kit.js';
import { rgba } from '../../src/ui/sprites.js';
import { LINE_COLOUR } from '../../src/ui/course-line-view.js';
import { drawLine } from '../../src/core/course-line.js';
import { createWorld } from '../../src/core/world.js';
import { levelById } from '../../src/core/levels.js';
import { drawCourseLine } from '../../src/ui/course-line-view.js';

// Helpers for the tests of your line as the view draws it (course-line-view.test.js, course-line-wash.test.js).
export const level = levelById('w22-2');
export const PATH_OPS = 'moveTo lineTo arc ellipse rect fillRect strokeRect roundRect'.split(' ');
export const GLIDE = 3; // px a tick the ship drifts while it draws: slow, so the ink in the line spans the whole of its life

// A ship that has the line, flown along a bend for `ticks` ticks, laid by the core's own drawLine.
export function inked(ticks) {
  const world = createWorld(level, level.seed);
  world.course.abilities.push('line');
  Object.assign(world.ship, { x: 300, y: 800, alive: true });
  for (let i = 0; i < ticks; i++) {
    world.ship.x += GLIDE;
    world.ship.y = 800 + 120 * Math.sin(i / 40);
    drawLine(world, TICK);
  }
  return world;
}

// A context that keeps, at each stroke, the style it had, where in the calls its path began and the points of it (a point for each moveTo and lineTo
// since beginPath), and counts every state it was given (a style, a width, a cap, a save).
export function inkwell() {
  const r = recorder();
  const strokes = [];
  let path = [];
  let from = 0;
  let sets = 0;
  const ctx = new Proxy(r.ctx, {
    get: (o, k) => {
      if (k === 'beginPath') return () => { path = []; from = r.calls.length; };
      if (k === 'moveTo' || k === 'lineTo') return (x, y) => { path.push([k, x, y]); o[k](x, y); };
      if (k === 'save' || k === 'restore') return () => { sets++; o[k](); };
      if (k === 'stroke') return () => { strokes.push({ style: o.strokeStyle, width: o.lineWidth, path, from }); o.stroke(); };
      return o[k];
    },
    set: (o, k, v) => { sets++; o[k] = v; return true; },
  });
  return { ctx, calls: r.calls, strokes, sets: () => sets };
}
export const INK = rgba(LINE_COLOUR, '').slice(0, -1); // a stroke style of the line, up to its alpha
export const inkOf = ({ strokes }) => strokes.filter(({ style }) => style.startsWith(INK)); // the graphite strokes, one a run
export const alphaOf = (style) => +/^rgba\([^)]*,\s*([\d.]+)\)$/.exec(style)[1];
export const drawn = (world) => {
  const w = inkwell();
  drawCourseLine(w.ctx, world.course);
  return w;
};

