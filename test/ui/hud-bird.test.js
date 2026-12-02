import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recorder, installCanvas } from './dom-kit.js';

// World 22's finale: while the Thirty-Feather Bird's body flies, the HUD's top centre is its health bar (hud-boss.js), as full as the body's hp;
// once it falls, the course panel is back.
installCanvas();
const { drawHud } = await import('../../src/ui/hud.js');
const { LOOKS } = await import('../../src/ui/looks/index.js');
const { createWorld } = await import('../../src/core/world.js');
const { levelById } = await import('../../src/core/levels.js');
const { BIRD_HP, BIRD_PART_HP, BIRD_NAME } = await import('../../src/core/course-bird.js');

const W22 = LOOKS.find((l) => l.world === 22);
const LEG = 7;

function birdWorld(hp) {
  const world = createWorld(levelById('w1-1'));
  const level = { id: 'bird-test', world: 22, index: LEG, seed: 1, course: { speed: 0, length: 1, spawns: [] } };
  const aliens = [{ path: 'bird', i: 0, hp }, { path: 'bird', i: 1, hp: BIRD_PART_HP }];
  return Object.assign(world, { level, course: { lit: 0 }, aliens, boss: null });
}

const draw = (world) => {
  const { ctx, calls } = recorder();
  drawHud(ctx, world, W22, {}, 0);
  return { texts: calls.filter(([k]) => k === 'fillText').map((c) => c[1]), rects: calls.filter(([k]) => k === 'fillRect') };
};

test('while the bird flies, the top centre shows its name over a bar as full as its body', () => {
  for (const share of [1, 1 / 2, 1 / 4]) {
    const { texts, rects } = draw(birdWorld(BIRD_HP * share));
    assert.ok(texts.includes(BIRD_NAME.toUpperCase()), texts.join(' | '));
    assert.ok(!texts.includes(`LEG ${LEG}`), 'the bar takes the course panel\'s place');
    const [back] = rects; // the bar's empty track comes first, at full length
    const fill = rects.filter((r) => r[1] === back[1] && r[2] === back[2]).at(-1);
    assert.equal(fill[3], back[3] * share);
  }
});

test('once the bird has fallen, the course panel is back', () => {
  const { texts } = draw(birdWorld(0));
  assert.ok(!texts.includes(BIRD_NAME.toUpperCase()));
  assert.ok(texts.includes(`LEG ${LEG}`), texts.join(' | '));
});
