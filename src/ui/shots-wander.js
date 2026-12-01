// The ship's shots in Wanderlight (world 22; lasers-view.js hands the plain ones here instead of drawing streaks): a warm white bar with a pencil
// edge, so it reads on bare parchment, and a soft warm halo at its head, the mockup's shot. Drawn pointing the way it flies (a homing or
// spread shot is not vertical). Enemy fire is violet and keeps its own drawing. Baked once; a frame draws one sprite a shot.
import { cached, rad, rgba, line } from './sprites.js';
import { pencil } from './wander-kit.js';
import W22 from './looks/w22.js';
import { OWN_SHOTS } from '../core/kinds.js';

export const [BOLT_W, BOLT_H] = [36, 52]; // px, a shot's sprite
export const HEAD = 16; // px from the sprite's top to where the shot is: the middle of its halo, at the bar's head
export const BAR = [4, 20]; // px, the bar's width and length, as the mockup's
const HALO = '255,225,150'; // the mockup's halo colour (rgb), and how strong it starts
const HALO_A = 0.6;
const CORE = '#fffaf0'; // warm white
const NOVA_CORE = '#f2b01e'; // the nova's bolt: a gold core (the nova pickup's colour, looks/w22.js)
const NOVA_HALO = '255,190,70';
const LIGHTNING = [[0, 7, -6, 6, -7, 0], [0, -7, 6, -6, 7, 0], [0, 6, -7, 7, -5, 0]]; // the lightning bolt's zigzag, px off the middle at each step down it, one list a frame
const ZAG_LEN = 34; // px the zigzag runs down from the head
const ZAG_STROKES = [[W22.power.chain, 5], ['#ffffff', 2]]; // its gun's tint outside (looks/w22.js), a white core: colour, px wide
const FLICKER = 20; // frames a second of the shot's life: the bolt flickers between LIGHTNING's shapes

// A bolt: a bar with a pencil edge and a soft halo at its head, in the colours given.
const bake = (key, halo, core) => cached(key, BOLT_W, BOLT_H, (g) => {
  const mid = BOLT_W / 2;
  g.fillStyle = rad(g, mid, HEAD, 0, HEAD, [[0, `rgba(${halo},${HALO_A})`], [1, `rgba(${halo},0)`]]);
  g.fillRect(0, 0, BOLT_W, HEAD * 2);
  const [w, len] = BAR;
  g.fillStyle = pencil(0.7);
  g.fillRect(mid - w / 2 - 1.2, HEAD - 1.2, w + 2.4, len + 2.4);
  g.fillStyle = core;
  g.fillRect(mid - w / 2, HEAD, w, len);
});

export const boltSprite = () => bake('wanderBolt', HALO, CORE);
export const novaBoltSprite = () => bake('wanderNovaBolt', NOVA_HALO, NOVA_CORE);

// The chain lightning's bolt (frame i of LIGHTNING): a crackling zigzag down from the head, in a halo of its tint; the plain bolt's box and head.
export const lightningSprite = (i) => cached(`wanderLightning${i}`, BOLT_W, BOLT_H, (g) => {
  const mid = BOLT_W / 2;
  const zag = LIGHTNING[i];
  g.fillStyle = rad(g, mid, HEAD, 0, HEAD, [[0, rgba(W22.power.chain, HALO_A)], [1, rgba(W22.power.chain, 0)]]);
  g.fillRect(0, 0, BOLT_W, HEAD * 2);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  zag.forEach((dx, k) => g.lineTo(mid + dx, HEAD + (k * ZAG_LEN) / (zag.length - 1)));
  for (const [colour, width] of ZAG_STROKES) line(g, colour, width);
});
const lightningAt = (p) => lightningSprite(Math.floor(p.life * FLICKER) % LIGHTNING.length);

// Every plain shot in shots (a side shot, a trident or a mirror bolt is drawn by its own file), as a bolt turned to its flight: the nova's gold, the
// chain lightning's crackling.
export function drawBolts(ctx, shots) {
  const [plain, nova] = [boltSprite(), novaBoltSprite()];
  for (const p of shots) {
    if (p.broadside || p.trident || p.mirror || OWN_SHOTS.includes(p.pattern)) continue; // the arsenal's own (shots-arsenal.js)
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx) + Math.PI / 2);
    ctx.drawImage(p.chain ? lightningAt(p) : p.nova ? nova : plain, -BOLT_W / 2, -HEAD);
    ctx.restore();
  }
}
