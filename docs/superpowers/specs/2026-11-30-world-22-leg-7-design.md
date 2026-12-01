# World 22, Leg 7: the Last Page and the Thirty-Feather Bird — design

Status: built, local (branch `world-22-leg-7`, not pushed), waiting for the owner's flight. The owner's asks (2026-11-30), approved in conversation; he then said "yes just do it. no more questions", so every call below that he did
not make is marked **(my call)** and listed in the report for him to overrule. Branch `world-22-leg-7`, cut from `main` (cfc1e1c).
Parent designs: `docs/superpowers/specs/2026-11-22-world-22-journey-design.md` (R74) and the Leg 2-6 designs beside it, the pacing, arsenal and
trophy designs of 2026-11-29. Everything they say holds here unless this file says otherwise.

## Intent

The owner, 2026-11-30: "now we must end it with a crazy level which is difficult to survive in. Like reaching the end will generate a 1000000
points. and a weapon which shoots to all directions 360 degrees". In the conversation that followed he decided:

- **No lanterns.** Losing the last life starts the leg over from the beginning ("yes").
- **The 360° gun is a pickup like the other power-ups** ("no, it must be like the other powerups"), **in Leg 7 only** ("leg 7").
- **Everything from Legs 1-6 at once, faster and thicker the further you go, plus a new creature** ("yes + a new one").
- **Much longer than the other legs** ("it may become a longer leg too. much longer"): about six minutes, three times a leg's two (my figure, told
  to him without objection).
- **The star is the Thirty-Feather Bird** ("yes just do it"): a great bird made of every Hush the light has met, after the old Persian tale of the
  birds who go looking for their king and find that the king is themselves. In the story the light drew this land and forgot; the bird is the last
  of the forgetting, and when its last feather falls, what is left is drawn in the same hand as the glider's ribbon.

This leg ends the journey: the spec's "the world grows a level at a time and never needs an ending" gives way to seven legs, the seventh the last.

## Goals

- **Leg 7, the Last Page** (place name my call): about six minutes of scroll, the hardest course in the game, flown with all six abilities from the
  start (`starts: ['seed', 'line', 'lasso', 'brush', 'voice', 'light']`) and no checkpoint at all.
- **Every creature and obstacle from Legs 1-6, ramping:** six stretches; each brings the next leg's Hush and obstacles on top of what came before,
  thicker and with more fire, and the sixth throws everything at once.
- **The nova** (code name, my call): a timed power-up, dropped like the others by carriers and crates, only in Leg 7, that fires a ring of shots
  all round the glider every time the gun fires.
- **The Thirty-Feather Bird:** seen crossing the sky over the leg, shedding the Hush that come next, and fought at the end.
- **The prize:** clearing the leg (the bird down, the run-out flown) adds **1,000,000** points.
- Leg 7 in the level grid after Leg 6, playable any time like every other level (**my call**, following every level so far): 112 levels in all.

## Non-goals

- New music (the world's `road` loop), new controls, Hardcore, a new ability (Leg 7 has none: the nova is a pickup, at his word).
- New story words. The owner's words are approved word for word, and he has not given any for this leg. So Leg 7 gets no opening card for now, and
  its trailer keeps the last card every leg has ("THE ROAD GOES ON."). The report offers him candidates (an opening card, an ending card).
- Lavish art: world 22's simple bar holds ("art a bit primitive but not the issue now, gameplay first", 2026-11-28).

## Anti-goals

- **Legs 1-6 or worlds 1-21 changing.** Leg 6 gets its replay pin before any core edit; the nova never enters `POWERS_22` (that would move
  every other leg's random drops). Each new rule is scoped to data only Leg 7 has.
- **An unfair death:** everything that kills is readable on screen and the course's fairness rules still hold (band open, no unreadable spawn
  on the glider). "Hard" comes from density, fire and length, never from a trick.
- **A leg only the nova can clear:** the clear kit (gun and seeds, no loops, no pickups) still clears it, the bird included, with the ship made
  invulnerable for the proof.
- **The nova hurting its own ship:** a ring shot that meets a mirror shard is spent on it, never thrown back (shards return the plain gun's shots
  as before, course-shard.js).
- Slowing, easing or capping the pointer (R68).

## Approaches

- **A. Data plus three small core pieces (picked).** The leg is data built from set-pieces of the earlier legs; the core gains the nova, the
  bird's hold and the prize, each behind a key only Leg 7's data has. Death without a checkpoint already rebuilds the leg from checkpoint 0
  (`startCheck`, course-check.js), so "start over" needs no code.
- B. A boss-world finale (a world 23 with waves and a boss): drops the course rules, the abilities and the story; not what he asked.
- C. A procedurally generated endless gauntlet: no designed ramp, no end to give the prize at, and it breaks the fairness proofs.

## How it works

### No lanterns, start over (data)

- Leg 7's spawns hold no `checkpoint`. The last life lost rebuilds the leg from its start: score 0, lives `LIVES`, the six abilities, every
  entry spawning again. The rules that assume a lantern (the quiet stretch before one, the respawn screen) simply find none; any rule kit that
  requires one skips Leg 7 by its data, never by its id. The HUD likewise hides the lantern icon and its count for a course whose spawns hold no checkpoint.
- A death after the bird has fallen is no respawn (stepRespawn's existing rule): the leg runs out and clears, prize included. Said in the report.

### The nova (core, Leg 7 only)

- A power `'nova'` (`NOVA` in kinds.js), timed like the arsenal's powers (their duration constant), shown as a pickup and in the HUD as they are.
- **Drops:** a level may name its own drop list, `level.course.powers`; Leg 7's is `POWERS_22` plus `NOVA` listed `NOVA_WEIGHT` (3; 6 since world 22's four guns joined its drops, 2026-12-01) times, so about a quarter of its drops are one. Its pickup pop-up says RING SHOT. Every other level has none
  and draws from `DROPS` as before, so no other level's rng draws change. Carriers and crates drop it as they drop the others.
- **Fire:** while it runs, each time the gun would fire its shot, it fires `NOVA_N` shots instead, evenly round the circle from the glider,
  the first straight up, each at the plain shot's speed and damage. It obeys the gun's cadence (and auto-fire, F).
- Ring shots are ordinary shots everywhere else: they hurt air craft and the ground as the plain shots do, break incoming bullets (course-cut.js),
  and are dropped once outside the screen on any side (world-step.js `inside`). A ring shot meeting a shard is spent, not returned.
- `NOVA_N` is a named constant chosen so the ring holds 60 fps on a Pi 4 with the leg's heaviest stretch (start at 16; the plan measures it).
- View: warm white bolts with the gold core (never the enemy's hue), a sun-wheel pickup icon in the world's paper style, a bright chord on pickup.

### The Thirty-Feather Bird

- **Flyovers (view only):** `level.course.flyovers`, a list of `[at, fromX, toX]`: as the scroll passes `at` the bird crosses the top of the
  screen from `fromX` to `toX` over `FLYOVER_SECS`, high above the play (it hurts nothing and nothing hurts it), and feathers peel off it
  and drift down. The data places the stretch's new Hush where those feathers fall, so the bird is seen bringing them. The core never reads
  the list; it costs no hash.
- **The finale, a hold with `elder: 'bird'` and no gates.** When the scroll stops the bird comes down and the hold breaks when it falls (the
  one new hold rule; the data check allows a gateless hold only with this elder). Like the elder phoenix (course-elder-phoenix.js) it is parts in
  `world.aliens` whose places are a pure function of its clock and the orbit (no rng): nine parts (`BIRD_N` = 9): body, head, three wings a side, a tail fan. It
  counts as one flight, but, unlike the other elders, the hold's flights keep coming while it flies, an earlier leg's Hush in turn (Smudges,
  Flocks, a Kite Train, a dragon, a phoenix), within `HOLD_FLIGHTS_MAX`.
- **Its attacks,** a pure function of its clock and hp: it circles over the band, sheds fans of feather shots (the existing `'rain'`
  pattern), and below half its hp it flies faster and fans denser. Body hp `BIRD_HP` (tens of seconds of steady fire); wings and tail soak
  shots aimed at the body.
- **Thirty feathers:** its flight feathers (11 a wing, 8 in the tail), which the view draws, and one falls away each time the body loses `BIRD_HP / 30` (read from hp: no
  state). At 0 every part folds (`'birdFall'`), the hold breaks, the flood washes the sky as every hold break does.
- **The reveal (view):** as it falls the grey drains off and the bird is drawn again in the glider's own gold ribbon line, coloured in, and it
  flies up beside the glider through the run-out.
- The bird is alive like every world 22 star (bends, breathes, flinches on a hit, winds up before a fan; vault notes `boss-alive`,
  `art-ambition`) and must read as a great bird at a glance. Its feathers show the earlier Hush: kite paper, dragon scale, phoenix ember,
  mote and box-kite slate.

### The prize (core)

- `level.course.prize`, Leg 7's set to `FINALE_PRIZE` = 1,000,000, is added to the clear bonus when the leg clears (world-step.js, the
  `'cleared'` event's `bonus`), flat, never multiplied by the combo. It has its own `'prize'` event and big pop-up (react-fight.js) and a fanfare, apart from the `'cleared'` bonus pop-up.
- The medal and par for Leg 7 come from `parOf` like every leg's, prize included; the HUD, results and Cinema show seven digits;
  stored bests take it.

### The leg (direction for the data)

- Speed about 250 px/s (above Leg 6's 240), length about six minutes, a new seed, `OWN[22]`'s value above Leg 6's.
- **Six stretches of about a minute,** each opened by a flyover whose feathers bring its new Hush:
  1. Legs 1-2: kites and darts, standing stones and turrets, crates, pillars, the walls, Smudges and thorn hedges.
  2. \+ Leg 3: Flocks and mirror shards.
  3. \+ Leg 4: Kite Trains and gust lanes.
  4. \+ Leg 5: bell cranes and Margin Dragons.
  5. \+ Leg 6: kiln stacks, Cinder Phoenixes and their ash.
  6. Everything at once, the thickest.
  Then the hold: the Thirty-Feather Bird. The run-out, the prize, the last card.
- The land (my call): each stretch flies over the land of the leg it brings back (the valley, the wood, the flats, the highlands, the harbour,
  the kilns), so the last flight passes through every place the light has painted, and the sixth stretch and the hold are **the Last Page**:
  blank parchment ruled with faint construction lines. If switching lands mid-leg proves costly in the view, the whole leg is the Last Page with
  each stretch's scenery, and the report says so.
- Data is built from set-pieces (a Smudge pair, a hedge, a Flock row, a train run, a crane quay, a dragon, a stack row, a phoenix), each a function
  of its row, in files under 200 lines. The leg's own rule file states which fairness rules it keeps (all of the general ones) and any it relaxes,
  with the reason.

## Checks

- The clear kit (invulnerable steering pilot, gun and seeds) clears Leg 7, the bird included; its replay hash is pinned once built.
- **Hard to survive, measured:** the steering pilot with invulnerability off flies Legs 6 and 7; the report gives hits and restarts.
- **Replay length:** a six-minute leg with restarts can run past `MAX_TICKS` (30 minutes). The plan checks what the recorder, the Cinema and
  the trailer do with such a run and makes the over-long case safe (the game plays on; no trailer is cut from a run it cannot hold).
- Legs 1-6 pins and `worlds-unchanged.test.js` unchanged; `RUN_V` stays 11.
- The count goes to 112 levels everywhere: `CLAUDE.md`, README, `llms.txt`, the page meta, `og.html` and a re-rendered `og.png`; changed
  customer text passes `customer-words`.
- A browser run of Leg 7: the nova, a flyover, the bird and the prize seen, no console errors, 60 fps.

## Left to the builder

The exact numbers (hp, cadences, `NOVA_N`, the fan sizes), the set-pieces' layouts, the bird's art within the bar, the sounds.
