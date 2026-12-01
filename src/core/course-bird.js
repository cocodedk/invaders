import { MID_X } from './kinds.js';
import { ROLE } from './levels-2.js';
import { addBullets, emitEnemyFire, MAX_BULLETS } from './aliens.js';
import { RAIN_R, BULLET_LIFE } from './patterns.js';
import { emit } from './util.js';
import { clamp } from './math.js';
import { SHOT_SECS, ellipsePos, ellipseRate, due } from './course-kinds.js';
import { pathCraft, foldGroup } from './course-flock.js';

// The Thirty-Feather Bird (world 22, Leg 7), the finale of the Last Page: a hold with `elder: 'bird'` and no gates (`targets: []`) brings it on the
// tick the scroll stops, and the hold breaks when its body falls (course-hold.js). Its BIRD_N parts sit in world.aliens with the path 'bird', each
// carrying `elder: true` and its place `i` in the group: the body i = 0, the head i = 1 (below it, toward the glider), the wings i = 2 to 7 (BIRD_WING_DX,
// twice and three times that either side, i = 2, 4 and 6 to the right, 3, 5 and 7 to the left, so the discs reach the drawn wingtips) and the tail fan i = 8 (above it). Only the body's clock t runs: every part stands at birdParts(t)[i],
// a pure function of t, so no rng is drawn. The body falls down the ellipse's right edge to BIRD_ORBIT's row, then circles it for good; at or
// below half its hp (raging) its clock runs BIRD_RAGE times as fast and its fans are denser. It fans BIRD_FAN_N 'rain' shots straight down every
// BIRD_FAN_COOL s while it is in view, the first BIRD_FAN_WIND s after it comes in. The feathers the view draws are read off the body's hp
// (feathersLeft). Downed (the body at 0) every part folds with one 'birdFall' { x, y } and nothing drops. Only damage fells it: a ram costs the
// ship a hit and leaves the part whole (collide.js), and a loop, wet ink, a called dragon and the firebird's ring pass it by.

export const BIRD_N = 9; // parts: the body, the head, six wings and the tail fan
export const BIRD_ORBIT_Y = 380; // px: the screen row the bird circles round, over the band and below the HUD
export const BIRD_ORBIT = { x: MID_X, y: BIRD_ORBIT_Y };
export const BIRD_RX = 600; // px: half the ellipse's width
export const BIRD_RY = 150; // px: half its height
export const BIRD_VY = 240; // px/s it comes down at
export const BIRD_V = 260; // px/s along the ellipse, about
export const BIRD_W = ellipseRate(BIRD_V, BIRD_RX, BIRD_RY); // rad/s it circles at
export const BIRD_RAGE = 1.6; // how much faster its clock runs at or below half its hp
export const BIRD_WING_DX = 80; // px the inner wings sit from the body; the middle ones twice that, the outer ones three times
export const BIRD_WINGS = 6; // parts 2 to 7 are wings, three a side
export const BIRD_HEAD_DY = 60; // px the head sits below the body
export const BIRD_TAIL_DY = 70; // px the tail fan sits above the body
export const FEATHERS = 30; // feathers on the bird: one falls each time the body loses BIRD_HP / FEATHERS
export const BIRD_HP_SECS = 40; // s of steady fire that fell the bird
export const BIRD_HP = FEATHERS * Math.round(BIRD_HP_SECS / SHOT_SECS / FEATHERS); // hp of the body: a whole number of feathers
export const BIRD_PART_SECS = 4; // s of steady fire that break a wing, the head or the tail
export const BIRD_PART_HP = Math.round(BIRD_PART_SECS / SHOT_SECS);
export const BIRD_FAN_N = 5; // rain shots a fan
export const BIRD_FAN_N_RAGE = 9; // rain shots a fan at or below half hp
export const BIRD_FAN_SPREAD = 1.4; // rad the fan spans, about straight down
export const BIRD_FAN_COOL = 2.2; // s between one fan and the next
export const BIRD_FAN_WIND = 1.2; // s from the body being in view to its first fan

const DOWN = Math.PI / 2; // the angle of straight down (y down)
const ELLIPSE = { vy: BIRD_VY, rx: BIRD_RX, ry: BIRD_RY, w: BIRD_W };

export const BIRD_NAME = 'Thirty-Feather Bird'; // its name over its health bar (ui/hud.js)

export const isBirdHold = (e) => e.elder === 'bird';
export const birdBody = (world) => world.aliens.find((a) => a.path === 'bird' && a.i === 0 && a.hp > 0); // its body while it flies
export const birdPos = (t) => ellipsePos(t, BIRD_ORBIT, ELLIPSE);
export const feathersLeft = (hp) => clamp(Math.ceil((hp * FEATHERS) / BIRD_HP), 0, FEATHERS);
export const raging = (body) => body.hp <= BIRD_HP / 2;

// Where each part is at the body's clock t, the body first.
export function birdParts(t) {
  const b = birdPos(t);
  const wings = Array.from({ length: BIRD_WINGS }, (_, k) => ({ x: b.x + (k % 2 === 0 ? 1 : -1) * BIRD_WING_DX * (1 + Math.floor(k / 2)), y: b.y }));
  return [b, { x: b.x, y: b.y + BIRD_HEAD_DY }, ...wings, { x: b.x, y: b.y - BIRD_TAIL_DY }];
}

// The bird of the hold, on the tick the scroll stops: BIRD_N parts at the top of its fall.
export function spawnBird(world) {
  const group = world.nextId;
  birdParts(0).forEach((pos, i) => {
    pathCraft(world, group, i, { role: ROLE.a, path: 'bird', pos, hp: i === 0 ? BIRD_HP : BIRD_PART_HP, t: 0, x0: BIRD_ORBIT.x, pattern: 'rain' },
      { elder: true, ...(i === 0 ? { cool: BIRD_FAN_WIND } : {}) });
  });
}

// The body fans when it falls due: rain shots spread evenly about straight down, built by hand so no rng is drawn. While the field holds MAX_BULLETS the fan is lost.
function fan(world, body, dt) {
  if (!due(body, dt, BIRD_FAN_COOL) || world.bullets.length >= MAX_BULLETS) return;
  const n = raging(body) ? BIRD_FAN_N_RAGE : BIRD_FAN_N;
  const speed = world.scale.bulletSpeed;
  addBullets(world, Array.from({ length: n }, (_, k) => {
    const a = DOWN + (k / (n - 1) - 0.5) * BIRD_FAN_SPREAD;
    return { pattern: 'rain', x: body.x, y: body.y, vx: speed * Math.cos(a), vy: speed * Math.sin(a), r: RAIN_R, life: BULLET_LIFE };
  }));
  emitEnemyFire(world, body, 'rain');
}

// One tick of the bird (`all`, its parts of world.aliens), `dt` being the enemy time: a body that has just died folds the bird, else it flies and fans.
export function stepBird(world, all, dt) {
  const body = all.find((a) => a.i === 0);
  if (!body) return;
  if (body.hp <= 0) {
    if (body.folded) return;
    foldGroup(all, body);
    body.folded = true;
    emit(world, 'birdFall', { x: body.x, y: body.y });
    return;
  }
  body.t += dt * (raging(body) ? BIRD_RAGE : 1);
  const at = birdParts(body.t);
  for (const a of all) if (a.hp > 0) Object.assign(a, at[a.i]);
  fan(world, body, dt);
}
