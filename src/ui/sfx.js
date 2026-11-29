// Every sound patch by name (audio.js play(name)): the fight, power-ups and the bomb, the bosses and
// big blasts, the world twists, Sunset Armada's two rules, Ember Carnival's burst, Lantern Deep's pearls and
// trident, Glass Cathedral's mirror twin, Ash to Air's breath and the Craving, Anvil Sky's arc guns and backfire (over
// Sunset Armada's patches for the same events), Rubber Regatta's squeaking kills and batting (its kill over the fight's), Golden Isle's chime where an arrow turns,
// Wanderlight's lantern chimes, pops, cracks and flood and the Mirror Flats' lasso chime, shard ping and flock flutter and the Kite Highlands' brush stroke, string snap and gust's breath (its cut over the world twists' where the style is the road's), the stingers and menus, and the trailer's film sounds.
import { FIGHT } from './sfx-fight.js';
import { POWER } from './sfx-power.js';
import { BOSS } from './sfx-boss.js';
import { WORLD } from './sfx-world.js';
import { ARMADA } from './sfx-armada.js';
import { CARNIVAL } from './sfx-carnival.js';
import { DEEP } from './sfx-deep.js';
import { GLASS } from './sfx-glass.js';
import { BREATH } from './sfx-breath.js';
import { STORM } from './sfx-storm.js';
import { BATH } from './sfx-bath.js';
import { ISLE } from './sfx-isle.js';
import { ROAD, ROAD_GAP } from './sfx-road.js';
import { FLATS, FLATS_GAP } from './sfx-flats.js';
import { HIGHLANDS, HIGHLANDS_GAP } from './sfx-highlands.js';
import { HARBOUR, HARBOUR_GAP } from './sfx-harbour.js';
import { KILNS, KILNS_GAP } from './sfx-kilns.js';
import { ARSENAL, ARSENAL_GAP } from './sfx-arsenal.js';
import { TROPHY, TROPHY_GAP } from './sfx-trophy.js';
import { UI } from './sfx-ui.js';
import { FILM } from './sfx-film.js';

export const SFX = { ...FIGHT, ...POWER, ...BOSS, ...WORLD, ...ARMADA, ...CARNIVAL, ...DEEP, ...GLASS, ...BREATH, ...STORM, ...BATH, ...ISLE, ...ROAD, ...FLATS, ...HIGHLANDS, ...HARBOUR, ...KILNS, ...ARSENAL, ...TROPHY, ...UI, ...FILM };

export const ROAD_GAPS = { ...ROAD_GAP, ...FLATS_GAP, ...HIGHLANDS_GAP, ...HARBOUR_GAP, ...KILNS_GAP, ...ARSENAL_GAP, ...TROPHY_GAP }; // world 22's thinning gaps, taken into audio.js's GAP
