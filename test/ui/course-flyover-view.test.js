import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recorder, LOOKS } from './aliens-bath-kit.js';

// The Thirty-Feather Bird's flyovers (world 22, Leg 7, view only): as the scroll passes a flyover's `at` the bird crosses high above the play from fromX
// to toX over FLYOVER_SECS of scroll, shedding feathers that drift down; all a pure function of the course's data and dist.
const F = await import('../../src/ui/course-flyover-view.js');
const S = await import('../../src/ui/course-sprites-bird.js');
const { flyover, FLYOVER_SECS } = await import('../../src/core/levels-8-kit.js');
const { SPAWN_Y } = await import('../../src/core/course-kinds.js');
const { HOLD_Y } = await import('../../src/core/course-hold.js');
const { HUD_BOTTOM, HEIGHT, WIDTH } = await import('../../src/core/kinds.js');
const { drawAliens } = await import('../../src/ui/aliens/index.js');
const w22 = LOOKS[21];

const SPEED = 200;
const AT = 1500;
const [FROM, TO] = [-60, WIDTH + 60];
const course = { speed: SPEED, flyovers: [flyover(AT, FROM, TO), flyover(AT * 3, TO, FROM)] };
const START = AT - SPAWN_Y; // the dist at which the first crossing starts (the row `at` at the top of the screen)
const SPAN = SPEED * FLYOVER_SECS;
const world = (dist, c = course) => ({ aliens: [], wrecks: [], saucer: null, level: { course: c }, course: { dist, ally: null } });
const images = (dist, c) => {
  const r = recorder();
  drawAliens(r.ctx, world(dist, c), w22, 0);
  return r.calls.filter(([k]) => k === 'drawImage').map(([, img]) => img);
};
const FEATHER_IMGS = new Set(S.FEATHER_KINDS.map(S.featherSprite));

test('flyover(at, fromX, toX) is the row [at, fromX, toX]', () => {
  assert.deepEqual(flyover(AT, FROM, TO), [AT, FROM, TO]);
});

test('flyoverAt is null before at - SPAWN_Y and after FLYOVER_SECS of scroll; k rises 0 to 1 and x runs fromX to toX at FLYOVER_Y', () => {
  assert.equal(F.flyoverAt(course, START - 1), null);
  assert.equal(F.flyoverAt(course, START + SPAN + 1), null);
  assert.deepEqual(F.flyoverAt(course, START), { x: FROM, y: F.FLYOVER_Y, k: 0 });
  assert.deepEqual(F.flyoverAt(course, START + SPAN), { x: TO, y: F.FLYOVER_Y, k: 1 });
  const ks = Array.from({ length: 11 }, (_, j) => F.flyoverAt(course, START + (SPAN * j) / 10));
  assert.ok(ks.every((p, j) => j === 0 || (p.k > ks[j - 1].k && p.x > ks[j - 1].x)), 'it rises and crosses');
  assert.ok(F.FLYOVER_Y > HUD_BOTTOM && F.FLYOVER_Y < HOLD_Y, 'below the HUD, above where a hold stands');
  const back = F.flyoverAt(course, 3 * AT - SPAWN_Y + SPAN / 2);
  assert.equal(back.x, (FROM + TO) / 2, 'the second one crosses the other way');
  assert.equal(F.flyoverAt({ speed: SPEED }, START), null, 'a course with no flyovers has none');
});

test('the feathers peel off at even shares of the crossing, one of each kind, and sink until they leave the screen', () => {
  assert.deepEqual(F.featherDrops(course, START), [], 'none at the start');
  const after = F.featherDrops(course, START + SPAN);
  assert.equal(after.length, F.FLYOVER_DROPS);
  assert.deepEqual(after.map((d) => d.kind), S.FEATHER_KINDS.slice(0, F.FLYOVER_DROPS));
  assert.ok(after.every((d) => d.x > FROM && d.x < TO && d.y >= F.FLYOVER_Y), 'under the crossing');
  const later = F.featherDrops(course, START + SPAN + SPEED);
  assert.ok(later.every((d, j) => d.y > after[j].y), 'they sink as the scroll runs');
  assert.deepEqual(F.featherDrops(course, START + SPAN + SPEED * (HEIGHT / 10)), [], 'and are gone off the bottom');
  assert.deepEqual(F.featherDrops(course, START + SPAN / 2), F.featherDrops(course, START + SPAN / 2), 'a pure function of dist');
});

test('the bird is drawn on its crossing with its sprites, and nothing is drawn before or long after, or for a course without flyovers', () => {
  const mid = images(START + SPAN / 2);
  assert.ok(mid.includes(S.bodySprite()) && mid.includes(S.headSprite()), 'the bird');
  assert.ok(mid.some((c) => FEATHER_IMGS.has(c)), 'its feathers');
  assert.deepEqual(images(START - 1), []);
  assert.deepEqual(images(START + SPAN + SPEED * HEIGHT), []);
  assert.deepEqual(images(START + SPAN / 2, { speed: SPEED }), []);
  const before = structuredClone(world(START + SPAN / 2));
  const w = world(START + SPAN / 2);
  drawAliens(recorder().ctx, w, w22, 0);
  assert.deepEqual(w, before, 'it writes nothing');
});
