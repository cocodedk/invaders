// World 22, Wanderlight: the colours of the mockup the owner approved (2026-11-22, "I like the simplicity of the artifact"), shared by the look,
// the course ground (course-view.js), the kites (aliens/w22.js) and the pickup rim (pickup-wander.js): pencil on parchment, grey stone and
// kites, the glider's gold and turquoise, and violet for whatever hurts. Plain colours: this world keeps its art as simple as the mockup.
import { rgba } from './sprites.js';

export const WANDER_WORLD = 22; // the renderer picks the paper glider (ship-wander.js) and the warm shots (shots-wander.js) by it

export const PAL = {
  parchment: '#efe3c8', rock: '#e2c78f', pencil: '#544a3e', // the rock a warm tan, as the mockup's highland (violet still reads on it: wander-look.test.js)
  stone: '#8f8b85', stoneLight: '#a7a39c', stoneDark: '#4c4840',
  kite: '#c4c1bb', kiteShade: '#a19e98', kiteLine: '#5d5a55', tail: '#7d7a75',
  gold: '#e9b949', goldDeep: '#c8901f', brass: '#c99a3c', flame: '#ffe9a8', post: '#9a958c', teal: '#4fc3c0',
  violet: '#7a5cc4', violetRim: '#2e2250',
  paper: '#f6efe0', paperLine: '#6b6256', glider: '#b8893a', spark: '#fff3c4', lamp: '#ffc85a', bridge: '#b9ab95', bridgeLine: '#6d6150', lid: '#f2efe6',
  paint: '#a9cf74', river: '#3fa7a5', riverDeep: '#2b7c7a', field: '#d8c35a', fieldLine: '#826e1e', leaf: '#4f8f45', leafLight: '#bee68c', poppy: '#e0533a',
  canopy: '#3f7d3a', canopyLight: '#a6d672', bluebell: '#5a6fd6', sand: '#e6d29c', sandLine: '#a8905a', clearing: '#c3de92', canopyEdge: '#b4d9a0', // Leg 2's wood (course-land-wood.js)
  moor: '#c9d3a0', heather: '#8f5fb8', gorse: '#f0cf3c', // Leg 4's moor (course-land-moor.js; the brush's RUN_COLOURS, course-line-view.js, are heather and gorse)
  water: '#b5d3d1', waterLine: '#7fa9a8', vermilion: '#d8492b', // Leg 5's harbour: still water, its ripples, and the buoys' and belfry roofs' paint (course-land-harbour.js)
  downs: '#b9c488', fireflyGold: '#f6d860', kilnRose: '#e8707c', brick: '#b0674d', brickDark: '#6e3b2e', night: '#5a40c4', // Leg 6's Kiln Downs at firefly night (course-land-kilns.js, course-sprites-kilns.js)
  salt: '#e6ebe4', saltLine: '#9aa8a2', pool: '#c4dfe8', poolSky: '#f4e3b8', // Leg 3's Mirror Flats: the salt, its cracks, a pool and the sky it holds, a cone's snow (course-land-flats.js)
  killGreen: '#8fcf5a', lacquer: '#e8c23a', woodBare: '#ecd3a0', // the fallen pencil (course-land-trace.js)
};

export const pencil = (a) => rgba(PAL.pencil, a); // the pencil at alpha a
// The grey shadow a thing casts on the paper, by how dark: the ground sprites', the airborne creatures' and kites' (soft) and the glider's and a falling seed's (deep).
export const SHADOW = 'rgba(40,40,50,0.18)';
export const SHADOW_SOFT = 'rgba(40,40,50,0.16)';
export const SHADOW_DEEP = 'rgba(40,40,50,0.2)';
