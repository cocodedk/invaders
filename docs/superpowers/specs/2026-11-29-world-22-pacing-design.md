# World 22: more action and livelier ground, all six legs — design

Status: approved by the owner, 2026-11-29 ("yes", to the proposal below). Branch `world-22-pacing`, cut from `world-22-leg-6` (local).
Parents: the journey design (`2026-11-22-world-22-journey-design.md`, R74) and the six leg designs. Everything they say holds unless this file says otherwise.

## Intent

After the Leg 6 report the owner said: "there are periods with no enemies or attacks and the ground is a bit boring in all the legs".
Measured on 2026-11-29 (every leg flown with an invulnerable ship that shoots nothing, scratchpad `gaps.mjs`):

| Leg | Quiet stretches (no air craft, no shot, no turret on screen) | Longest stretches with nothing on the ground |
|---|---|---|
| 1 Dawn Valley | 5.9 s, 6.6 s (both at the lanterns) | 8.1 s, 12.1 s |
| 2 Pencil Wood | 5.5 s | 6.5 s, 5.5 s |
| 3 Mirror Flats | none over 2 s | 20.1 s |
| 4 Kite Highlands | 8.1 s, 3.8 s | 16.3 s, 11.3 s |
| 5 Harbour of Bells | 3.7 s | 22.1 s, 12.2 s |
| 6 Kiln Downs | 8.2 s | 26.3 s, 12.2 s |

A player who shoots well empties the sky sooner, so in play the quiet is longer still. Most of the long quiet sits round the lanterns, where
the fair-respawn rule keeps the stretch empty. The land itself is mostly blank parchment with a few pencil bumps (Legs 3-6 especially).

He approved, word for word in substance:
- **More action:** the lantern stretches stay free of anything that can hurt you (a respawn stays safe) but fill with harmless things to shoot
  and seed; new enemy groups go in wherever a pilot who shoots well finds the sky empty for more than about 3 s; a downed phoenix's ash always
  rises before it can scroll off the screen.
- **More interesting ground:** each leg gets its own pencil scenery drawn into the land, at no cost to the Pi (Dawn Valley farms and fields,
  the Pencil Wood trees and paths, the Mirror Flats salt cracks and pools, the Kite Highlands stone walls and heather, the Harbour of Bells
  quays and moored boats, the Kiln Downs hay meadows and kilns), and more ground targets go into the stretches that are empty today.
- Legs 1-5's pins are re-taken on purpose, since their data changes.

## Goals

- No leg leaves the sky empty for long: outside the lantern stretches, a steered pilot that shoots well never flies more than `ACTION_GAP_MAX`
  (3 s) with no air craft, no enemy shot and no turret on the screen.
- In every lantern stretch (and the start's), something harmless to shoot or seed is always on the screen.
- No leg leaves the ground bare for long: no stretch of more than `GROUND_GAP_MAX` (3 s of scroll) with no ground target on the screen.
- Every leg's land is drawn with scenery of its own place on every strip, in the land's band, as pencil (and colour under a seed's mark).
- A downed phoenix's ash rises on the screen.

## Non-goals and anti-goals

- No new enemies, obstacles or abilities; no rule change outside world 22; no change to the leg's words or music.
- Never unfair: the respawn stretch stays free of anything that rams or fires; a harder leg is fine, a cheap death is not.
- Scenery never looks like a target: it is flat pencil (no shadow, no colour until a seed), it never rams, shoots or catches anything.
- No Pi cost: scenery is baked into the land's strips (a function of the row and the seed, as today), never drawn per frame.
- Art stays world 22's simple pencil (vault `world-22-art-simple`), only fuller: the journey over the glitter.

## How it works

### Harmless things in the lantern stretches

- The quiet rule (`test/core/course-fair-kit.js` `quiet()`) keeps out what can hurt: every kind but the harmless ones. The one harmless kind
  is the sleeping `'stone'` (`HARMLESS = ['stone']`, defined once in `test/core/course-fair-kit.js`, since only the data rules read it): it never rams, never fires, takes shots and
  seeds and pays `GROUND_SCORE.stone`. A crate is not harmless in this sense: it drops a pickup (a random one when its entry names none,
  `course-ground.js`), so crates in every lantern stretch would shift the drops and the medals.
- The legs' "first creature alone" rules (`lone` in `course-fair-flats.js`, `alone` in `-highlands`, `fresh` in `-harbour`, `bird` in `-kilns`)
  allow a `HARMLESS` spawn in their window as they allow a lantern: a stone does not stand between the player and the new creature.
- A new data rule: from each lantern's arrival on the screen through its quiet stretch (and the start's), at least one stone is on the screen.
- A respawn clears every ground object and rebuilds from the record (`course-check.js` `respawn`), so the stones of a stretch come again.

### More enemy groups

- A new measure, `pacing(level)` in the test kit: the clear kit's steered, shooting flight (`course-clear-kit.js` `flyCourse`: invulnerable,
  fire held, steering to the ground targets) over the leg, returning every stretch with no live air craft in view, no enemy shot and no turret
  in view. It skips the intro, the start's and every lantern's quiet stretch (the stones fill those), the hold while it stands and the run-out
  after it. A test asserts none is longer than `ACTION_GAP_MAX` for every leg. It is measured from play, deterministic, and reads the constant.
- Sized on 2026-11-29 with a prototype of this measure (scratchpad `pacing.mjs`; it did not yet skip the lantern stretches): stretches over 3 s
  per leg were 2, 1, 0, 2, 3 and 3 (Leg 1: 8.5 s and 6.5 s at the lanterns; Leg 4: 11.3 s at 28 s; Leg 5: 3.2, 6.2, 12.2 s in its first half;
  Leg 6: 11.0, 8.6, 3.1 s). A handful of new entries per leg, not a re-authoring.
- Where a leg's own rule keeps its creature out (none alive when a hold stops, the lone window), the gap is filled with turrets or the leg's
  other Hush (a turret in view counts as action).
- Each leg's data gets new air entries (the leg's own Hush, as its design's stretches describe) where the measure finds a gap. The leg's own
  fairness rules (first creature alone, none alive at a hold, crane and stack rules, and the rest) still pass.

### More ground targets

- A static data rule, in the on-screen form the measurement used: a ground target at row `at` is on the screen while `dist` runs from
  `at - SPAWN_Y` for `HEIGHT` px, so between two consecutive hurtable ground spawns (the kinds in `GROUND_SCORE`) the screen is bare for
  `at2 - at1 - HEIGHT` px of scroll; that, and the stretch from the start to the first, is at most `GROUND_GAP_MAX * speed`, up to the hold's
  stop. Each leg's data gets ground targets (turrets, crates, stones, and its own: shards, cranes, stacks) where it fails, each still passing
  the leg's own rules (a shard keeps away from a lantern, a crane leaves the band open, and the rest).

### The phoenix's ash rises on the screen (core, Leg 6)

- A heap drifts with the land until it reaches `ASH_FLOOR_Y` on the screen, and waits there (its row moves with the scroll so its y holds)
  until it rises or is put out; so every heap is on the screen when its time is due. `ASH_FLOOR_Y` is bound on both sides:
  - the gun reaches it: the ship's shots fly up, so the ship must fit below it (`ASH_FLOOR_Y` well above `FREE_ZONE.y1`, 1040), and
  - a loop round it fits: `ASH_FLOOR_Y + LOOP_FIT` (the radius of a loop of `LOOP_MIN_AREA` with room, about 130 px) is at most `FREE_ZONE.y1`.
- A bird that was itself reborn (`reborn: true`) folds to nothing: no heap. Every downed bird rises once unless put out, never in a chain
  (this closes the Leg 6 open item of a heap that could rise forever).
- A respawn already clears every heap (`respawn` empties `course.ground`), and the hold's break clears every heap (`clearElderAsh`).
- `REBIRTH_SECS` goes up from 3 to give a keyed loop time, to the value that meets the kindle measure below, with `BREAK_SECS.ash` still well
  inside the stir. The view keeps the waiting heap smouldering (its existing stir glow) so it reads alive.
- Kindle measure (a flight test, from the scratchpad sweep `kindle6.mjs`, Leg 6's speed, fire on): the bird downed by the gun from below, then
  a loop round the heap, keys and pointer, at least `KINDLE_STARTS` start offsets: the pointer kindles at least 23 of 24 with a vulnerable ship
  (today 23 of 24), and keys at least 18 of 24 with the ship invulnerable (the loop alone; today 6 of 24).

### Scenery

- Each land file draws more of its place, as a function of the row and the seed, baked into the strips:
  - **Dawn Valley** (`course-land-valley.js`): farm houses with roofs, hedgerows between fields, a lane, haystacks, beside its fields, river and trees.
  - **Pencil Wood** (`course-land-wood.js`): denser canopies, fallen logs, ferns and toadstools, side paths.
  - **Mirror Flats** (a new `course-land-flats.js`, the leg has none today): a network of salt cracks, mirror pools that hold a little sky, salt cones.
  - **Kite Highlands** (`course-land-moor.js`): dry-stone walls running across the moor, denser heather and gorse, cairns, a burn (stream).
  - **Harbour of Bells** (`course-land-harbour.js`): quays with bollards, moored boats, piers, buoys, rope coils, water lines.
  - **Kiln Downs** (`course-land-kilns.js`): striped hay meadows, hayricks, hedges, small kilns, a stream with stars in it.
- A test per land: every strip of the leg holds at least `SCENERY_MIN` pieces in the band (count from the land's own scatter), and Legs'
  other lands are unchanged by another land's work.
- Bake bound: the scenery is paths into the strip bake, no new canvases, no gradients or `shadowBlur`; a test paints one strip of each land
  into a counting context and asserts at most `BAKE_OPS_MAX` draw calls (`BAKES_PER_FRAME` stays 2), so the baking frame stays cheap on the Pi.

## Measuring

- `pacing` (no sky gap over `ACTION_GAP_MAX`), the ground-gap rule and the harmless-in-view rule pass for all six legs.
- The clear kit clears every leg within its pars (course pars are worked out from the length, so they move only if a length does).
- The kindle measure above.
- Difficulty reading, reported to the owner, not gated: the fingerprint kit's mortal autopilot (`fingerprint-kit.js`, 60 s) per leg, its
  `shipHit` and `kill` before and after. The lagged balance harness cannot fly a course, and world 22's lobby scores are set by hand
  (`src/core/ratings.js`), so neither moves.
- Legs 1-5's pins (`test/core/leg-N-unchanged.test.js`) are re-taken on purpose with this work, their comments say so and why; the
  worlds 1-21 pins do not move.
- A look at each leg's land in the browser: fuller, of its place, still simple pencil, targets still clearly targets.

## Calls I made (the owner may overrule any)

- 3 s is the sky gap and the ground gap (his "about 3 s").
- Harmless means the sleeping stone only (a crate drops pickups); the lantern stretch keeps its walls wide open as now.
- The ash heap waits at a floor row rather than scrolling off; a reborn bird leaves no heap; the rebirth wait goes up for keys.
- A leg may come out harder (more fire on screen); the difficulty reading goes to the owner with the report.
- Saved best runs of world 22 legs in the Cinema were recorded on the old data and will no longer replay true (world 22 is not released, so
  `RUN_V` stays 11 and other worlds' runs are untouched).

## Settled before planning (the builder check's questions, my calls)

- **Stones are a data rule.** At every `dist` of each quiet stretch (and from the lantern's arrival on the screen) at least one stone spawn is on
  the screen by the data (several, spread); a player who shoots them all has chosen to. The rule is static, not a flight test.
- **The rise clock runs from the fold**, as today, and keeps running while the heap waits on the floor; a heap goes only by rising, by a hit, a
  loop or a wash, a respawn or the hold's break. A heap downed low waits longer on the floor: that is the window.
- **If `REBIRTH_SECS` alone cannot reach the kindle measure**, `ASH_FLOOR_Y` may move inside its bounds; `REBIRTH_SECS` stays at most 5 s; the
  best reached is recorded as a ruling and reported, not forced.
- **Scenery is quieter than any target:** pencil only on the sketch (no fill, no shadow, line alpha no higher than the land's scatter today),
  no closed ring the size of a ground target (`GROUND_R`); its colour lives on the painted twin as the valley's fields do (the bake already
  paints both, `paintStrip(g, painted, ...)`). An independent look judges it, then the owner on his flight.
- **The ground-gap rule counts data spawns only** (an ash heap is made in play); one stone counts for both rules; it runs over the data rows up
  to the hold's stop.
- **`pacing` is a hard gate on the clear kit as it is**: its steering is not changed (that would move every course pin).
- **Other world 22 tests that read the legs' data** (counts in `levels-8*.test.js`, measured seeds in the flight tests) are updated in the same
  leg's task, re-taken values with a comment saying why; world 1-21 pins never move.
- **Leg 3 has no land of its own:** `paintStrip` falls back to the valley's for `LAND_FLATS`. It gets `course-land-flats.js` and its own branch
  in `paintStrip` (before the valley's scenery task, so the valley's new scenery changes Leg 1 alone).

## The owner's follow-up: shorter calm at the lanterns (2026-11-29)

He was told the lantern stretches stay enemy-free for about 6 s, twice a leg, and answered: "6 seconds burns an entire weapon without gaining
any points". So:
- **The quiet stretch is the respawn's own window only:** spawn rows `(record, record + speed * RESPAWN_SAFE]`, where `record` is the dist the
  checkpoint is reached at (`at + onLine`), about 2 s. The part from the lantern's row up to the record (about 4 s) was there so the screen a
  respawn shows matches the first pass; it is not a safety need: a respawn clears the screen and the rows already passed do not come again
  (`course-check.js`), so flights may come up there on the first pass. `quietStretches` returns the shorter ranges, `quiet()`, `stoneless` and
  `pacing`'s skip follow, and each leg gets flights in the freed rows so that `pacing` passes with the short skip.
- **A power's clock waits while nothing hostile is on the screen** (world 22): see the arsenal design.

## Order of the work

- The ash core first, with all five Leg pins green.
- Then one leg's data a task, re-taking only that leg's pin (Leg 6 has none) while the others stay green.
- Then the scenery, one land a task, view only: no pin moves.

## Left to the builder

- Where the new entries go and which Hush (from the leg's own set), the exact rows of the new ground targets, the scenery's shapes and counts,
  `ASH_FLOOR_Y` (inside its bounds), `REBIRTH_SECS` (to meet the kindle measure), `SCENERY_MIN`, `BAKE_OPS_MAX`, whether Leg 3 needs its own
  land file (it has none today).
