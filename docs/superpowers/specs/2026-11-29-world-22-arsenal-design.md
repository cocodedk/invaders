# World 22: the arsenal (sound wave, flame, guided missiles, stealth, the super combo) — design

Status: the owner's asks, 2026-11-29: "also devise new weapons, sound wave weapons, flame thrower weapons. Guided missiles which i can
assign to targets, stealth mode to become invisible for the enemies"; then "world 22 and also devise a super combo weapon which combines
multitude of current weapons"; then picked approach **A** (below). Branch: after `world-22-pacing` (the action and scenery work) is in.
Parents: the journey design (R74) and the six leg designs, and the pacing design (2026-11-29). Everything they say holds unless this says otherwise.

## Intent

More to fight with in world 22: four new weapons that drop as power-ups in all six legs, and a super combo the player earns by chaining kills
that fires many weapons at once. The owner wants it fun and loud, as he wanted more action in the same message thread.

## Approaches (the owner picked A)

- **A. Pickups in all six legs, the super on a kill meter.** The four join world 22's drop list; the super charges as kills chain and fires
  on its own key. Fits the power-up system every world already has (`powerups.js`), lands in every leg at once.
- B. A kept arsenal, one weapon a new leg from Leg 7, switched with number keys, the super once all four are held. Five legs to complete.
- C. A now, and the super as Leg 7's found ability. Ties the super to a leg not yet pitched.

## Goals

- World 22's drops (`powersFor`, `src/core/kinds.js`) add `'sonic'`, `'flame'`, `'missiles'` and `'stealth'` to the six (`POWERS_22`).
  Worlds 1-21's drop lists and rng draws are unchanged.
- **Sound wave** (`'sonic'`, a timed power, `POWER_TIME`): each trigger pull sends one wide arc up the screen that widens as it flies
  (`SONIC_W0` to `SONIC_W1` px), pierces, hurts each enemy (air craft, boss or elder part, ground target) once (`SONIC_DMG`) and breaks
  each plain enemy bullet it crosses (not a turret's heavy shot), at its own slower rate (`SONIC_COOLDOWN`).
- **Flame thrower** (`'flame'`, timed): while fire is held, a cone of fire from the muzzle, `FLAME_RANGE` px long and `FLAME_HALF` rad
  wide, burns everything in it at `FLAME_DPS` (as the beam burns its column, `weapons.js`); the gun's bolts stop while it burns. Short
  range, big damage: it pays to fly close.
- **Guided missiles** (`'missiles'`, timed): a tap of the lock key starts a lock sweep: every enemy that passes through the lock column
  ahead of the ship (`LOCK_HALF_W` px either side of the ship's x, above it) is locked, one every `LOCK_SECS`, up to `MISSILE_LOCKS`, each
  shown with a reticle. A second tap (or the sweep reaching `MISSILE_LOCKS`, or `LOCK_MAX_SECS` passing) launches one missile at each
  locked target. A missile flies at `MISSILE_SPEED`, turns at up to `MISSILE_TURN`, hits for `MISSILE_DMG`; if its target dies first it
  turns to the nearest enemy ahead, and with none it flies on and leaves the screen. The gun fires as usual meanwhile.
- **Stealth** (`'stealth'`): a pickup gives one stealth charge (held, up to `STEALTH_MAX`); a tap of the stealth key spends one for
  `STEALTH_SECS`. While stealthed, the enemies lose the ship: everything that aims at it aims at the decoy, the point where the ship was
  when stealth began (aimed and fan patterns, homing bullets, a diver's lock, a phoenix's stoop lock, a dragon's coil and breath, a turret's
  shot), and the ship is drawn as a faint shimmer. It is not a shield: a bullet or a body that meets the ship still hits it.
- **Super combo**: a meter fills by one for each kill (`awardKill`) up to `SUPER_KILLS`; full, a tap of the super key fires the super
  for `SUPER_SECS`: the gun fires the spread at the rapid rate with every bolt homing, the beam burns its column, the flame burns its cone,
  a sound wave goes up every `SONIC_COOLDOWN`, and a missile launches at each enemy in view at the start (up to `MISSILE_LOCKS`). The meter
  empties when the super starts; a respawn keeps it; nothing carries between levels. Earned by play, it does not cost the medal; the four
  new powers do, as every caught power does (`powersUsed`).
- Each new power has a pickup sprite, an icon in the HUD's power slot, its own sound in world 22's scale and its own look (vault notes
  `themed-twist-effects`, `player-shot-colours`: the ship's fire never in the enemy's hue). The HUD shows the super meter (world 22 only)
  and the stealth charges.

## Green where an enemy dies (the owner, 2026-11-29: "and anywhere an enemy dies the ground must get green")

- Every enemy death in world 22 (an air craft, a part of a creature, a boss or elder part, a ground target broken) wakes the ground under it,
  as a seed's burst does: it pushes a mark `{ x, at, r: KILL_MARK_R }` onto `course.marks` at the ground row under the death
  (`at = SPAWN_Y + course.dist - y`), and the land's colour shows through it (`course-land.js` already stamps marks; the bomb's bloom is the
  same thing, "the land the bomb hit wakes green"). A respawn rolls the marks back as it does today.
- `KILL_MARK_R` is smaller than `SEED_R` (a seed is the big green, a kill a patch), so a flight downed in a row leaves a green trail.
- Green, as the owner said, on every land: a kill's mark (`kind: 'kill'`) is stamped with a green of its own (`PAL.killGreen`, grass with a few
  pencil tufts), not the land's painted colour, so the Kiln Downs' and the harbour's kills are green too. (The first build showed the land's
  colour there; the live check flagged it, 2026-11-29.) A seed's mark still shows the land's colour.

## A power's clock waits for something to shoot (world 22)

- The owner: "6 seconds burns an entire weapon without gaining any points". In world 22 a running power's time (`ship.power.left`, `tickPower`)
  counts down only on ticks with something hostile on the screen: a live air craft, an enemy bullet, a live turret, or a hold standing.
  Other worlds' clocks are unchanged. Stealth's own clock runs always (it is spent on purpose).

## Controls

- Lock key `KeyE`, stealth key `KeyQ`, super key `KeyR`: each a tap, never a hold, because the owner flies with a laptop touchpad, which
  freezes while a key is held (`src/ui/input.js`, the reason `F` switches auto-fire). Q, E and R are next to WASD and free today.
- The core gets three new booleans in its input, `lock`, `stealth`, `super`, quantized as the others (`input-codec.js`), and acts on a
  fresh press (as `stepShip` does for the bomb). Outside world 22 they do nothing.
- The run encoding is a superset: a tick with none of the three set encodes exactly as today, so every saved run of every world still
  decodes and replays the same, and `RUN_V` stays 11. (I told the owner the saved runs would break; this design avoids that.)
- The controls are listed where the game lists its keys today (the HUD or screen that shows F's auto-fire), world 22 only.

## Non-goals and anti-goals

- No change to worlds 1-21's play, drops, rng or pins (`worlds-unchanged.test.js`). No new enemies, legs or story words.
- Never ease, slow or cap the pointer. No hold-to-use key.
- Not a god mode: the super lasts seconds and empties the meter; stealth is not a shield.
- Pi 4 at 60 fps: the flame and the sound wave are drawn from cached sprites with `'lighter'`, no per-frame `shadowBlur` or gradient;
  the flame's particles count against the 600 cap; missiles and arcs are a few objects, not hundreds.

## Constraints from the code

- `src/core/ship.js` is 198 lines: the new weapons live in new files (`src/core/sonic.js`, `flame.js`, `missiles.js`, `stealth.js`,
  `super.js`, names the builder's), hooked in with a line or two; split `ship.js` at a seam first if a hook does not fit.
- Aiming goes through one helper (`aimPoint(world)`: the ship, or the decoy while stealthed) at every site that aims at the ship today
  (`course-air.js` fire and the dive lock, `course-ground.js` turrets, `course-dragon.js`, `course-phoenix.js`, the homing bullet's
  steer); outside stealth it returns the ship, so nothing else moves.
- World 22's Leg pins are re-taken once on purpose (the drop list changes the rng's picks), with a comment saying so.

## Measuring

- Core tests per weapon (damage, piercing once, the cone, the lock and launch, retarget, stealth at each aim site, the meter, the super's
  parts), the codec's superset (old run strings decode the same; the new flags round-trip), worlds 1-21 pinned.
- A probe at Leg 6's speed with fire on and a vulnerable ship: each weapon used as a player would (keys and pointer), lives lost before and
  after; the super fired at a phoenix flight and at the Great Kiln.
- A look in the browser at each weapon and the super: loud, readable, the enemy's fire still visible through it, 60 fps on the desktop.

## Calls I made (the owner may overrule any)

- Keys Q, E, R, taps; the lock as a sweep you start and finish with taps (so a touchpad works).
- Stealth is a held charge you spend, not a timer that starts on the catch.
- The super's recipe (spread + rapid + homing + beam + flame + sound wave + missiles) and that it fills on kills, costs no medal, keeps on
  a respawn.
- The flame stops the bolts while it burns; the sound wave breaks plain bullets but not the heavy shot.

## Settled before planning (the builder check's questions, my calls)

- **The slot.** Sonic, flame and missiles take the one power slot as every power does (a new catch moves the running one to the reserve,
  `powerups.js`). A missiles power that is displaced drops its sweep and its locks; missiles already flying fly on. Stealth is not a slot
  power: it is charges.
- **The super pauses the slot.** While it runs, `ship.power` and the reserve do not tick and do not act; the super's recipe is the whole gun.
  They resume where they were when it ends.
- **Targets.** Everything the gun can hurt today: air craft, boss and elder parts that take damage, and ground targets with hp (turrets,
  crates, stones, shards, cranes, stacks, ash, gates). A lantern is never a target. The lock candidates and the super's "each enemy in view"
  are that set, on the screen. Bosses and elders take full damage; the measure below bounds what that does to a hold.
- **The meter.** One for every death that scores: an alien's `awardKill` and a ground target's break (`hurtGround`'s award), a Flock mote or
  a kite one each. A broken bullet does not count.
- **Saved runs.** A tick with none of the three new flags encodes byte for byte as today, through an escape token the decoder already rejects
  today (so no old string changes meaning); worlds 1-21's runs decode and replay the same and `RUN_V` stays 11. World 22's saved runs were
  recorded on data the pacing work already changed and will not replay true; world 22 is unreleased and its runs are the owner's test flights.
- **Stealth in detail.** The decoy is fixed for the whole stealth, where the ship was when it began. Only aims taken during stealth use it: a
  dive already locked, a coil already begun, bullets already flying keep theirs. A homing bullet steers to the decoy and flies on past it
  (its life runs out as now). A charge caught during stealth is added (up to `STEALTH_MAX`); a tap while stealthed does nothing. A respawn
  ends stealth and keeps the charges.
- **Lock, death and the end.** A death or a respawn cancels the sweep and its locks; a respawn's emptying of `world.shots` takes the missiles
  in flight; a level's clear sweeps them as it sweeps shots. The locks are ship state, in the state hash when present.
- **No pilot uses the new keys.** The autopilot, the fingerprints and the clear kit fly without them; the Leg pins are re-taken (the drop
  list moves the rng's picks). Course pars come from the length; world 22's lobby scores are set by hand.
- **Key hints.** When a new power is first caught in a level, its key shows beside its HUD icon ("E lock", "Q stealth"), and "R super" by the
  meter when it fills, next to where `hud-autofire.js` shows F's state. No gamepad mapping exists today and none is added. Q, E and R are
  not added to `GAME_KEYS` (letters have no browser default to stop), and nothing reads them outside play.
- **Starting values** (the builder tunes inside the measure): `SONIC_COOLDOWN` 0.4 s, `FLAME_RANGE` 320 px, `FLAME_DPS` twice `BEAM_DPS`,
  `MISSILE_LOCKS` 6, `MISSILE_DMG` 6, `STEALTH_SECS` 5, `STEALTH_MAX` 3, `SUPER_KILLS` 40, `SUPER_SECS` 5; the flame's particles at most
  `FLAME_PARTICLES`, inside the 600 cap.
- **Target feel for the measure:** the super fired at a phoenix flight downs every bird in it within `SUPER_SECS`; fired at the start of the
  Great Kiln, the hold still lasts at least half as long as without it (the clear kit's flight); each weapon, used by a probe pilot at Leg 6's
  speed with fire on, costs no more lives than the plain gun.

## Left to the builder

- Every value named above (`SONIC_*`, `FLAME_*`, `LOCK_*`, `MISSILE_*`, `STEALTH_*`, `SUPER_*`), the art and the sounds, file names, the
  encoding of the three flags inside the superset.

## Amendment (2026-12-01): the flame devastates

The owner, after playing the forking lightning: "now the fire must become devastating". Asked "Should it reach about twice as far and
spread about twice as wide, burn three times as hot, and leave everything it touches burning for two more seconds?", he said yes.

- `FLAME_RANGE` 640 px (was 320), `FLAME_HALF` 0.7 rad (was 0.35), `FLAME_DPS` six times `BEAM_DPS` (was twice).
- Whatever the cone touches is set burning for `AFTERBURN_SECS` (2 s), counted down flame on or off; outside the cone it burns on at
  `AFTERBURN_DPS` (the old heat, twice `BEAM_DPS`), drawn as tongues of fire licking up from it. Only in a course.
- My call, to keep the Great Kiln's target feel (the super leaves at least half the plain hold): `SUPER_GATE_SHARE` 0.15 (was 0.25).
- The owner, the same day: "the [letter] must appear beside the weapon i have collected if it has a key" ("i mean the letter for the
  activation"). The running power's ring wears its key as a keycap at its lower left (the missiles' E); stealth's Q already stands beside its
  charges, and the super's R shows as the hint when the meter fills. The waiting power wears none: the key works the running power.
- Leg 2's autopilot fingerprint and Leg 5's clear are re-taken.
