import { TICK, ALIEN_R } from './kinds.js';
import { SHIP_SPEED } from './ship.js';
import { hurtAlien } from './aliens.js';
import { dropPickup } from './powerups.js';
import { awardFlat } from './scoring.js';
import { emit } from './util.js';
import { SPAWN_Y } from './course-kinds.js';
import { DRAGON_GAP } from './course-dragon.js';
import { washAt, cutAlien } from './course-run.js';

// Your voice (world 22, Leg 5 on): with the ability 'voice', a loop that closes round a hostile dragon's head (course-lasso.js) calls it, when no
// called dragon is flying. callDragon: the dragon's parts leave world.aliens quietly (hp 0, left, no kill), the call scores DRAGON_CALL_SCORE
// once and drops one pickup, course.called counts it and 'dragonCall' { x, y, poly } says so (poly the loop's points, flat as 'lasso' says them).
// The dragon is then the ally, course.ally = { t, parts, path, wake } (plain data, hashed while it flies, course.js and state-hash.js):
//   t      s it has flown since the call
//   path   the ship's positions, one a tick, the newest last, at most CALL_LAG s of them: the head makes for the oldest, never faster than
//          CALL_V, so a pointer jump does not yank it (only the ally is capped, never the ship, R68)
//   wake   the head's own positions, one a tick, the newest last: part i stands DRAGON_GAP s behind the one before it, as it did hostile
//   parts  where the dragon's parts stand now, { x, y }, the head first (read off the wake)
// For CALL_SECS each part stops the enemy bullets it touches (a laser passes), cuts the air craft it touches (a hostile dragon's body by any
// part, its head only by the ally's head, which folds it), and washes the ground under it (course-run.js washAt: once per WET_SECS an object).
// It never touches the ship. When CALL_SECS is up it climbs off the top of the screen and is gone. A respawn drops it (course-check.js).

export const CALL_SECS = 5; // s a called dragon flies with you
export const CALL_LAG = 0.3; // s of the ship's path the head trails behind
export const CALL_V = 0.85 * SHIP_SPEED; // px/s: the head's top speed, under the ship's, so it follows rather than teleports
export const CLIMB_V = 500; // px/s it climbs away at, once its time is up
export const DRAGON_CALL_SCORE = 1000; // points a call scores, flat
const LAG_TICKS = Math.round(CALL_LAG / TICK);
const GAP_TICKS = Math.round(DRAGON_GAP / TICK);
const REACH = ALIEN_R;

// The wake the called dragon had: its parts' places, DRAGON_GAP s apart, with the ticks between them on straight lines. Oldest first.
function wakeOf(parts) {
  if (parts.length === 1) return [{ ...parts[0] }]; // a head whose body is all cut away: a wake of one point
  const ticks = (parts.length - 1) * GAP_TICKS + 1; // a young dragon's and an elder's differ
  return Array.from({ length: ticks }, (_, k) => {
    const back = ticks - 1 - k; // ticks behind the head
    const i = Math.min(Math.floor(back / GAP_TICKS), parts.length - 2);
    const u = back / GAP_TICKS - i;
    const [a, b] = [parts[i], parts[i + 1]];
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
  });
}

const read = (wake) => Array.from({ length: Math.floor((wake.length - 1) / GAP_TICKS) + 1 }, (_, i) => ({ ...wake[wake.length - 1 - i * GAP_TICKS] }));

// The loop `poly` (the points, as the lasso holds them) has closed round `head`: its dragon is called.
export function callDragon(world, head, poly) {
  const { course, ship } = world;
  const group = world.aliens.filter((a) => a.group === head.group);
  const parts = group.map((a) => ({ x: a.x, y: a.y }));
  for (const a of group) Object.assign(a, { hp: 0, left: true });
  course.called += 1;
  course.ally = { t: 0, parts, path: [{ x: ship.x, y: ship.y }], wake: wakeOf(parts) };
  awardFlat(world, DRAGON_CALL_SCORE);
  dropPickup(world, head);
  emit(world, 'dragonCall', { x: head.x, y: head.y, poly: poly.flatMap((p) => [p.x, p.y]) });
}

const touches = (p, x, y, r) => (p.x - x) ** 2 + (p.y - y) ** 2 <= (REACH + r) ** 2;

// What part `i` at `p` does this tick.
function act(world, p, i) {
  for (const b of world.bullets) {
    if (b.life <= 0 || b.pattern === 'laser' || !touches(p, b.x, b.y, b.r)) continue;
    b.life = 0;
    b.near = true;
  }
  for (const a of world.aliens) {
    if (a.hp <= 0 || !touches(p, a.x, a.y, ALIEN_R)) continue;
    if (a.path === 'dragon' && a.i === 0 && i !== 0) continue; // a hostile head folds only before the ally's head
    if (a.path === 'dragon' && a.i === 0) hurtAlien(world, a, a.hp);
    else cutAlien(world, a);
  }
  washAt(world, p);
}

// One tick of the ally, `dt` the real time (it is the player's): the head moves, the wake and the parts follow, then every part acts.
export function stepAlly(world, dt) {
  const { course, ship } = world;
  const ally = course.ally;
  if (!ally) return;
  ally.t += dt;
  const head = ally.wake.at(-1);
  const flying = ally.t < CALL_SECS;
  ally.path.push({ x: ship.x, y: ship.y });
  if (ally.path.length > LAG_TICKS + 1) ally.path.shift();
  const to = flying ? ally.path[0] : { x: head.x, y: head.y - CLIMB_V * dt };
  const [dx, dy] = [to.x - head.x, to.y - head.y];
  const k = Math.min(1, ((flying ? CALL_V : CLIMB_V) * dt) / (Math.hypot(dx, dy) || 1));
  ally.wake.push({ x: head.x + dx * k, y: head.y + dy * k });
  ally.wake.shift(); // the wake keeps its length
  ally.parts = read(ally.wake);
  if (flying) ally.parts.forEach((p, i) => act(world, p, i));
  else if (ally.parts.every((p) => p.y <= SPAWN_Y)) course.ally = null;
}
