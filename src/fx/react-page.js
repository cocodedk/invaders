// World 22, Leg 7's events kept for the view. Pure: nothing is drawn and `world` is not read.
//   birdFall   the Thirty-Feather Bird falls (core 'birdFall' { x, y }): fx.birdFall keeps where, so the gold reveal starts there (ui/course-bird-view.js)
const birdFall = (fx, ev) => { fx.birdFall = { x: ev.x, y: ev.y }; };

export const PAGE = { birdFall };
