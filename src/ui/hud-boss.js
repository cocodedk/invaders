// The health bar at the HUD's top centre (hud.js draws it in place of the wave counter): a boss's, its phases marked, and in
// World 22's last leg the Thirty-Feather Bird's. hud = the view's HUD state { lag }: the bar's trailing damage, falling slowly to the fill.
import { W, rgba, shade } from './sprites.js';
import { approach } from '../core/math.js';
import { panel, label, TOP, PH, CAP } from './hud-kit.js';

const BAR_W = 700; // px: the bar's length
const BAR_H = 24; // px: its height
const BAR_Y = TOP + 40; // its top
const PAD = 24; // px of panel either side of it
const LAG_FALL = 0.004; // the trailing damage falls this much of the bar a frame
const MARK = 4; // px: a phase mark's width, standing this far out above and below the bar

// fill: the share of health left, 0 to 1; marks: where on the bar (0 to 1) a phase ends, each a dark tick.
export function healthBar(ctx, look, hud, name, fill, marks = []) {
  hud.lag = approach(hud.lag ?? fill, fill, LAG_FALL);
  if (hud.lag < fill) hud.lag = fill;
  const x = W / 2 - BAR_W / 2;
  const weak = look.palette.boss.weak;
  panel(ctx, x - PAD, TOP, BAR_W + 2 * PAD, PH, rgba(weak, 0.7));
  label(ctx, name.toUpperCase(), W / 2, CAP, 'center', shade(weak, 0.4));
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(x, BAR_Y, BAR_W, BAR_H);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(x, BAR_Y, BAR_W * hud.lag, BAR_H);
  const gr = ctx.createLinearGradient(0, BAR_Y, 0, BAR_Y + BAR_H);
  gr.addColorStop(0, shade(weak, 0.35));
  gr.addColorStop(1, shade(weak, -0.25));
  ctx.fillStyle = gr;
  ctx.fillRect(x, BAR_Y, BAR_W * fill, BAR_H);
  ctx.fillStyle = 'rgba(8,10,18,0.9)';
  for (const m of marks) ctx.fillRect(x + BAR_W * m - MARK / 2, BAR_Y - MARK, MARK, BAR_H + 2 * MARK);
}
