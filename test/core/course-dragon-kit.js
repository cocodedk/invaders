import { launched, col } from './course-kit.js';
import { seconds } from './world-kit.js';

// Shared by the Margin Dragons' tests (world 22, Leg 5): a dragon entry coiling over a quiet-or-not course world, its ship unhurtable.
export const X = col(0.5);
export const ENTRY = { kind: 'air', at: 0, role: 'u', path: 'dragon', x: X, pattern: 'heavy' };
export const parts = (w) => w.aliens.filter((a) => a.path === 'dragon' && a.hp > 0);
export const dist = (p, c) => Math.hypot(p.x - c.x, p.y - c.y);
export const flown = (secs = 0, o = {}) => {
  const w = launched([ENTRY], { starts: ['line', 'lasso', 'brush'], ...o });
  w.ship.invuln = Infinity;
  w.ship.cooldown = Infinity;
  seconds(w, secs);
  return w;
};
