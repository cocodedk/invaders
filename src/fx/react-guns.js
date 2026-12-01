// World 22's guns' events kept for the view. Pure: nothing is drawn and `world` is not read.
//   chain   the chain lightning forks (core 'chain' { from, to }): fx.arcs keeps each fork, from and its point, for CHAIN_FX_SECS (ui/guns-view.js strokes them)
export const CHAIN_FX_SECS = 0.22;

const chain = (fx, ev) => {
  for (const p of ev.to) fx.arcs.push({ points: [ev.from, p], life: CHAIN_FX_SECS, max: CHAIN_FX_SECS });
};

export const GUNS = { chain };
