// A fingerprint of a world, for the one question replays ask: is this the same state? Everything
// that moves or counts goes in (positions rounded to 0.01 px, so float dust cannot tell two
// identical runs apart), including the rng state, which any divergence in the draws changes, and
// the bunker masks byte by byte (a Uint8Array does not survive JSON.stringify).

const round = (v) => Math.round(v * 100);

// cyrb53: 53 bits of a string, as 16 hex digits.
function digest(text) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

function maskSum(mask) {
  let h = 0;
  for (let i = 0; i < mask.length; i++) h = (Math.imul(h, 31) + mask[i]) | 0;
  return h;
}

const points = (list) => list.map((p) => `${round(p.x)},${round(p.y)}`);

// The lit fireworks fuses (world 14), when any: how many, then where, how deep and when each goes off.
const fuseParts = ({ twist }) =>
  (twist.fuses?.length ? [twist.fuses.length, ...twist.fuses.map((f) => `${round(f.x)},${round(f.y)},${f.depth},${round(f.at)}`)] : []);

// The breath (world 17), when it is that world: the countdown to the next one and how far the front has risen.
const breathParts = ({ twist }) => (twist.rise === undefined ? [] : [round(twist.timer), twist.rise === null ? '-' : round(twist.rise)]);

// World 19's bodies, when any: how many, then the id, place, flight, chain link and rebounds of each.
const bodyParts = ({ twist }) =>
  (twist.bodies?.length ? [twist.bodies.length, ...twist.bodies.map((b) => `${b.id},${round(b.x)},${round(b.y)},${b.fly},${b.link},${b.bonks}`)] : []);

// World 20's carbon copy, when it is that world: where it stands, then the path it has still to fly.
const echoParts = ({ twist }) =>
  (twist.path ? [twist.copy ? `${round(twist.copy.x)},${round(twist.copy.y)}` : '-', twist.path.length,
    ...twist.path.map((p) => `${round(p.x)},${round(p.y)},${p.fire}`)] : []);

// World 21's returning arrows, when any: which shots have turned (by their place in world.shots).
const quiverParts = ({ shots }) => {
  const turned = shots.flatMap((s, i) => (s.turned ? [i] : []));
  return turned.length ? ['q', ...turned] : [];
};

// A course (world 22), when it is that world: how far it has scrolled and how many entries have come up, the hold's clock and the
// death's beat (or '-'), how many abilities and burst marks there are, then each ground object's kind, place and hp, and each
// seed's place and time, then the line (world 22 from Leg 2, once the ship has drawn any, else nothing is added). Air craft are in
// world.aliens, so they are hashed already.
const lineParts = ({ line, pen }) => (line.length > 0
  ? ['line', line.length, ...line.map((s) => `${round(s.x1)},${round(s.y1)},${round(s.x2)},${round(s.y2)},${round(s.t)}${s.w === undefined ? '' : `,${round(s.w)},${s.n}`}${s.c === undefined ? '' : `,c${round(s.c)}`}`), pen ? `${round(pen.x)},${round(pen.y)}` : '-']
  : []);
// Leg 5's called dragon, while it flies, and how many have been called, once any has (Legs 1-4 add nothing).
const allyParts = ({ ally, called }) => [
  ...(called > 0 ? ['called', called] : []),
  ...(ally ? ['ally', round(ally.t), ally.path.length, ...points(ally.path), ally.wake.length, ...points(ally.wake)] : []),
];
// The thorn hedges that have paid their pickup (world 22), by row, once any has; else nothing is added.
const hedgeParts = ({ hedgesPaid }) => (hedgesPaid?.length ? ['hedges', ...hedgesPaid.map(round)] : []);
const burnPart = (o) => (o.burning > 0 ? `,b${round(o.burning)}` : ''); // the flame's afterburn left on it (flame.js); nothing while it is out, so no other world's hash moves

const courseParts = ({ course }) => {
  if (!course) return [];
  const { held, respawn, ground, seeds } = course;
  return ['course', round(course.dist), course.next, held ? round(held.t) : '-', respawn === null ? '-' : round(respawn),
    course.abilities.length, course.marks.length,
    ground.length, ...ground.map((g) => `${g.kind},${round(g.x)},${round(g.y)},${g.hp}${g.washed === undefined ? '' : `,${round(g.washed)}`}${g.rise === undefined ? '' : `,r${round(g.rise)}`}${burnPart(g)}`),
    seeds.length, ...seeds.map((s) => `${round(s.x)},${round(s.at)},${round(s.t)}`), ...lineParts(course), ...allyParts(course),
    ...(course.abilities.includes('lasso') ? ['lasso', round(course.lassoCool)] : []), // Leg 3's lasso rest, once held, else nothing is added
    ...(course.fire ? ['fire', round(course.fire.t), round(course.fire.x), round(course.fire.y), round(course.fire.a), course.fire.trail.length] : []),
    ...(course.kindled > 0 ? ['kindled', course.kindled] : []), // Leg 6's kindles, once any
    ...hedgeParts(course),
    ...(course.felled ? ['felled'] : [])]; // Leg 7's bird, once it has fallen
};

// World 22's arsenal, on the ship, when any of it is in play (a world without it adds nothing): the stealth charges and clock and where the decoy
// stands, the lock sweep (its time, cooldown and the ids marked), the super's meter and clock and the sound wave's rest, and the slot the super paused.
const slotParts = (p) => (p ? [p.power?.kind, round(p.power?.left ?? 0), p.reserve?.kind, round(p.reserve?.left ?? 0)] : ['-']);
const arsenalParts = ({ ship: s }) => {
  const { lock, decoy, paused } = s;
  if (!(s.stealthCharges || s.stealth || decoy || lock || s.meter || s.super || paused)) return [];
  return ['arsenal', s.stealthCharges, round(s.stealth), decoy ? points([decoy])[0] : '-',
    lock ? [round(lock.t), round(lock.cd), ...lock.ids].join(',') : '-', s.meter, round(s.super), round(s.arc), ...slotParts(paused)];
};

// The Kite Train's path and the dragon's coil (angle and bite wait), on the ship while the power runs; else nothing is added.
const trophyParts = ({ ship: s }) => (s.kitePath.length || s.coilA ? ['trophy', ...points(s.kitePath), ...(s.coilA ? ['coil', round(s.coilA), round(s.biteCool)] : [])] : []);

export function stateHash(world) {
  const { ship, boss } = world;
  const parts = [
    world.tick, world.state, world.score, world.hits, world.wave, world.combo.mult, world.rng.s,
    round(ship.x), round(ship.y), ship.lives, round(ship.invuln), ship.bombs, ship.power?.kind, round(ship.power?.left ?? 0),
    ship.reserve?.kind, round(ship.reserve?.left ?? 0),
    ...(ship.broadside > 0 ? [round(ship.broadside)] : []), // world 13's side guns; shut elsewhere, so nothing is added
    ...fuseParts(world), // world 14's lit fuses; none elsewhere, so nothing is added
    ...breathParts(world), // world 17's breath; no rise elsewhere, so nothing is added
    ...bodyParts(world), // world 19's bodies; none elsewhere, so nothing is added
    ...echoParts(world), // world 20's copy; no path elsewhere, so nothing is added
    ...quiverParts(world), // world 21's turned shots; none elsewhere, so nothing is added
    ...courseParts(world), // world 22's course; none elsewhere, so nothing is added
    ...arsenalParts(world), // world 22's arsenal; none elsewhere, so nothing is added
    ...trophyParts(world), // world 22's trophies; none elsewhere, so nothing is added
    world.aliens.length, ...world.aliens.map((a) => `${a.id},${round(a.x)},${round(a.y)},${a.hp},${a.mode}${burnPart(a)}`),
    world.shots.length, ...points(world.shots),
    world.bullets.length, ...points(world.bullets),
    world.pickups.length, ...world.pickups.map((p) => `${p.kind},${round(p.x)},${round(p.y)}`),
    ...world.bunkers.map((b) => maskSum(b.mask)),
    world.wrecks.length, round(world.slow), round(world.wind), world.saucer ? round(world.saucer.x) : '-',
    world.march ? round(world.march.clock) : '-',
  ];
  if (boss) {
    parts.push(round(boss.x), round(boss.y), round(boss.clock), round(boss.hp), boss.phase, round(boss.enter),
      boss.dying === null ? '-' : round(boss.dying), ...boss.parts.map((p) => round(p.hp)),
      ...boss.parts.flatMap((p) => (p.regrow ? [round(p.grow)] : []))); // regrow countdowns; none elsewhere, so nothing is added
  }
  return `${world.tick}:${world.score}:${digest(parts.join(';'))}`;
}
