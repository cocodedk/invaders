import { hurtAlien } from '../../src/core/aliens.js';
import { launched, col } from './course-kit.js';
import { levelById } from '../../src/core/levels.js';
import { step, seconds } from './world-kit.js';

// Shared by the ash tests (world 22, Leg 6): a phoenix flown, its body downed, and the heap it leaves.
export const X = col(0.5);
export const SPEED = levelById('w22-6').course.speed; // the leg's own scroll: the ash is tested at the speed it is flown at
export const ENTRY = { kind: 'air', at: 0, role: 'a', path: 'phoenix', x: X, pattern: 'rain' };
export const heaps = (w) => w.course.ground.filter((g) => g.kind === 'ash');
export const birds = (w) => w.aliens.filter((a) => a.path === 'phoenix' && a.hp > 0);

// A phoenix flown for `secs`, ship unhurtable and gun jammed, its body downed: the tick after, the heap stands where the body was.
export function folded(secs = 1, speed = SPEED) {
  const w = launched([ENTRY], { starts: ['line'], speed });
  w.ship.invuln = Infinity;
  w.ship.cooldown = Infinity;
  seconds(w, secs);
  const body = w.aliens[0];
  const at = { x: body.x, y: body.y, x0: body.x0 };
  hurtAlien(w, body, body.hp);
  w.events.length = 0;
  step(w);
  return { w, at };
}
export const drained = (w, secs) => {
  const out = [];
  for (let i = 0; i < Math.round(secs * 60); i++) {
    step(w);
    out.push(...w.events);
    w.events.length = 0;
  }
  return out;
};

