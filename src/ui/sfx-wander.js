// World 22's sound patches, one table and one gap table for all its legs: each leg's module (sfx-road.js, sfx-flats.js, sfx-highlands.js, sfx-harbour.js, sfx-kilns.js,
// the arsenal's and the trophies') exports { sounds, gaps }: its patches by name, and the seconds audio.js thins each by.
import { ROAD } from './sfx-road.js';
import { FLATS } from './sfx-flats.js';
import { HIGHLANDS } from './sfx-highlands.js';
import { HARBOUR } from './sfx-harbour.js';
import { KILNS } from './sfx-kilns.js';
import { ARSENAL } from './sfx-arsenal.js';
import { TROPHY } from './sfx-trophy.js';
import { GUNS_SFX } from './sfx-guns.js';

const LEGS = [ROAD, FLATS, HIGHLANDS, HARBOUR, KILNS, ARSENAL, TROPHY, GUNS_SFX];

export const WANDER_SFX = Object.assign({}, ...LEGS.map((leg) => leg.sounds));
export const WANDER_GAPS = Object.assign({}, ...LEGS.map((leg) => leg.gaps));
