import { ALIEN_R } from './kinds.js';
import { hurtAlien } from './aliens.js';
import { liveParts, hurtPart } from './boss-hit.js';
import { hurtGround, TURRET_PATTERN } from './course-ground.js';
import { hurtable, reachOf } from './course-shots.js';
import { BULLET_HP, hurtBullet } from './course-cut.js';
import { SONIC_LIFE, SONIC_THICK, halfWidth } from './sonic.js';

// What the sound wave's arc hurts (sonic.js has its numbers). The arc is a world.shots entry { pattern: 'sonic', hit, ... } that no other
// shot rule touches (collide.js, boss-hit.js, course-cut.js and course-shots.js skip it). sonicHits, one call a tick after collide.js,
// hurts every air craft, boss part and ground target it crosses once, s.dmg (a ground target in view only, as every ground hit;
// `hit` keeps what it has hurt, by kind and id, an array), and breaks every enemy bullet it crosses that a gun shot can break, except
// the heavy shot (a turret's, a dragon's breath), which it passes. A bullet it breaks is a cut, as a gun shot's would be (course-cut.js).
// The arc is a thin bar SONIC_THICK px deep across its width (r is half of it).

const isArc = (s) => s.pattern === 'sonic';

// Did the arc `s`, which flew from y `py` to where it is, cross a thing at (tx, ty) that reaches (rx, ry) from its centre?
const crosses = (s, py, tx, ty, rx, ry) =>
  Math.abs(tx - s.x) <= s.r + rx && ty + ry >= Math.min(py, s.y) - SONIC_THICK / 2 && ty - ry <= Math.max(py, s.y) + SONIC_THICK / 2;

// `key` says what it is (a kind and an id) so an air craft's id and a ground object's cannot meet.
function strike(s, key, hurt) {
  if (s.hit.includes(key)) return;
  s.hit.push(key);
  hurt();
}

function sweep(world, s, py) {
  for (const a of world.aliens) {
    if (a.hp > 0 && crosses(s, py, a.x, a.y, ALIEN_R, ALIEN_R)) strike(s, `a${a.id}`, () => hurtAlien(world, a, s.dmg));
  }
  for (const p of liveParts(world)) {
    if (crosses(s, py, p.x, p.y, p.w / 2, p.h / 2)) strike(s, `p${p.id}`, () => hurtPart(world, p, s.dmg, s));
  }
  for (const g of world.course?.ground ?? []) {
    if (!hurtable(g)) continue;
    const reach = reachOf(g);
    if (crosses(s, py, g.x, g.y, reach.x, reach.y)) strike(s, `g${g.id}`, () => hurtGround(world, g, s.dmg));
  }
  for (const b of world.bullets) {
    if (b.life > 0 && b.pattern !== TURRET_PATTERN && Object.hasOwn(BULLET_HP, b.pattern) && crosses(s, py, b.x, b.y, b.r, b.r)) {
      hurtBullet(world, b, b.hp ?? BULLET_HP[b.pattern]);
    }
  }
}

// One tick, after collide.js: each live arc widens with its age, then hurts what it crossed on its way this tick. `dt` is real time.
export function sonicHits(world, dt) {
  for (const s of world.shots) {
    if (!isArc(s) || s.life <= 0) continue;
    s.r = halfWidth(Math.min(1, 1 - s.life / SONIC_LIFE));
    sweep(world, s, s.y - s.vy * dt);
  }
}
