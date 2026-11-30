import { test } from 'node:test';
import assert from 'node:assert/strict';
import { made, recorder, tracker, fileRules, LOOKS } from './aliens-bath-kit.js';
import { hold, legStanding, until } from '../core/course-kit.js';
import { step } from '../core/world-kit.js';

// The Thirty-Feather Bird drawn (world 22, Leg 7): cached sprites for its body, head, wings and tail at the core's parts, thirty feathers of the earlier
// Hush in turn that fall away with the body's hp, wings that lift through the wind-up, a flinch on a hit, never past LIFE_MAX_PX, and the gold reveal.
const S = await import('../../src/ui/course-sprites-bird.js');
const V = await import('../../src/ui/course-bird-view.js');
const B = await import('../../src/core/course-bird.js');
const { drawnAlive } = await import('../../src/ui/course-creatures-view.js');
const { LIFE_MAX_PX } = await import('../../src/ui/bosses/life.js');
const { drawAliens } = await import('../../src/ui/aliens/index.js');
const { roleSprites } = await import('../../src/ui/aliens/bake.js');
const { END_RUN } = await import('../../src/core/course-kinds.js');
const { stopAt } = await import('../../src/core/course-hold.js');
const w22 = LOOKS[21];

const STARTS = ['seed', 'line', 'lasso', 'brush', 'voice', 'light'];
const BIRD_HOLD = hold({ elder: 'bird', targets: [], flights: [] });
const fight = () => {
  const w = legStanding([BIRD_HOLD], { starts: STARTS });
  w.ship.invuln = Infinity;
  w.ship.cooldown = Infinity;
  return w;
};
const bodyOf = (w) => w.aliens.find((a) => a.path === 'bird' && a.i === 0);
// A bird of fresh parts (no memory of an earlier hp) at the core's places, the body at `hp` and its fan `cool` s away.
const bird = (hp = B.BIRD_HP, cool = B.BIRD_FAN_COOL) => B.birdParts(1).map((p, i) => ({ id: 50 + i, role: 'armored', path: 'bird', group: 50, i, ...p,
  hp: i === 0 ? hp : B.BIRD_PART_HP, maxHp: i === 0 ? B.BIRD_HP : B.BIRD_PART_HP, t: 1, elder: true, ...(i === 0 ? { cool } : {}) }));
const at = (aliens) => ({ aliens, wrecks: [], saucer: null, level: {}, course: {} });
const draw = (world, t = 0) => {
  const r = recorder();
  drawAliens(r.ctx, world, w22, t);
  return r.calls;
};
const images = (calls) => calls.filter(([k]) => k === 'drawImage').map(([, img]) => img);
const FEATHER_IMGS = new Set(S.FEATHER_KINDS.map(S.featherSprite));
const feathers = (calls) => images(calls).filter((img) => FEATHER_IMGS.has(img));
const steps = (make) => Array.from({ length: S.WING_STEPS }, (_, k) => make(k));
const PART_IMGS = new Set([S.bodySprite(), S.headSprite(), S.tailSprite(), ...steps(S.innerSprite), ...steps(S.outerSprite)]);
const boundsOf = (paint) => {
  const b = tracker();
  paint(b.ctx);
  return b.bounds;
};

test('the sprites are cached, one canvas each, and fit their canvases', () => {
  const parts = [S.bodySprite(), S.headSprite(), S.tailSprite(), ...steps(S.innerSprite), ...steps(S.outerSprite)];
  assert.equal(new Set([...parts, ...FEATHER_IMGS]).size, 3 + 2 * S.WING_STEPS + S.FEATHER_KINDS.length);
  assert.equal(S.innerSprite(1), S.innerSprite(1), 'baked once');
  assert.ok([...parts, ...FEATHER_IMGS].every((c) => made.includes(c)));
  const painters = [S.paintBody, S.paintHead, S.paintTail, ...steps((k) => (g) => S.paintInner(g, k)), ...steps((k) => (g) => S.paintOuter(g, k))];
  for (const p of painters) {
    const b = boundsOf(p);
    assert.ok(Math.max(b.x1, b.y1, -b.x0, -b.y0) <= S.BIRD_SIZE / 2, 'a part fits its canvas');
  }
  for (const kind of S.FEATHER_KINDS) {
    const b = boundsOf((g) => S.paintFeather(g, kind));
    assert.ok(Math.max(b.x1, b.y1, -b.x0, -b.y0) <= S.FEATHER_SIZE / 2, `the ${kind} feather fits`);
  }
  assert.deepEqual(S.FEATHER_KINDS, ['kite', 'scale', 'ember', 'mote', 'slate'], 'kite paper, dragon scale, phoenix ember, mote, box-kite slate');
});

test('a live bird from the stepper is drawn alive: body, head, two arms, two hands and the tail, the left wings turned over, never the armored role', () => {
  const w = fight();
  assert.ok(drawnAlive(bodyOf(w)));
  const calls = draw(w, 1);
  const imgs = images(calls);
  const count = (set) => imgs.filter((c) => set.includes(c)).length;
  assert.deepEqual([count([S.bodySprite()]), count([S.headSprite()]), count([S.tailSprite()]), count(steps(S.innerSprite)), count(steps(S.outerSprite))], [1, 1, 1, 2, 2]);
  assert.ok(!imgs.some((img) => roleSprites(w22, 'armored').body.includes(img)), 'not drawn as the armored role');
  assert.equal(calls.filter(([k, x]) => k === 'scale' && x < 0).length, 2, 'the left arm and hand are the right ones turned over');
  const translated = calls.filter(([k]) => k === 'translate').map(([, x, y]) => [x, y]);
  for (const a of w.aliens.filter((p) => p.path === 'bird')) assert.ok(translated.some(([x, y]) => Math.hypot(x - a.x, y - a.y) <= LIFE_MAX_PX), `part ${a.i} at its place`);
});

test('it draws feathersLeft(hp) feathers, a kind of Hush in turn, however many of its other parts are broken', () => {
  assert.equal(V.SLOTS.length, B.FEATHERS);
  const full = feathers(draw(at(bird())));
  assert.deepEqual(full, V.SLOTS.map((_, j) => S.featherSprite(S.FEATHER_KINDS[j % S.FEATHER_KINDS.length])), 'kite, scale, ember, mote, slate in turn');
  const each = B.BIRD_HP / B.FEATHERS;
  for (const hp of [B.BIRD_HP, B.BIRD_HP - each, B.BIRD_HP - each - 1, B.BIRD_HP / 2, each, 1]) {
    assert.equal(feathers(draw(at(bird(hp)))).length, B.feathersLeft(hp), `hp ${hp}`);
    const broken = bird(hp);
    for (const a of broken) if (a.i > 0) a.hp = 0;
    assert.equal(feathers(draw(at(broken))).length, B.feathersLeft(hp), `hp ${hp}, every other part broken`);
  }
  assert.ok(images(draw(at(bird(each)))).some((c) => PART_IMGS.has(c)), 'a bare bird is still drawn');
});

test('a lost feather falls away and fades over FALL_SECS', () => {
  const parts = bird();
  draw(at(parts), 1);
  parts[0].hp -= B.BIRD_HP / B.FEATHERS;
  assert.equal(feathers(draw(at(parts), 1.01)).length, B.FEATHERS, 'the lost one is still seen, falling');
  assert.equal(feathers(draw(at(parts), 1.01 + V.FALL_SECS)).length, B.FEATHERS - 1, 'and is gone');
});

test('the wings lift through the last BIRD_FAN_WIND before a fan and drop after it; between fans they only glide', () => {
  const near = bird(B.BIRD_HP, B.BIRD_FAN_WIND / 100);
  const rest = bird(B.BIRD_HP, B.BIRD_FAN_COOL);
  assert.ok(V.liftOf(near[0], 0) > 0.95);
  for (let t = 0; t < 1 / V.GLIDE_RATE; t += 0.05) assert.ok(V.liftOf(rest[0], t) <= V.GLIDE_LIFT + 1e-9);
  const raised = V.birdPose(near[2], near[0], 0).y;
  assert.ok(Math.abs(V.birdPose(rest[2], rest[0], 0).y - raised - V.WIND_PX * V.windOf(near[0])) < 1e-9, 'a wing is drawn back by WIND_PX');
  const w = fight();
  assert.ok(until(w, () => bodyOf(w).cool <= B.BIRD_FAN_WIND / 20), 'the stepper comes to a fan');
  assert.ok(V.windOf(bodyOf(w)) > 0.9);
  const lifted = images(draw(w, 0));
  assert.equal(lifted.filter((c) => c === S.innerSprite(S.WING_STEPS - 1) || c === S.outerSprite(S.WING_STEPS - 1)).length, 4, 'all four wings drawn lifted');
  assert.ok(until(w, () => bodyOf(w).cool > B.BIRD_FAN_WIND), 'and fans');
  assert.equal(V.windOf(bodyOf(w)), 0, 'the wind-up is spent');
});

test('a hit makes it flinch up the screen and settle; a hit on the body shakes every part; nothing strays past LIFE_MAX_PX', () => {
  assert.ok(V.SWAY_PX + V.FLINCH_PX + V.WIND_PX <= LIFE_MAX_PX);
  const parts = bird(B.BIRD_HP, Infinity);
  const [body, head] = [parts[0], parts[1]];
  const calm = V.birdPose(body, body, 5);
  const calmHead = V.birdPose(head, body, 5);
  body.hp -= 1;
  const hit = V.birdPose(body, body, 5);
  assert.ok(calm.y - hit.y > V.FLINCH_PX / 2, 'thrown back');
  assert.ok(calmHead.y - V.birdPose(head, body, 5).y > V.FLINCH_PX / 2, 'the head with it');
  const later = 5 + 10 * V.FLINCH_SECS;
  assert.ok(Math.hypot(V.birdPose(body, body, later).x - body.x, V.birdPose(body, body, later).y - body.y) <= V.SWAY_PX + 1e-6, 'and rests');
  let worst = 0;
  for (let t = 6; t < 40; t += 0.013) {
    if (Math.round(t * 77) % 11 === 0) body.hp -= 1;
    if (Math.round(t * 53) % 13 === 0) parts[4].hp -= 1;
    body.cool = (B.BIRD_FAN_COOL - t) % B.BIRD_FAN_COOL + B.BIRD_FAN_COOL;
    for (const a of parts) {
      const p = V.birdPose(a, body, t);
      worst = Math.max(worst, Math.hypot(p.x - a.x, p.y - a.y));
    }
  }
  assert.ok(worst <= LIFE_MAX_PX, String(worst));
});

test('revealOf is null until the bird hold breaks; then k runs 0 to 1 through the run-out, grey to gold, and the bird comes beside the glider', () => {
  const w = fight();
  assert.equal(V.revealOf(w), null, 'not while it flies');
  assert.equal(V.revealOf({ level: { course: { spawns: [{ kind: 'hold' }] } }, course: { next: 1, ground: [] }, ship: w.ship }), null, 'not for a gate hold');
  assert.equal(V.revealOf(at([])), null, 'not off a course');
  bodyOf(w).hp = 0;
  step(w);
  const first = V.revealOf(w);
  assert.equal(first.k, 0);
  assert.deepEqual([first.x, first.y], [B.BIRD_ORBIT.x, B.BIRD_ORBIT.y], 'it starts where it circled');
  const grey = images(draw(w, 0));
  assert.ok(grey.includes(S.bodySprite()) && feathers(draw(w, 0)).length === 0, 'grey and bare at the fall');
  assert.ok(V.REVEAL_PX <= END_RUN, 'whole before the leg clears');
  const ks = [first.k];
  while (w.course.dist < stopAt(BIRD_HOLD) + V.REVEAL_PX) {
    step(w);
    ks.push(V.revealOf(w).k);
  }
  assert.ok(ks.every((k, j) => j === 0 || k >= ks[j - 1]), 'k only rises');
  assert.equal(ks.at(-1), 1);
  const last = V.revealOf(w);
  assert.ok(Math.hypot(last.x - w.ship.x, last.y - w.ship.y) < Math.hypot(first.x - w.ship.x, first.y - w.ship.y) / 2, 'beside the glider');
  const gold = images(draw(w, 0));
  assert.ok(!gold.some((c) => PART_IMGS.has(c)), 'no grey left');
  assert.equal(gold.length, B.BIRD_N + B.FEATHERS, 'every part and every feather, in gold');
});

test('the view writes nothing to the world: the fight, the falling feathers and the reveal', () => {
  const w = fight();
  for (let k = 0; k < 3; k++) {
    const before = structuredClone(w);
    draw(w, k);
    assert.deepEqual(w, before);
    bodyOf(w).hp -= B.BIRD_HP / B.FEATHERS;
  }
  bodyOf(w).hp = 0;
  step(w, 30);
  const before = structuredClone(w);
  draw(w, 2);
  assert.deepEqual(w, before);
});

test('the files keep the sprite rules', () => {
  fileRules(assert, ['course-sprites-bird.js', 'course-bird-view.js', 'course-flyover-view.js', 'course-creatures-view.js']);
});
