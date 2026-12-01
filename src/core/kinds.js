// The shared vocabulary: every name a level, a formation, a pattern or a world may use.

// fire = shots per second at difficulty 0.
export const ROLES = {
  grunt: { hp: 1, score: 100, fire: 0.08 },
  diver: { hp: 1, score: 150, fire: 0.05 },
  gunner: { hp: 2, score: 200, fire: 0.35 },
  armored: { hp: 3, score: 300, fire: 0.1 },
  carrier: { hp: 1, score: 250, fire: 0 },
};

export const INTRO = 1.5; // s before play begins; the first wave flies in meanwhile
export const FORMATIONS = ['grid', 'sway', 'dive', 'spiral', 'split', 'escort', 'rain', 'orbit'];
export const PATTERNS = ['aimed', 'fan', 'ring', 'spiral', 'laser', 'rain', 'homing', 'shuriken'];
export const POWERS = ['spread', 'laser', 'rapid', 'shield', 'homing', 'slow'];
// World 13 alone also drops 'wingmen' (R61: two escorts that fire with the ship), world 15 alone
// 'pearls' and 'trident' (R63: a ring of pearls round the ship, and a shot that runs through everything)
// and world 16 alone 'mirror' (R64: a glass twin that flies opposite the ship and fires when it does),
// world 18 alone 'sideguns' (R67: world 13's side guns, caught as a power: powerups.js).
// POWERS stays the six, so the drop list and the rng draw of every other world are what they always
// were; powersFor picks the list a level's drops come from.
export const WINGMEN = 'wingmen';
export const PEARLS = 'pearls';
export const TRIDENT = 'trident';
export const MIRROR = 'mirror';
export const SIDE_GUNS = 'sideguns';
export const POWERS_13 = [...POWERS, WINGMEN];
export const POWERS_15 = [...POWERS, PEARLS, TRIDENT];
export const POWERS_16 = [...POWERS, MIRROR];
export const POWERS_18 = [...POWERS, SIDE_GUNS];
// World 22's arsenal: three timed powers and the stealth charge (a held charge, not a slot: powerups.js).
export const SONIC = 'sonic';
export const FLAME = 'flame';
export const MISSILES = 'missiles';
export const isArc = (s) => s.pattern === SONIC; // the sound wave's arc among world.shots (sonic.js): the shared shot rules skip it
export const OWN_SHOTS = [SONIC, 'missile', 'mote']; // the patterns of the arsenal's own world.shots entries: the sound wave's arc, a missile, a mote. They hurt by their own rules (sonic-hit.js, missiles.js, trophy-motes.js) and fly on past bullets, so the shared bullet-cut and drawing loops skip them
export const CURTAIN_T = 'curtain'; // the Smudge (Leg 2): an ink curtain above the glider
export const THORNS_T = 'thorns'; // a thorn hedge (Leg 2): a ring of brambles round the glider
export const MOTES_T = 'motes'; // the Flock (Leg 3): colour motes that dart at enemies
export const KITES_T = 'kites'; // the Kite Train (Leg 4): kites that fire with the glider
export const COIL_T = 'coil'; // the Margin Dragon (Leg 5): a paper dragon coiled round the glider
export const REBIRTH_T = 'rebirth'; // the Cinder Phoenix (Leg 6): the next hit that would cost a life does not
export const TROPHIES = [CURTAIN_T, THORNS_T, MOTES_T, KITES_T, COIL_T, REBIRTH_T];
export const trophyInit = () => ({ motes: [], moteCool: 0, kitePath: [], coilA: 0, biteCool: 0, reborn: false }); // what a ship carries for the trophies' sake (trophy-motes.js, trophy-kites.js, trophy-coil.js, ship.js hitShip)
export const NOVA = 'nova'; // Leg 7's gun: a ring of shots all round (nova.js), dropped only by a level whose course lists it in `powers`
export const NOVA_WEIGHT = 6; // how many times a course lists the nova among its random drops, so about a quarter of them are one (levels-8-page.js)
// World 22's new guns (2026-12-01): each a timed power that changes how the gun fires (chain.js, ricochet.js, boomerang.js, drones.js).
export const CHAIN = 'chain';
export const RICOCHET = 'ricochet';
export const BOOMERANG = 'boomerang';
export const DRONES = 'drones';
export const STEALTH = 'stealth';
export const STEALTH_MAX = 3; // charges the ship holds at most
export const GUN_WEIGHT = 2; // how many times world 22's drop list carries each new gun, so they drop more often (the owner's "drop them more often")
export const POWERS_22 = [...POWERS, SONIC, FLAME, MISSILES, STEALTH, ...[CHAIN, RICOCHET, BOOMERANG, DRONES].flatMap((g) => Array(GUN_WEIGHT).fill(g))];
const DROPS = { 13: POWERS_13, 15: POWERS_15, 16: POWERS_16, 18: POWERS_18, 22: POWERS_22 };
export const powersFor = (level) => level.course?.powers ?? DROPS[level.world] ?? POWERS;

// World order: WORLDS[i].twist is TWISTS[i] and WORLDS[i].boss is BOSSES[i].
// World 9 reuses Twin Suns' storm wind, so its twist repeats world 3's; world 10 reuses Neon Rain's
// darkness, so its twist repeats world 2's; world 11 reuses Ronin Moon's shuriken, drawn there as
// ice shards, so its twist repeats world 4's; world 12 reuses Code Rain's glitch, drawn there as
// pages and gold dust, so its twist repeats world 6's. World 13's broadside is a twist of its own
// (R61): any pickup caught opens the ship's side guns for a while (powerups.js). World 14's fireworks
// is one too (R62): some aliens are shells that burst when they die (fireworks.js). World 15 reuses
// world 8's gravity well, drawn there as a maelstrom, so its twist repeats world 8's. World 16 reuses
// world 7's reassemble, drawn there as shattered glass that mends itself, so its twist repeats world 7's.
// World 17's breath is a twist of its own (R65): now and then a front of fresh air sweeps up the
// screen and wipes every enemy bullet it touches (twists-3.js). World 18's rule is free flight (R67), which
// its levels carry as `free`, so its twist 'free' adds nothing of its own; its side guns are a power
// there, not a twist. Its boss is the Squall Ray. World 19's bonk is a twist of its own (R71): nothing shot dies,
// it is knocked out as a dizzy body the ship can bat into the others (tumble.js, bonk.js). Its boss is the duck.
// World 20's echo is a twist of its own (R72): a carbon copy flies the ship's path late and fires when the ship
// fired (echo.js). Its boss is the editor. World 21's quiver is a twist of its own (R73): a ship shot that reaches the top
// of the field turns once and flies back to where the ship stood on that tick (quiver.js). Its boss is crowns, the Ten-Crowned King.
// World 22's journey is a twist of its own: its one level is a course that scrolls past the ship (course.js), which has no wave, no boss
// and no entry in BOSSES (so WORLDS[21].boss is undefined).
export const TWISTS = ['bunkers', 'darkness', 'gusts', 'shuriken', 'acid', 'glitch', 'reassemble', 'gravity', 'gusts', 'darkness', 'shuriken', 'glitch', 'broadside', 'fireworks', 'gravity', 'reassemble', 'breath', 'free', 'bonk', 'echo', 'quiver', 'journey'];
export const BOSSES = ['mothership', 'pyramid', 'fortress', 'shogun', 'queen', 'agent', 'titan', 'singularity', 'behemoth', 'count', 'wyrm', 'grimoire', 'galleon', 'carousel', 'angler', 'moth', 'craving', 'ray', 'duck', 'editor', 'crowns'];

// The playfield: a fixed 1920x1080 frame, y down. Its top is the HUD band, whose panels end at
// HUD_BOTTOM; nothing that must be seen or shot may sit behind them.
export const WIDTH = 1920;
export const HEIGHT = 1080;
// Is the thing (an air craft, a ground object) on the screen, where the player can see it?
export const inView = (a) => a.x >= 0 && a.x <= WIDTH && a.y >= 0 && a.y <= HEIGHT;
export const HUD_BOTTOM = 96;
export const MID_X = WIDTH / 2;
export const MID_Y = HEIGHT / 2;
export const EDGE = 20; // px: the closest an alien flies to either side

// The gravity world's well (a template: a world takes a copy, so it stays plain cloneable data).
export const WELL = { x: MID_X, y: 300 };

// Collision sizes shared by the collision code and by everything that must agree with it.
export const ALIEN_R = 26; // hit radius of an alien
export const NEAR_MISS = 28; // centre distance, for a standard 8 px bullet: 6 px outside the hit circle

// The fixed step of the simulation, in seconds: every stepWorld call in a game, a replay or a test.
export const TICK = 1 / 60;
// The float dust a sum of ticks carries: fifteen ticks of 1 / 60 make 0.25, and 8 / 60 added fifteen times
// makes 2, only up to rounding. So a cooldown, a timer, a fuse or a count that falls due on a whole tick is
// taken as due within EPS of it, and never waits one tick more.
export const EPS = 1e-9;
