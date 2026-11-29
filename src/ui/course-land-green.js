// The green a kill wakes on the ground (course-land.js stamps a mark of kind 'kill' with it, whatever the land's own colour): grass, with a few pencil
// tufts drawn once into a SOFT_PX square that the stamp scales to the mark. Plain colours, cached, no gradient.
import { makeCanvas } from './sprites.js';
import { PAL } from './wander-kit.js';

export const TUFTS = 7;
const TUFT_LEN = 0.1; // of the square's side
const GOLDEN = 2.399963; // rad: tufts spread round the square without a pattern

export function killGreen(size) {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  g.fillStyle = PAL.killGreen;
  g.fillRect(0, 0, size, size);
  g.strokeStyle = PAL.pencil;
  g.lineWidth = Math.max(1, size / 80);
  g.beginPath();
  for (let i = 0; i < TUFTS; i++) {
    const a = i * GOLDEN;
    const r = size * 0.4 * Math.sqrt((i + 0.5) / TUFTS);
    const [x, y] = [size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r];
    g.moveTo(x - size * 0.02, y);
    g.lineTo(x - size * 0.03, y - size * TUFT_LEN);
    g.moveTo(x, y);
    g.lineTo(x, y - size * TUFT_LEN * 1.2);
    g.moveTo(x + size * 0.02, y);
    g.lineTo(x + size * 0.03, y - size * TUFT_LEN);
  }
  g.stroke();
  return c;
}
