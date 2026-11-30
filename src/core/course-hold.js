import { EPS, HUD_BOTTOM } from './kinds.js';
import { emit } from './util.js';
import { spawnAir } from './course-air.js';
import { spawnElder } from './course-dragon.js';
import { spawnElderPhoenix, clearElderAsh, ELDER_PHOENIX_TOP } from './course-elder-phoenix.js';
import { spawnGround, GROUND_R } from './course-ground.js';
import { spawnBird, isBirdHold } from './course-bird.js';
import { SPAWN_Y } from './course-kinds.js';

// The end hold (world 22): the scroll stops until every gate of the hold is broken. A hold is a spawn entry
//   { kind: 'hold', at, targets: [{ x, dy, hp }], flights: [{ t, role, path, x, pattern }], period }
// Its targets come up with the entry as ground objects of kind 'gate' (course-ground.js), each at `at + dy`, so `dy` is how far
// up the course it stands from the hold's anchor (a gate's hp is its target's, and its `holdId` is the entry's index in the
// level's spawns). When the anchor comes to HOLD_Y (`dist` reaches `at + HOLD_Y - SPAWN_Y`) course.held becomes
// { holdId, t: 0 } and `dist` stands still (course.js), which is also how the gates stand: their y comes from `dist`. The
// stop is within a tick of the line, never moved back. `t` is the clock of the hold in s since the stop, in the enemy time
// of the tick (bullet time slows it, as it slows the air craft and the turrets). Since `dist` is still, the hold brings its own
// air craft: a flight comes at its `t` and again every `period` s (a pure function of the clock, so `held` is
// all the state it takes), as the air craft its role, path, x and pattern name (course-air.js), while fewer than
// HOLD_FLIGHTS_MAX are alive. A flight that comes when the sky is full is lost, not kept for later. When no gate of the
// hold is left (the ship's shots and beam, the ground weapon and the bomb hurt them like any target, course-ground.js) the hold breaks: 'holdBreak',
// `held` is null and the scroll goes on. A hold whose gates are all broken before the scroll reaches it never stops the scroll, but it
// breaks all the same: 'holdBreak' on the tick its last gate falls (a gate at hp 0 is still on course.ground when stepHold runs, course.js
// dropping it at the end of the tick). A break floods the valley with colour (the fx), which washes the sky clean: washAway, which course.js
// calls once the turrets have fired that tick, takes every enemy bullet and every air craft away with no kill, no score and no drop, so the
// run-out past the last gate is safe.
// A hold with `elder: true` (Leg 5's Bell Mole) also brings one elder dragon when the scroll stops (course-dragon.js spawnElder), circling the centre of
// its gates (and `elder: 'phoenix'`, Leg 6's Great Kiln, one elder phoenix, course-elder-phoenix.js, with its heap going with the break); a dragon counts as one flight, its head, and while the elder (or a dragon the player called) flies no flight of the hold comes.
// A hold with `elder: 'bird'` (Leg 7's finale) has no gates (`targets: []`): the scroll stops at it all the same and the bird comes (course-bird.js);
// the hold breaks when the bird's body falls, and course.felled is true from then on. Its flights keep coming while the bird flies, and each group of
// parts (the bird, a flock, a train) counts as one flight.
// The data rules (a check on the level's data should hold them): `period` > 0; a gate must be where the ship can hurt it
// when the scroll stops, on the screen, clear of the HUD's panels and in the band (`dy` in [0, GATE_DY_MAX]), and a hold has a gate at all (a bird hold has none); a hold's entry comes up beyond the screen a
// checkpoint saw (course-check.js), so a respawn spawns it again whole; and a level's length is at least where its last hold
// stops the scroll (a shorter one clears before the hold is reached), and exactly that plus END_RUN when the level ends on the hold: the
// scroll goes on END_RUN px after the hold breaks, and the level clears there (a length that is the stop itself clears on the tick the hold
// breaks, which the engine does but a leg's data does not ask for).

export const HOLD_Y = 300; // screen y the hold's anchor stands at when the scroll stops: well up the screen, in the ship's reach
export const HOLD_FLIGHTS_MAX = 6; // air craft alive at most while a hold stands, the level's own and the hold's together
export const GATE_DY_MAX = HOLD_Y - HUD_BOTTOM - GROUND_R; // px up the course a gate may stand from the anchor: the highest, at the stop, has its top edge on the HUD's line (the panels end at HUD_BOTTOM), never behind it

export const ELDER_PHOENIX_DY_MAX = HOLD_Y - ELDER_PHOENIX_TOP; // px: the most the mean `dy` of the gates of a hold with `elder: 'phoenix'` may be, so that the elder's highest part stays on the screen

export const stopAt = (e) => e.at + HOLD_Y - SPAWN_Y; // the dist at which the hold entry `e` stops the scroll
const gateStands = (course, id) => course.ground.some((g) => g.kind === 'gate' && g.holdId === id && g.hp > 0);
// A hold none of whose gates stands, with a gate of it lying broken on the list, and that the scroll has not stopped at: it fell early.
function fellEarly(world) {
  const { course } = world;
  const ids = [];
  for (const g of course.ground) {
    if (g.kind !== 'gate' || g.hp !== 0 || g.holdId === course.held?.holdId || ids.includes(g.holdId)) continue;
    if (!gateStands(course, g.holdId)) ids.push(g.holdId);
  }
  for (const holdId of ids) emit(world, 'holdBreak', { holdId });
  return ids.length > 0;
}

// The flood of a break washes the sky clean: the enemy bullets and the air craft that are left, silently (no score, no kill, no drop).
export function washAway(world) {
  world.bullets.length = 0;
  world.aliens.length = 0;
}

// A dragon is one flight, its head (Leg 5), and a phoenix is one, its body (Leg 6).
// Under a bird hold every group (a flock's motes, a train's kites, the bird's parts) is one flight, however many of its members live.
const oneFlight = (a) => (a.path !== 'dragon' && a.path !== 'phoenix') || a.i === 0;
function airborne(world, bird) {
  const live = world.aliens.filter((a) => a.mode === 'path' && a.hp > 0);
  if (!bird) return live.filter(oneFlight).length;
  const groups = [];
  for (const a of live) if (a.group !== undefined && !groups.includes(a.group)) groups.push(a.group);
  return live.filter((a) => a.group === undefined).length + groups.length;
}
const birdFlies = (world) => world.aliens.some((a) => a.path === 'bird' && a.i === 0 && a.hp > 0);
// A hold with an elder lets no other flight come while the elder flies, nor while a dragon the player called flies with them.
const elderBusy = (world, e) => (e.elder === true || e.elder === 'phoenix') && (world.course.ally !== null || world.aliens.some((a) => a.elder && a.i === 0 && a.hp > 0));
// The elder circles the centre of the hold's gates, as they stand when the scroll stops (the anchor at HOLD_Y).
const elderOrbit = (e) => ({ x: e.targets.reduce((s, t) => s + t.x, 0) / e.targets.length, y: HOLD_Y - e.targets.reduce((s, t) => s + t.dy, 0) / e.targets.length });

// How often the flight `f` has come by `t` s into the hold: at its own t, then every `period`, EPS early at most.
const comings = (f, t, period) => (t + EPS < f.t ? 0 : Math.floor((t + EPS - f.t) / period) + 1);

// Has the leg's last hold broken? Its entry has come up (a respawn that takes the leg back before it says no) and no gate of it stands (a bird hold: its bird fell). From
// then on the leg only runs out its END_RUN px of scroll and clears at its length, so a death can no longer send it back: the clear wins
// (course-check.js stepRespawn). A pure function of the world, so a snapshot and a replay say the same.
export function lastHoldBroken(world) {
  const id = world.level.course.spawns.findLastIndex((e) => e.kind === 'hold');
  if (id < 0 || world.course.next <= id) return false;
  return isBirdHold(world.level.course.spawns[id]) ? world.course.felled === true : !gateStands(world.course, id);
}

// The gates of the hold entry `e`, the `id`-th of the level's spawns (course.js hands it over on the tick its `at` comes up).
export function spawnHold(world, e, id) {
  for (const t of e.targets) spawnGround(world, { kind: 'gate', at: e.at + t.dy, x: t.x, hp: t.hp, holdId: id });
}

// One tick of a hold, `slow` being the enemy time of the tick (it answers whether a hold broke, early or standing, for washAway): the scroll that has come to a hold with a gate left stops
// there; then the clock runs, the hold breaks when its last gate has, and the flights that have come up spawn (an
// air craft spawned this tick stands at its start until the next one). course.js calls this after the seeds, so the
// tick a seed or a bomb breaks the last gate is the tick the hold breaks.
export function stepHold(world, slow) {
  const { course } = world;
  const early = fellEarly(world);
  let before = -Infinity; // the clock a tick ago: before the stop no flight has come
  if (course.held) {
    before = course.held.t;
    course.held.t += slow;
  } else {
    const { spawns } = world.level.course;
    const g = course.ground.find((o) => o.kind === 'gate' && o.hp > 0 && course.dist >= stopAt(spawns[o.holdId]));
    const holdId = g ? g.holdId : spawns.findIndex((e, i) => i < course.next && isBirdHold(e) && !course.felled && course.dist >= stopAt(e));
    if (holdId < 0) return early;
    course.held = { holdId, t: 0 };
    if (spawns[holdId].elder === true) spawnElder(world, elderOrbit(spawns[holdId]));
    if (spawns[holdId].elder === 'phoenix') spawnElderPhoenix(world, elderOrbit(spawns[holdId]));
    if (isBirdHold(spawns[holdId])) spawnBird(world);
  }
  const { held } = course;
  const entry = world.level.course.spawns[held.holdId];
  const bird = isBirdHold(entry);
  if (bird ? !birdFlies(world) : !gateStands(course, held.holdId)) {
    emit(world, 'holdBreak', { holdId: held.holdId });
    clearElderAsh(world);
    course.held = null;
    if (bird) course.felled = true;
    return true;
  }
  const { flights, period } = entry;
  for (const f of elderBusy(world, entry) ? [] : flights) {
    const n = comings(f, held.t, period) - comings(f, before, period); // a period of 0 or less gives Infinity or NaN: the cap ends it
    for (let i = 0; i < n && airborne(world, bird) < HOLD_FLIGHTS_MAX; i++) spawnAir(world, f);
  }
  return early;
}
