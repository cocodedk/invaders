# World 22: what a defeated creature gives you (trophy powers), and a shorter alone time — design

Status: the owner, 2026-11-29: "the creature which are defeated must give their abilities as power if it is picked up. so dragon must give
something, the bush and the phoenix and so on"; he approved the table below ("yes to both"), and with the same words the shorter alone time
(halve the window in which a leg's new creature arrives alone). Branch `world-22-pacing`, after the arsenal.
Parents: the journey design (R74), the six leg designs, the pacing and arsenal designs (2026-11-29). Everything they say holds unless this says otherwise.

**Amended 2026-12-01 (the owner: "remove boomerang and thorne weapons", "also remove moth and increase the drop of other weapons"):**
the thorns (a hedge's) and the motes (the Flock's) are cut, so four trophies remain: the curtain, the kites, the coil and the rebirth. A
hedge's first broken piece and a Flock's last mote now drop an ordinary random pickup in their place, so the other weapons drop more.
The tables below keep the cut two as history.

## Intent

Beating a creature should feel like winning something of it: its own trick, for a while, in the glider's hands. And the sky should not go
dead after a player downs a leg's new creature quickly.

## The trophies (approved)

| Creature (leg) | Drops | What it does, while it runs (`POWER_TIME`, in the power slot) |
|---|---|---|
| Smudge (Leg 2) | `'curtain'` | An ink curtain hangs `CURTAIN_AHEAD` px above the glider, as wide as the Smudge's (`CURTAIN_W`), moving with it, and breaks every enemy bullet that touches it (a turret's heavy shot too). |
| Thorn hedge, the bush (Leg 2) | `'thorns'` | A ring of brambles round the glider, `THORNS_R` px, hurts every enemy body it touches at `THORNS_DPS`. |
| Flock (Leg 3) | `'motes'` | `MOTE_N` colour motes circle the glider; every `MOTE_COOL` s one darts at the nearest enemy in view (a homing shot of `MOTE_DMG`) and a new one grows. |
| Kite Train (Leg 4) | `'kites'` | `KITE_N` paper kites trail the glider along its own path (`KITE_LAG` s apart), each firing a straight bolt when the glider fires. |
| Margin Dragon (Leg 5) | `'coil'` | A paper dragon coils round the glider at `COIL_R`: its body breaks the enemy bullets it touches, its head bites the nearest enemy within `BITE_R` every `BITE_COOL` s for `BITE_DMG`. |
| Cinder Phoenix (Leg 6) | `'rebirth'` | The next hit that would cost a life does not: the glider bursts into flame (every enemy within `REBIRTH_R` takes `REBIRTH_DMG`), blinks `INVULN` s, and the power ends. |

- **Drops.** A Smudge, a dragon (its head downed) and a phoenix (its body folded) always drop their trophy where they died. A Flock or a
  Kite Train drops it when its last member falls (it drops a random pickup there today: the trophy takes its place). A hedge drops it when
  its first piece breaks. A reborn phoenix, a creature the player did not down (a ram, the hold's break) and an elder drop nothing new.
- They are powers like any other: they take the slot, displace into the reserve, cost the medal, and their clock waits while nothing hostile
  is on screen (the arsenal's rule). The super pauses them as it pauses any power. World 22 only.
- Each has a pickup sprite drawn as a small token of its creature, an icon in the HUD's power slot, its own look and its own sound in
  world 22's scale; the ship's fire never in the enemy's hue.

## The shorter alone time

- `LONE_GAP` (`test/core/course-fair-flats.js`, read by the lone rules of Legs 3-6) halves: `(HEIGHT - SPAWN_Y) / 2`, about 2.4 s of scroll
  at the legs' speeds. Each leg gets flights or turrets in the freed rows beside its first creatures, so a pilot who downs the creature fast
  meets the next thing within about `ACTION_GAP_MAX`.
- Measured with a hunter pilot (the clear kit's steer, but every air craft in view shot first; the final review's probe): no stretch of empty
  sky over `ACTION_GAP_MAX` beside a lone creature in Legs 3-6.

## Non-goals and anti-goals

- No change to worlds 1-21. No new creatures or legs. Never ease, slow or cap the pointer; no new keys (the trophies need none).
- Not a god mode: each trophy runs `POWER_TIME` and takes the one slot; Rebirth saves one hit.
- Pi 4 at 60 fps: cached sprites, no per-frame `shadowBlur` or gradient, the 600 particle and 400 bullet caps hold.

## Constraints from the code

- New core in new files (`src/core/trophy-*.js`, names the builder's); the creatures' death sites call one helper (`dropTrophy(world, kind, x, y)`).
- The Leg pins (Legs 2-5; Leg 6 has none) are re-taken on purpose: the drops change the rng's draws.

## Measuring

- Core tests per trophy and per drop rule; worlds 1-21 pinned; determinism.
- A probe at each leg's speed with fire on and a vulnerable ship: each trophy picked up and used as a player would; lives and kills against
  the plain gun; Rebirth saves exactly one hit.
- The hunter-pilot measure above.
- A look in the browser at each trophy's pickup and effect.

## Calls I made (the owner may overrule any)

- The six effects' details (the curtain's place, the ring, the motes' darting, the kites along the path, the coil's bite, the burst).
- What drops when (above); a reborn phoenix and an elder drop nothing new.
- Rebirth is a slot power that ends on the one saved hit.

## Settled before planning (the builder check's questions, my calls)

- **The sites.** The Smudge is an air craft on the `'hang'` path (`course-air.js`), downed by the player. A Flock's and a Kite Train's last
  death is `dropLast` (`course-flock.js`, shared with `course-train.js`): the trophy replaces its `dropPickup`. A hedge's first broken piece is
  a `THORN` piece broken in `hurtGround` whose `at` is not yet in `course.hedgesPaid` (an array of the hedges' rows that have dropped). The
  dragon's head at `course-dragon.js`'s death, the phoenix's body at its fold (not a reborn one). Nothing else drops a trophy (crates,
  turrets, stones keep what they drop today).
- **The slot.** As every power (`powerups.js`): a trophy caught takes the slot, the running power goes to the reserve with its time and comes
  back after. Rebirth protects only while it runs in the slot, not from the reserve. The waiting clock applies to every trophy, Rebirth too.
- **Determinism.** Every trophy's state (the kites' path, the motes' and the coil's angles, the bite timer, `course.hedgesPaid`) is core state,
  arrays only, in `stateHash` when present. The replay re-simulates from the inputs, so a run with trophies replays exactly.
- **Damage.** A trophy hurts what the gun's shots hurt, through the same paths (an alien as a shot's hit does, ground through `hurtGround`),
  so an armoured or untouchable part, an elder's guarded phase and a lantern are as safe from it as from a shot. A trophy's kill scores,
  fills the super's meter and can drop a creature's trophy, as the gun's does. The curtain and the coil break every enemy bullet they touch,
  the turret's heavy shot, the ash rain and a dragon's breath included.
- **Kites and motes.** Each kite fires one straight bolt (the base bolt, `SHOT_SPEED`) on each of the glider's trigger pulls: no ammo, no
  separate rate, apart from the side guns. The motes' "nearest enemy in view" is the arsenal's target set; with none in view they circle.
- **The alone time.** The existing data passes the halved rule as it stands (the rule only loosens); the comment's "the data keeps 1300 at
  least" is corrected. The hunter pilot is written into the lively kit as `hunt(level)` (`pacing` with a steer that shoots the air craft in
  view first, then as the clear kit): a test that, in Legs 3-6, no empty stretch over `ACTION_GAP_MAX` begins within one screen of scroll
  after a lone creature's spawn. Flights of the leg's own Hush or turrets go in until it passes, every other rule still passing.
- **Pins.** The Leg 2-5 pins are re-taken by their comments' procedure (no script); any world 22 trailer or highlight value a test pins moves
  with a comment. Courses have no balance-harness numbers.
- **Template.** The arsenal's pickup, icon and sound pattern; no key hints (no keys).

## Left to the builder

- Every named value (`CURTAIN_AHEAD`, `THORNS_*`, `MOTE_*`, `KITE_*`, `COIL_R`, `BITE_*`, `REBIRTH_*`), the art and the sounds, file names,
  where the new flights and turrets go beside each lone creature.
