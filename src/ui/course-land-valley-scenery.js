// The scenery of Leg 1's land (world 22, Dawn Valley): farm houses with roofs, hedgerows, a lane and haystacks beside the valley's fields, river and trees, drawn
// into a strip as pencil or as colour (course-land-valley.js calls it). As the rest of the valley, a function of `at` and of the seed, never of a clock or dice: each
// piece lies whole inside its strip, rolled from the strip's own dice, in the band, off the river and before the land's end.
// Scenery is quieter than any target: on the sketch open pencil lines only (no fill, no closed ring, ink no darker than the valley's scatter) and every piece is
// smaller than a ground target (GROUND_R); the colour lives on the painted twin, which a seed's burst lets through.
//   scatterValleyScenery(seed, k, course) -> { pieces }   the strip's pieces, { x, y, kind, turn } with kind 'house', 'hedge', 'lane' or 'stack' (y down from the strip's top)
//   paintValleyScenery(g, painted, k, seed, course, end)  draws them
import { W, rgba } from './sprites.js';
import { PAL } from './wander-kit.js';
import { landEnd } from './course-land-end.js';
import { STRIP_SPAN, dice, clear, riverAt } from './course-land-valley.js';

export const VALLEY_TRIES = 60; // pieces tried on a strip: the ones in the band, off the river and before the end stay
export const VALLEY_MARGIN = 40; // px one keeps from its strip's edges
export const HOUSE_SHARE = 0.15; // shares of the tries: a house, a hedge, a lane; the rest are haystacks
export const HEDGE_SHARE = 0.3;
export const LANE_SHARE = 0.2;
export const HOUSE = { w: 11, h: 8, roof: 9 }; // px: a house's half width, its wall's height, and how high its roof peaks
export const HEDGE_LEN = 60; // px: a hedgerow's length, made of bumps of HEDGE_BUMP px radius
export const HEDGE_BUMP = 5;
export const LANE_LEN = 70; // px: a lane's length along the course; its edge wanders LANE_SWAY px
export const LANE_SWAY = 6;
export const LANE_STEP = 7;
export const STACK_R = 9; // px: a haystack's radius
export const VALLEY_GAP = 12; // px a piece keeps from the band's edge and the river
export const VALLEY_INK = { line: 0.4, width: 1.2 }; // the sketch's pencil: alpha and px
const REACH = Math.max(HOUSE.w + 2, HEDGE_LEN / 2, LANE_LEN / 2, STACK_R);

export function scatterValleyScenery(seed, k, course) {
  const r = dice(seed + 11, k);
  const end = landEnd(course);
  const hi = (k + 1) * STRIP_SPAN;
  const pieces = [];
  for (let i = 0; i < VALLEY_TRIES; i++) {
    const x = r() * W;
    const y = VALLEY_MARGIN + r() * (STRIP_SPAN - 2 * VALLEY_MARGIN);
    const roll = r();
    const turn = r();
    const kind = roll < HOUSE_SHARE ? 'house' : roll < HOUSE_SHARE + HEDGE_SHARE ? 'hedge' : roll < HOUSE_SHARE + HEDGE_SHARE + LANE_SHARE ? 'lane' : 'stack';
    if (clear(course, end, riverAt, x, hi - y, REACH, REACH, VALLEY_GAP)) pieces.push({ x, y, kind, turn });
  }
  return { pieces };
}

const ink = (g, painted, colour, width) => { g.strokeStyle = painted ? colour : rgba(PAL.pencil, VALLEY_INK.line); g.lineWidth = painted ? width : VALLEY_INK.width; };

// Houses: on the sketch the walls as an open U and a roof as a chevron; in colour a pale wall under a brick roof.
function houses(g, list, painted) {
  const { w, h, roof } = HOUSE;
  if (painted) {
    for (const p of list) {
      g.fillStyle = PAL.paper;
      g.fillRect(p.x - w, p.y, 2 * w, h);
      g.fillStyle = PAL.brick;
      g.beginPath();
      g.moveTo(p.x - w - 2, p.y);
      g.lineTo(p.x, p.y - roof);
      g.lineTo(p.x + w + 2, p.y);
      g.fill();
    }
  }
  ink(g, painted, PAL.brickDark, VALLEY_INK.width);
  g.beginPath();
  for (const p of list) {
    g.moveTo(p.x - w, p.y);
    g.lineTo(p.x - w, p.y + h);
    g.lineTo(p.x + w, p.y + h);
    g.lineTo(p.x + w, p.y);
    g.moveTo(p.x - w - 2, p.y);
    g.lineTo(p.x, p.y - roof);
    g.lineTo(p.x + w + 2, p.y);
  }
  g.stroke();
}

// Hedgerows: a row of round bumps, open arcs.
function hedges(g, list, painted) {
  ink(g, painted, PAL.canopy, 3);
  g.beginPath();
  for (const p of list) {
    for (let x = p.x - HEDGE_LEN / 2 + HEDGE_BUMP; x < p.x + HEDGE_LEN / 2; x += 2 * HEDGE_BUMP) {
      g.moveTo(x + HEDGE_BUMP, p.y);
      g.arc(x, p.y, HEDGE_BUMP, 0, Math.PI, true);
    }
  }
  g.stroke();
}

// Lanes: one wandering line along the course, wider and sandy in colour.
function lanes(g, list, painted) {
  ink(g, painted, PAL.sand, 6);
  g.beginPath();
  for (const p of list) {
    for (let s = -LANE_LEN / 2; s <= LANE_LEN / 2; s += LANE_STEP) {
      const x = p.x + Math.sin(s / 12 + p.turn * 6) * LANE_SWAY;
      if (s === -LANE_LEN / 2) g.moveTo(x, p.y + s); else g.lineTo(x, p.y + s);
    }
  }
  g.stroke();
}

// Haystacks: a dome on a base line.
function stacks(g, list, painted) {
  if (painted) {
    g.fillStyle = PAL.brass;
    g.beginPath();
    for (const p of list) { g.moveTo(p.x + STACK_R, p.y); g.arc(p.x, p.y, STACK_R, 0, Math.PI, true); }
    g.fill();
  }
  ink(g, painted, PAL.goldDeep, VALLEY_INK.width);
  g.beginPath();
  for (const p of list) {
    g.moveTo(p.x + STACK_R, p.y);
    g.arc(p.x, p.y, STACK_R, 0, Math.PI, true);
    g.moveTo(p.x - STACK_R - 2, p.y);
    g.lineTo(p.x + STACK_R + 2, p.y);
  }
  g.stroke();
}

export function paintValleyScenery(g, painted, k, seed, course, end) {
  if ((k + 1) * STRIP_SPAN - STRIP_SPAN >= end) return; // the strip lies wholly past the land's end
  const { pieces } = scatterValleyScenery(seed, k, course);
  for (const [kind, draw] of [['lane', lanes], ['hedge', hedges], ['stack', stacks], ['house', houses]]) {
    const list = pieces.filter((p) => p.kind === kind);
    if (list.length) draw(g, list, painted);
  }
}
