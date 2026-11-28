// Gust lanes drawn (world 22, Leg 4): soft pencil hatching in each lane of the level's `gusts` ([[at, h, v], ...], core/course-gust.js), dashes in rows
// that streams the way the wind blows, at the wind's own speed (times GUST_STREAM). The rows are fixed to the lane, so the scroll carries them down
// with the land; only the dashes slide along them, from the clock t (an eye's motion: the lane itself is a function of the scroll). One path a
// lane, a few hundred segments at most, no gradient and no shadow. A course without gusts, a lane off the screen and a calm lane draw nothing.
import { W, H, rgba } from './sprites.js';
import { SPAWN_Y } from '../core/course-kinds.js';
import { PAL } from './wander-kit.js';

export const GUST_ROW = 36; // px between the rows of dashes
export const GUST_GAP = 160; // px between the dashes of a row
export const GUST_LEN = 46; // px a dash is long
export const GUST_STREAM = 1; // the dashes slide at this share of the wind's speed
export const GUST_SHIFT = 61; // px each row is shifted along from the one before, so the dashes do not stand in columns
export const GUST_INK = { alpha: 0.22, width: 2 };
const DASHES = Math.ceil(W / GUST_GAP) + 1; // dashes a row draws (one starts off the screen's edge)

export function drawGusts(ctx, world, t) {
  const lanes = world.level.course.gusts;
  if (!lanes) return;
  const { dist } = world.course;
  ctx.strokeStyle = rgba(PAL.pencil, GUST_INK.alpha);
  ctx.lineWidth = GUST_INK.width;
  ctx.lineCap = 'round';
  for (const [at, h, v] of lanes) {
    const bottom = SPAWN_Y + dist - at; // the lane's lower edge, its front (course-gust.js frontY)
    if (v === 0 || bottom < 0 || bottom - h > H) continue;
    ctx.beginPath();
    for (let n = Math.max(0, Math.ceil((bottom - H) / GUST_ROW)); bottom - n * GUST_ROW >= Math.max(0, bottom - h); n++) {
      const slide = (((n * GUST_SHIFT + t * v * GUST_STREAM) % GUST_GAP) + GUST_GAP) % GUST_GAP;
      const y = bottom - n * GUST_ROW;
      for (let i = 0; i < DASHES; i++) {
        const x = slide + (i - 1) * GUST_GAP;
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.sign(v) * GUST_LEN, y);
      }
    }
    ctx.stroke();
  }
}
