// The six trophies on screen: the numbers and colours their view files share (trophy-view.js draws the effects under the ship, pickup-trophy.js the
// icons, fx/react-trophy.js the rebirth burst). Warm, green and teal, never the violet of what hurts; trophy-view.test.js keeps their hue away from it.
import { PAL } from './wander-kit.js';

export const TROPHY_COLOURS = {
  curtain: '#3a7f9a', // the Smudge's ink, turned to blue-teal
  thorns: '#5f8f2a', // bramble green
  motes: '#1f7f7a', // deep teal: a contrast of 3 or more on the parchment, and far from red, which the owner reads as incoming fire (trophy-view.test.js)
  kites: '#d9772f', // a kite's paper, orange
  coil: '#b3a02a', // the dragon's paper scales, olive gold
  rebirth: '#f26a3a', // the phoenix's ember
};
export const TROPHY_EDGE = PAL.pencil; // the pencil edge that keeps a sprite readable on parchment
export const CURTAIN_PAD = 24; // px: room round the curtain's sprite for its drips
export const CURTAIN_DRIPS = 10; // ink drips along its lower edge
export const CURTAIN_ALPHA = 0.55;
export const THORN_N = 18; // thorns on the bramble ring
export const THORN_LEN = 16; // px: how far a thorn stands out of the ring
export const THORN_SPIN = 0.6; // rad/s the ring turns at
export const THORN_ALPHA = 0.8;
export const MOTE_GLOW = 22; // px: a mote's glow radius, and a dart's
export const KITE_SIZE = [40, 72]; // px: a kite's sprite, its tail included
export const KITE_ALPHA = 0.9;
export const COIL_TAPER = 0.45; // how much smaller the tail's last segment is than the head
export const COIL_SPRITE = 64; // px: a segment's sprite
export const ARMED_R = 64; // px: the glow round a glider that holds the phoenix's rebirth
export const ARMED_ALPHA = 0.4;
