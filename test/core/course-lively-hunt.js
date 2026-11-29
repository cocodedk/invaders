import { HEIGHT } from '../../src/core/kinds.js';
import { SPAWN_Y, inView } from '../../src/core/course-kinds.js';
import { RESPAWN_Y } from '../../src/core/course-check.js';
import { IDLE } from './world-kit.js';
import { steer } from './course-clear-kit.js';
import { pacing, ACTION_GAP_MAX } from './course-lively-kit.js';
import { LONE_GAP } from './course-fair-flats.js';

// The hunting pilot (world 22, trophies task 0): the clear kit's steer, but an air craft in view comes first, as a hand with auto-fire chases the creature it sees.
// A creature that dies at once leaves the screen bare sooner, so the flights that follow a lone creature (the owner halved its alone time, 2026-11-29)
// must be there. hunt(level) is pacing flown by it: [{ from, secs }].

// The leg's lone creatures: the air path that names them, how many come first, and the lantern grant after which the next one is new again.
export const LONE = {
  'w22-3': { path: 'flock', first: 2, grant: null },
  'w22-4': { path: 'train', first: 1, grant: 'brush' },
  'w22-5': { path: 'dragon', first: 1, grant: 'voice' },
  'w22-6': { path: 'phoenix', first: 1, grant: 'light' },
};

export function hunter(world) {
  const craft = world.aliens.filter((a) => a.hp > 0 && inView(a));
  const a = craft.reduce((best, o) => (best === null || o.y > best.y ? o : best), null);
  if (!a) return steer(world);
  return { ...IDLE, fire: true, target: { x: Math.round(a.x), y: RESPAWN_Y } };
}

export const hunt = (level) => pacing(level, hunter);

// The rows of the leg's lone creatures: the first `first` of the path, and the first after the grant's lantern.
export function lonely(level, spec = LONE[level.id]) {
  const { spawns } = level.course;
  const { path, first, grant } = spec;
  const all = spawns.filter((e) => e.kind === 'air' && e.path === path).sort((a, b) => a.at - b.at);
  const lantern = grant && spawns.find((e) => e.kind === 'checkpoint' && e.grants === grant);
  return [...all.slice(0, first), ...(lantern ? [all.find((e) => e.at > lantern.at)] : [])].filter(Boolean).map((e) => e.at);
}

// The stretches of hunt that begin within a screen of scroll after a lone creature comes up and are longer than ACTION_GAP_MAX.
export function aloneGaps(level, spec) {
  const rows = lonely(level, spec);
  return hunt(level).filter((g) => rows.some((at) => g.from >= at - SPAWN_Y && g.from <= at - SPAWN_Y + HEIGHT - SPAWN_Y && g.secs > ACTION_GAP_MAX));
}

// Rows: how far past the alone time (LONE_GAP) the first flight after a lone creature may come (the owner's halved alone time, 2026-11-29).
export const FOLLOW_SLACK = 120;

// One line per lone creature whose first later air craft or turret does not come in [at + LONE_GAP, at + LONE_GAP + FOLLOW_SLACK].
export function followGaps(level, spec) {
  const { spawns } = level.course;
  return lonely(level, spec).flatMap((at) => {
    const next = spawns.filter((e) => (e.kind === 'air' || e.kind === 'turret') && e.at > at).sort((a, b) => a.at - b.at)[0];
    const ok = next && next.at >= at + LONE_GAP && next.at <= at + LONE_GAP + FOLLOW_SLACK;
    return ok ? [] : [`follow: after the creature at ${at} the next flight is at ${next ? next.at : 'none'}, not in [${at + LONE_GAP}, ${at + LONE_GAP + FOLLOW_SLACK}]`];
  });
}
