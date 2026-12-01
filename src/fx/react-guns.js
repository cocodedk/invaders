// World 22's guns' events kept for the view. Pure: nothing is drawn and `world` is not read.
//   chain   the chain lightning jumps (core 'chain' { path }): fx.arcs keeps the points for CHAIN_FX_SECS (ui/guns-view.js strokes them)
export const CHAIN_FX_SECS = 0.22;

const chain = (fx, ev) => {
  fx.arcs.push({ points: ev.path.map((p) => ({ x: p.x, y: p.y })), life: CHAIN_FX_SECS, max: CHAIN_FX_SECS });
};

export const GUNS = { chain };
