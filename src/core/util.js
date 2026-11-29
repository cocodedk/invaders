import { EPS } from './kinds.js';

// Small helpers every world module shares.

// A cleared or failed world is over and no longer moves.
export const finished = (world) => world.state === 'cleared' || world.state === 'failed';

// Queue an event for main to drain: { type, tick, ...fields }. The core only ever pushes.
export function emit(world, type, fields) {
  world.events.push({ type, tick: world.tick, ...fields });
}

// Did the key `down` just go down? The ship's field `held` remembers whether it was down last tick and is updated, so a key held since before
// (through a pause, a death, an intro) is no fresh press.
export function tap(ship, held, down) {
  const fresh = Boolean(down) && !ship[held];
  ship[held] = Boolean(down);
  return fresh;
}

// Keep the items of `list` that pass `keep`, in order, in place (the array stays the same object).
export function prune(list, keep) {
  let n = 0;
  for (const item of list) if (keep(item)) list[n++] = item;
  list.length = n;
}

// Fractional damage `amount` collects on `t.burn` and lands one point at a time through hurt(t) while the target is still `alive(t)`.
export function drain(t, amount, alive, hurt) {
  t.burn = (t.burn ?? 0) + amount;
  while (t.burn >= 1 - EPS && alive(t)) {
    t.burn -= 1;
    hurt(t);
  }
}

// Checks for plain data read back from storage: an object (not null, not an array), a whole number
// in 0..max, a finite score of at least 0.
export const isRecord = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
export const isCount = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
export const validScore = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
