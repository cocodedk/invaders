// World 22's arsenal on the HUD (hud.js calls arsenal() in a course): the super combo's meter and the stealth charges in a row under the
// score panel, and the key hint that shows the first time a power with a key is caught in a level (and when the meter fills).
//   arsenal(ctx, world, look, hud, t)   hud: the view's HUD state; it keeps what was seen for the world it last drew
//   hintText(kind) -> 'E LOCK' | 'Q STEALTH' | 'R SUPER' | null   the words of a kind's hint, null for a kind with no key
import { W, rgba } from './sprites.js';
import { TAU, clamp } from '../core/math.js';
import { MISSILES, STEALTH, STEALTH_MAX, HUD_BOTTOM } from '../core/kinds.js';
import { SUPER_KILLS, SUPER_SECS } from '../core/super-meter.js';
import { LOCK_KEY, STEALTH_KEY, SUPER_KEY } from './input.js';
import { panel, text, label } from './hud-kit.js';

export const SUPER = 'super'; // the hint's name for the meter (the others are the power kinds)
export const METER_LABEL = 'SUPER';
export const HINT_SECS = 4; // s a hint stays up
const ROW = { x: 32, y: HUD_BOTTOM + 8, h: 30, w: 440 }; // the dark panel the meter and the pips sit on, under the score panel
export const METER = { x: ROW.x + 16, y: ROW.y + 9, w: 220, h: 12 }; // the bar's frame
const PIP_R = 8;
const PIP_GAP = 24;
const LABEL_X = METER.x + METER.w + 14;
const PIP_X = ROW.x + ROW.w - 16 - 2 * PIP_GAP - PIP_R; // the first pip's centre, the last at the panel's right padding
const HINT_Y = HUD_BOTTOM + 40;
const HINT_H = 40;
const FULL_PULSE = 9; // rad/s the full meter's colour breathes at

const WORD = { [MISSILES]: [LOCK_KEY, 'LOCK'], [STEALTH]: [STEALTH_KEY, 'STEALTH'], [SUPER]: [SUPER_KEY, 'SUPER'] };
export const keyLetter = (kind) => WORD[kind]?.[0].replace('Key', '') ?? null; // the letter of the key that works the kind, null for none
export const hintText = (kind) => (WORD[kind] ? `${keyLetter(kind)} ${WORD[kind][1]}` : null);

// What the HUD has shown in this world: the kinds already hinted, the stealth charges and meter state last seen, the hint up now.
function note(hud, world, t) {
  const s = world.ship;
  if (hud.arsenal?.world !== world) hud.arsenal = { world, seen: new Set(), charges: 0, full: false, hint: null };
  const a = hud.arsenal;
  const show = (kind) => {
    if (a.seen.has(kind) || !hintText(kind)) return;
    a.seen.add(kind);
    a.hint = { text: hintText(kind), at: t };
  };
  if (s.power) show(s.power.kind);
  if (s.reserve) show(s.reserve.kind);
  if (s.stealthCharges > a.charges) show(STEALTH);
  a.charges = s.stealthCharges;
  const full = s.meter >= SUPER_KILLS;
  if (full && !a.full) a.seen.delete(SUPER); // each fill is news again
  if (full) show(SUPER);
  a.full = full;
  return a;
}

function meter(ctx, s, look, t) {
  const running = s.super > 0;
  const k = running ? s.super / SUPER_SECS : clamp(s.meter / SUPER_KILLS, 0, 1);
  const color = s.meter >= SUPER_KILLS || running ? look.palette.accent : rgba(look.palette.accent, 0.55);
  panel(ctx, ROW.x, ROW.y, ROW.w, ROW.h, 'rgba(255,255,255,0.16)', ROW.h / 2);
  label(ctx, METER_LABEL, LABEL_X, METER.y + METER.h / 2 + 1);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(METER.x, METER.y, METER.w, METER.h);
  ctx.globalAlpha = s.meter >= SUPER_KILLS && !running ? 0.7 + 0.3 * Math.sin(t * FULL_PULSE) : 1;
  ctx.fillStyle = color;
  ctx.fillRect(METER.x, METER.y, METER.w * k, METER.h);
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.strokeRect(METER.x, METER.y, METER.w, METER.h);
}

function pips(ctx, s, look) {
  const y = METER.y + METER.h / 2;
  label(ctx, STEALTH_KEY.replace('Key', ''), PIP_X - PIP_R - 10, y + 1, 'right'); // the key that spends a charge
  ctx.lineWidth = 2;
  ctx.strokeStyle = look.power[STEALTH];
  for (let i = 0; i < STEALTH_MAX; i++) {
    const x = PIP_X + i * PIP_GAP;
    ctx.beginPath();
    ctx.arc(x, y, PIP_R, 0, TAU);
    ctx.stroke();
    if (i >= s.stealthCharges) continue;
    ctx.fillStyle = look.power[STEALTH];
    ctx.beginPath();
    ctx.arc(x, y, PIP_R - 3, 0, TAU);
    ctx.fill();
  }
}

function hint(ctx, a, t) {
  const age = t - a.hint.at;
  if (age >= HINT_SECS) return;
  const w = 220;
  ctx.globalAlpha = clamp((HINT_SECS - age) * 2, 0, 1); // fades in the last half second
  panel(ctx, W / 2 - w / 2, HINT_Y, w, HINT_H, 'rgba(255,255,255,0.4)', HINT_H / 2);
  text(ctx, a.hint.text, W / 2, HINT_Y + HINT_H / 2 + 1, 24, '#ffffff', 'center', 900);
  ctx.globalAlpha = 1;
}

export function arsenal(ctx, world, look, hud, t) {
  const a = note(hud, world, t);
  meter(ctx, world.ship, look, t);
  pips(ctx, world.ship, look);
  if (a.hint && !(world.ship.super > 0 && a.hint.text === hintText(SUPER))) hint(ctx, a, t); // the super running means its key was pressed: no super hint to give
}
