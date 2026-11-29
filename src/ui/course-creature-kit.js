// What the dragons and the phoenixes of world 22 share, in their sprites and their views: the pencilled fill, the sprite baked about its middle, the recoil of a
// hit and the recolour of a grey sprite. UI only, art only.
//   outline(g, fill, width)           fill the path, then pencil it
//   centred(size)(key, paint)         a cached size x size sprite painted about its middle
//   makeKick(px, secs)(a, t)          how far a part is thrown back at time t: px at the moment its hp dropped, settling over secs (it remembers the hp it had when last seen)
//   place(a, t, heading, sway, kick) -> { x, y }   where a part is drawn: slid across its way by the sway { px, rate, phase } (each part a little later than the one before), thrown back by kick(a, t)
//   RIBBON, edged(ctx, fill, trace)   the paper that joins a dragon's parts: its width, pencil edge and longest gap, and the stroke of the path `trace(ctx)` lays: the pencil edge under a `fill` paper stroke
//   tinted(prefix, size, alpha)(key, base, colour)   the grey sprite `base` with the colour over it at alpha, baked once
import { cached } from './sprites.js';
import { PAL } from './wander-kit.js';

export function outline(g, fill, width = 2) {
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = PAL.kiteLine;
  g.lineWidth = width;
  g.lineJoin = 'round';
  g.stroke();
}

export const RIBBON = { width: 22, edge: 3, max: 110 }; // px: the joining paper's width, its pencil edge, the longest gap it joins

export function edged(ctx, fill, trace) {
  for (const [colour, width] of [[PAL.kiteLine, RIBBON.width + 2 * RIBBON.edge], [fill, RIBBON.width]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    trace(ctx);
    ctx.stroke();
  }
}

export const centred = (size) => (key, paint) => cached(key, size, size, (g) => {
  g.translate(size / 2, size / 2);
  paint(g);
});

export const makeKick = (px, secs) => {
  const seen = new WeakMap(); // part -> { hp, at }: when it last lost hp
  return (a, t) => {
    let m = seen.get(a);
    if (!m) seen.set(a, (m = { hp: a.hp, at: -Infinity }));
    if (a.hp < m.hp) m.at = t;
    m.hp = a.hp;
    return t >= m.at ? px * Math.exp(-(t - m.at) / secs) : 0;
  };
};

export function place(a, t, heading, sway, kick) {
  const [dx, dy] = [Math.cos(heading), Math.sin(heading)];
  const across = sway.px * Math.sin(t * sway.rate - a.i * sway.phase + a.group);
  const back = kick(a, t);
  return { x: a.x - dy * across - dx * back, y: a.y + dx * across - dy * back };
}

export const tinted = (prefix, size, alpha) => (key, base, colour) => cached(`${prefix}-${key}-${colour}`, size, size, (g) => {
  g.drawImage(base, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = alpha;
  g.fillStyle = colour;
  g.fillRect(0, 0, size, size);
});
