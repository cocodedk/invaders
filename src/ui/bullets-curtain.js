// The Smudge's curtain (world 22) blinks like an LED strip: each bullet steps through LED_COLOURS, a neighbour one step ahead, and one bulb in LED_DARK_EVERY
// is dark at a time. No white: that is the ship's own shot there. drawCurtain draws one bulb (bullets-view.js calls it). One cached sprite a bullet.
import { bulb } from './bullet-sprites.js';
import { wrap } from './sprites.js';
import { CURTAIN_GAP } from '../core/patterns.js';

export const LED_COLOURS = ['#ff2a2a', '#ffe030', '#30ff5a', '#30f0ff', '#3a5aff', '#ff30e0'];
export const LED_RATE = 8; // colour steps a second
export const LED_RIM = 3; // px a bulb's disc is wider than the bullet's radius
export const LED_DARK_EVERY = 4; // one bulb in this many is dark at a time, the dark one walking along the row
export const LED_OFF = '#2a2630'; // an unlit bulb
export const ledLit = (b, t) => (Math.floor(t * LED_RATE) + Math.round(b.x / CURTAIN_GAP)) % LED_DARK_EVERY !== 0;
export const ledColour = (b, t) => {
  const n = LED_COLOURS.length;
  return LED_COLOURS[wrap(Math.floor(t * LED_RATE + b.x / CURTAIN_GAP), 0, n)];
};

export function drawCurtain(ctx, b, t) {
  const s = bulb(ledLit(b, t) ? ledColour(b, t) : LED_OFF, b.r + LED_RIM);
  ctx.drawImage(s, b.x - s.width / 2, b.y - s.height / 2);
}
