# World 22, Leg 4: the Kite Highlands — design

Status: approved by the owner, 2026-11-28 ("yes", to the pitch and its words). Branch `world-22-leg-4`, cut from `world-22-leg-3` (pushed, no PR).
Parent designs: `docs/superpowers/specs/2026-11-22-world-22-journey-design.md` (R74), `2026-11-23-world-22-leg-2-design.md` and
`2026-11-28-world-22-leg-3-design.md`. Everything they say about courses, checkpoints, rule B, holds, the run-out, shooting, the line, the
lasso and the art bar holds here unless this file says otherwise.

## Intent

The owner (2026-11-28), after Leg 3 was built and pushed: "go to leg 4 and be creative and surprise me". Four concepts were drafted from
different angles (a new verb, the story table, breaking a convention, an inversion of the hands) and scored by three judges (delight,
depth, buildability); the owner approved the winner, "Your brush", with its words, word for word:

- opening card **"THE WIND TURNS THE PAGE."**
- ability caption **"YOUR BRUSH."**

The idea: since Leg 2 the line has been a shield and since Leg 3 a loop has been a net, and both are spent once used. In Leg 4 the ink the
player threw away turns out to be the strongest part: closing a loop sends a bead of colour racing back down the line they flew to get
there, bursting colour onto the ground and cutting any Hush that touches it. The line is the fuse, the loop is the match, and the seed's
colour is what runs. The player finds they were drawing their attack all along. In the story the light picks up a brush: pencil and colour
together, the tool of whoever drew this land.

## Goals

- A fourth leg of about two minutes, harder than Leg 3, flown with the seed, the line and the lasso from the start.
- **Your brush:** a closed loop's colour runs back down the tail of the line, breaking ground under it and leaving it wet for a moment, and
  wet ink cuts air craft. All three earlier abilities feed this one; nothing new to press.
- A new kind of Hush that the gun answers slowly and the brush answers beautifully (the Kite Train), met once before the brush is found.
- A new obstacle that bends the old answers (gust lanes push enemy fire sideways).
- Cut Hush are not destroyed but freed: a kite the wet ink cuts turns to colour and flies away (the view; the core counts a kill).
- Leg 4 in the level grid beside Legs 1-3, playable any time (Normal): 109 levels in all.

## Non-goals

- Hardcore: later, its own design. New controls (no new button: it would change the replay format). New music (the world's `road` loop).
- Lavish land art and the trace's art (the compass rose): after the owner's flight, as with Leg 3 (vault note `world-22-art-simple`).

## Anti-goals

- Legs 1, 2 or 3 changing: each is pinned before any core change (Leg 3's pin is new, the first task).
- Slowing, easing or capping the pointer (R68). Gusts never push the ship, its shots or its ink.
- A run that sweeps the whole screen: the lasso's ink cap (`LASSO_INK`), its recharge and bites in the chain bound it.
- Anything that stands in the band and rams but can't be shot.

## Approaches (for Leg 4's ability)

- **A. Your brush, the run down the tail (picked, owner-approved).** Builds on the line and the loop the owner loves; one small hook where
  `closeLoop` already keeps the tail; deterministic; no new input.
- B. Your stillness: let go of the controls and a calm opens round the glider that stops incoming fire. The biggest single surprise, but it
  works against the line and the lasso (a still ship draws nothing). Runner-up; kept for a later leg.
- C. Your breath, a freed kite ally: a loop round a tethered kite frees it to fly beside you as a shield. A lovely story turn, but a new
  long-lived physics body. Its healing idea is grafted onto A: cut kites fly away freed.
- D. Your wind, the pace set by where you fly. Breaks the oldest scrolling rule, but every fairness rule would have to hold over a range of
  speeds, and it leaves the line and the lasso alone.

## How it works

### Your brush (core, world 22 only)

- The ability `'brush'`. Leg 4 starts with `['seed', 'line', 'lasso']`; its first lantern grants `'brush'`. Without it nothing changes.
- **The tail:** when a loop closes, `closeLoop` (course-lasso.js) rubs out the loop and keeps the older ink, `line[0 .. j-1]`. With
  `'brush'` held and a tail left (`j > 0`), the segment just before the loop, `line[j - 1]`, turns wet on that tick: the run starts.
- **The run:** every tick, the colour moves from each segment that has just turned wet to the one before it, `RUN_HOPS` segments a tick
  (pick 2: 2 x `LINE_STEP` x 60 is about 1,900 px/s), toward the oldest end, only while the chain is unbroken (each segment starts exactly
  where the one before it ended, the lasso's chain test). It stops at a bite, at the oldest segment, or at a segment already wet. A run
  never goes forward, never wets a segment twice, and needs no rng.
- **The wash:** while a segment is wet, every ground object that shots can hurt (lanterns never) within `RUN_R` px of the
  segment (its edge: `GROUND_R` for round things, the box for pillars and thorns) takes `RUN_DMG` hits, with the usual score, kills and
  crate drops, at most once per `WET_SECS` (a `washed` countdown on the object): the land is dragged under the wet brush, so a rope paints
  the band that scrolls under it while it is wet. A shard breaks with no throw-back (no shot hit it). Targets for tuning: a stone the rope
  lies across breaks; a cairn gate the rope runs along loses about a third of its hp. Each wash leaves a colour mark under the object
  (`{ x, at, r: RUN_MARK_R }`, the land's own coordinate, as a seed's mark) and says `'runBurst'` { x, y }.
- **Wet ink cuts:** a segment stays wet for `WET_SECS` s ((TRAIN_N - 1) x TRAIN_GAP + WET_SLACK, so one wet rope can take a whole train) after it turns wet. While wet, any live air craft whose disc touches it
  is cut: killed outright (`hurtAlien(world, a, a.hp)`, score, combo, the usual drop rules), saying `'brushCut'` { x, y } beside its
  `'kill'`. Wet ink still stops enemy shots, as all ink does. Once dry it is ordinary ink until its life runs out.
- The lasso's recharge, ink and life are unchanged. A respawn clears the line, so a run never spans a death. A dead ship's ink keeps
  running (it lies on the screen); the ship draws nothing new.
- Plain data: a wet segment carries its wet age `w` (s), which ages with `dt` as `t` does; the hash adds it only for segments that have it, so
  Legs 1-3 hash as before. Wetness never lengthens a segment's life: a wet segment that ages out or is bitten goes as any ink does, and a
  run that reaches the gap it left stops there (my call).
- The land is dragged under the wet brush (my call): while a segment is wet (under `WET_SECS`), every ground object that shots can hurt (not a
  lantern) within `RUN_R` of it takes `RUN_DMG`, at most once per `WET_SECS` (the object carries `washed`, s, counting down and deleted at 0;
  the hash adds it only while present). Each wash leaves a colour mark under the object and says 'runBurst' there. At the scroll's real speed a
  rope is over a stone for well under a second, so the burst at the moment of the loop (the first design) broke nothing; the wash does the work
  as the ground passes under the ink. Wet ink also cuts air craft, as before.

### The new Hush: the Kite Train

- `TRAIN_N` (pick 8) grey box kites on one string, snaking down the band on one sine path, each kite `TRAIN_GAP` s behind the one before
  (the train is about 900 px long, more than one loop takes). Each is an ordinary air craft: it rams, and shots hurt it.
- The head kite is a gunner (fires `'aimed'`); the body kites have `TRAIN_HP` (pick 2) and fire nothing. Shooting a train is slow and the
  head stings; a wet rope laid across its path, ahead of it, cuts the kites one after another as they fly through.
- One drop for the whole train, from the last kite to die, as the Flock's (a kite that leaves the screen is gone, not killed). No rng.
- Never in a hold's flights. Data rule: no train alive when a hold starts.
- The view draws the string between live kites; a cut kite's string end flutters away with it.

### The new obstacle: gust lanes

- Bands of the land, level data `gusts: [[at, h, v], ...]` beside `walls`: a lane runs from `at` to `at + h` of scroll and pushes every
  enemy bullet inside it sideways at `v` px/s (in enemy time). Lasers are not pushed (they are beams). The ship, its shots, its ink and the
  air craft are never pushed.
- A pure function of the scroll and the data: nothing new to hash or to snapshot at a lantern.
- `|v|` at most `GUST_V_MAX` (pick 160). Data rules: no gust lane over a hold's stop or within a lantern's quiet stretch.
- The view: soft pencil hatching streaming in the lane's direction.

### Leg 4 in the course of the leg (direction for the data)

- **Stretch 1, the moor's edge** (seed, line, lasso): kites and Smudges, the first gust lanes alone to show fire curving, turrets along
  dry-stone walls, a crate, Flocks, and **one Kite Train**, alone, before the lantern: slow to shoot, its head stinging. Lantern 1 grants
  `'brush'` ("YOUR BRUSH.").
- **Stretch 2, the open moor:** right after the lantern a row of standing stones runs across the band with a Flock just beyond its far end,
  so the natural line flown to loop the Flock lies over the stones (the brush found by placement, not a tutorial). Then Kite Trains alone
  in quiet air, stone rows and turret rows to draw ropes over. Lantern 2.
- **Stretch 3, the high moor:** trains with gust lanes and Smudge curtains, Flocks in gusts, shard rows (a run breaks shards clean).
- **The hold, the Cairn Line:** a diagonal row of cairn gates (the hold kind, as the Glass Ring's), spaced so no three fit in one loop; a
  rope along the row helps, the gun finishes; its flights Smudges and kites, no trains, no flocks. The flood, the run-out, the last card.
- Speed about 240 px/s, about two minutes, a new seed. `OWN[22]` gains 1.0.

## What the player sees and hears with the plain leg

- The run: a bright bead of watercolour racing down the line, the wet ink drawn in colour (heather purple and gorse yellow) and drying back to
  ink; the bursts' colour marks on the moor.
- A cut kite turns from grey to colour and flies up and away, spinning, its string trailing (the freed Hush).
- The Kite Train's string; gust hatching; plain sprites for the box kites.
- Sounds: a brush stroke that rushes and falls in pitch down the run; a string's snap for each kite cut; the gust a soft breath.
- Leg 4's seed colours: heather purple and gorse yellow.

## Leg 4 joins the game

- `w22-4` after `w22-3`; the level grid, the lobby and the trailer pick it up as they did Leg 3. 109 levels in all, swept through the
  repo (README, index.html meta and JSON-LD, CLAUDE.md, llms.txt, og.html, og.png).
- `OPENINGS['w22-4'] = 'THE WIND TURNS THE PAGE.'`, `ABILITY_CAPTIONS.brush = 'YOUR BRUSH.'` (react-story.js).

## Measuring

- Leg 3 is pinned (fingerprint and clear-kit hash) before any core change, beside Legs 1 and 2.
- The clear kit (an unhittable steer with fire held) cannot draw loops, so every gate, train and stone row must still fall to the gun and
  the seeds: Leg 4 clears in that kit within its pars.
- A test flies a rope and a knot over a stone row and a Kite Train and shows the run, the burst, the cut and one drop.

## Data and checkpoints

- `levels-8-highlands.js` (and a second file at a seam), `land: LAND_HIGHLANDS`, two lanterns, a hold. The fairness rules of the course
  kit plus Leg 4's: no train alive at a hold; the first train after lantern 1 and the one before it come alone; no gust lane over a hold or a
  lantern's quiet stretch; no three Cairn Line gates in one loop's circle; `|v| <= GUST_V_MAX`.

## Left to the builder

- Exact numbers (all named, exported constants, first guesses to be tuned on the owner's flight): `RUN_HOPS`, `RUN_R`, `RUN_DMG`,
  `RUN_MARK_R`, `WET_SECS`, `WET_SLACK`, `TRAIN_N`, `TRAIN_GAP`, `TRAIN_HP`, the train's sine, `GUST_V_MAX`.
- Where the run steps in the tick (after drawLine, so a loop's run starts the tick it closes), and the file split.
- The plain moor floor (the Mirror Flats' or the valley's with Leg 4's paints is enough until the owner's flight).

## After the owner's flight

The moor's art and the compass rose (the trace: what it shows is his call), any trailer cards (his words), tuning from his notes (the run's
strength, the train, the gusts).
