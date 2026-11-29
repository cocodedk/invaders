# World 22, Leg 5: the Harbour of Bells — design

Status: approved by the owner, 2026-11-28 ("yes", to the pitch and its words). Branch `world-22-leg-5`, cut from `world-22-leg-4` (local).
Parent designs: `docs/superpowers/specs/2026-11-22-world-22-journey-design.md` (R74) and the Leg 2, 3 and 4 designs beside it. Everything they say
about courses, checkpoints, rule B, holds, the run-out, shooting, the line, the lasso, the brush and the art bar holds here unless this file says
otherwise.

## Intent

The owner (2026-11-28), after Leg 4 was built: "good go for 5 and drop some dragons into it". Four concepts with dragons were drafted from
different angles and scored by three judges (delight, depth, buildability); the owner approved the winner with its words, word for word:

- opening card **"THE MARGINS WAKE."**
- ability caption **"YOUR VOICE."**

The idea: grey paper festival dragons have crawled off the margins of an old sea chart. A dragon hunts by **coiling**: it wraps its long body
in a ring round where the glider is, always leaving a gap, and breathes heavy fire. Shots must find its head, and loops slip off it. At the
first lantern the light finds its voice: close a loop round a dragon's head and the loop rings like a bell; the dragon floods with colour and
is yours for a few seconds, following wherever you fly, cutting the Hush out of the sky and painting the harbour. The coil it throws round you
is your chance: lasso it right back. In the story the dragons answer to the hand that drew them.

Dragons are the owner's ask and the leg's star: they must read as dragons at a glance (horned head, whiskers, spiny back, claws, a long
segmented body) and feel alive, in the spirit of the living-boss rule (vault notes `art-ambition`, `boss-alive`), at world 22's simple art bar.

## Goals

- A fifth leg of about two minutes, harder than Leg 4, flown with the seed, the line, the lasso and the brush from the start.
- **The Margin Dragons:** the most memorable Hush yet; slow and stinging before the voice, a joy after it.
- **Your voice:** a loop round a dragon's head calls it; a called dragon follows the glider for `CALL_SECS`, cutting craft, stopping fire
  and washing the ground. Nothing new to press: the call is the lasso's own close.
- **Bell cranes:** a new obstacle whose swinging arm wipes the ink it passes, so loops are closed between swings.
- **The finale:** an elder dragon circles the three belfries of the Bell Mole (the hold), shielding them with its body; called, it is led over
  them and breaks them. When the last bell falls, every dragon called during the leg comes back in colour and circles overhead.
- Leg 5 in the level grid beside Legs 1-4, playable any time (Normal): 110 levels in all.

## Non-goals

- Hardcore; new controls (no new button: it would change the replay format); new music (the world's `road` loop).
- A stun: the story table's "a bell that stuns" becomes the bell of the call. One verb a leg.
- Lavish land art and the trace's art (the map table): after the owner's flight. The dragons get the art effort the leg has.

## Anti-goals

- Legs 1-4 changing: each is pinned before any core change (Leg 4's pin is new, the first task).
- Slowing, easing or capping the pointer (R68). A called dragon's head is the one that is capped (`CALL_V`), never the ship.
- A coil that traps: the ring never closes, so there is always a way out, and the coil is shown before it lands.
- A call needed to finish the leg: the clear kit (gun and seeds, no loops) clears it, the elder dragon included.
- Anything that stands in the band and rams but can't be shot (cranes can be shot and broken).

## Approaches

- **A. The Margin Dragons and your voice, the call (picked, owner-approved).** The enemy's coil mirrors the player's lasso; the answer is the
  lasso; the reward is a living brush stroke that follows your flight. Built like the Kite Train (one clock a part), plus one ally.
- B. Dragons the light calls home with a bell rung by holding still, and a dragon finale round a bell tower. Its finale is grafted onto A.
- C. A breakwater that wakes into a two-screen dragon. The biggest single wow, but a new body layer every rule would have to learn.
- D. Drakes the light remembers by ringing as they draw breath. A lovely beat, but less play once freed.

## How it works

### The Margin Dragons (core, world 22 only)

- One air entry with the path `'dragon'` spawns `DRAGON_N` parts (pick 14) in `world.aliens`, each an ordinary air craft (`ALIEN_R` disc,
  rams) carrying `group` and `i` (0 the head), like the Kite Train's kites. Part `i` runs `i * DRAGON_GAP` s behind the head along one path:
  fall from the top, then one full circle (the **coil**) of radius `COIL_R` round `(aim, COIL_Y)`, then leave straight out from the circle at the
  point where it came in (away from the centre: never across the ring or down the gap; changed in the final review, db3bade).
  `aim` is the ship's x, clamped into the band, taken for the whole group on the tick the head has flown `DRAGON_LOCK` s. Positions are a pure
  function of time, the spawn data and `aim`: no rng, no history.
- **The coil is shown before it lands:** from the lock, the view draws a faint pencil circle where the coil will run.
- **The ring never closes** (a constant rule, tested): the body is shorter than the coil's circumference by at least `DRAGON_GAP_MIN`, wider
  than the ship plus a part's disc with a margin, so a glider sitting at the lock point always has a gap to slip out through.
- **A coil can be looped** (constant rules, tested): a loop of radius `COIL_R` + a margin fits in `LASSO_INK`, and the head stays inside such
  a loop for long enough to draw it at the ship's top key speed with slack.
- **Breath:** the head alone, while in view, winds its jaw open for `BREATH_WIND` s and breathes `BREATH_N` `'heavy'` shots, every
  `BREATH_COOL` s; within `MAX_BULLETS`. The body parts fire nothing.
- **Hits:** body parts have `DRAGON_SCALE_HP`, the head `DRAGON_HEAD_HP` (about 2 s of steady fire). The body is armour: a shot is spent on the
  first part it touches, so the player finds an angle on the head. The head at 0 folds the whole dragon (every part dies). A body part shot
  away leaves a gap in the body. One drop per dragon, where its head folds (the build's rule, not the Train's last-part rule: a dragon whose
  body is cut away while its head flies off drops nothing); a dragon that leaves unhurt is gone.
- **The old answers:** the line stops its breath (a dragon's breath bites none out of the ink, so a half-drawn loop survives it); **a loop never catches a dragon part** (the view shows the loop
  snapping off with a ripple); wet ink cuts body parts but never a head; seeds only reach the ground.
- Never in a hold's flights, except the elder (below). Data rule: no dragon alive when a hold starts.
- The view: a horned head drawn bigger than its disc, whiskers and spine fins that lag the motion, claws on two segments, a fan tail; the jaw
  winds open before a breath; a hit makes the head recoil; parts sway. Art only: no part drawn more than `LIFE_MAX_PX` from where the core
  puts it. A folding dragon throws one shared burst of paper scraps (within the 600 cap), not one per part.

### Your voice, the call (core)

- The ability `'voice'`. Leg 5 starts with `['seed', 'line', 'lasso', 'brush']`; its first lantern grants `'voice'`.
- With `'voice'` held and no called dragon flying, a closing loop whose polygon holds a hostile dragon's head centre **calls** that dragon:
  its parts leave `world.aliens` quietly (no kills), the catch scores `DRAGON_CALL_SCORE` once and drops one pickup, `'dragonCall'`
  { x, y, poly } is said, `course.called` counts it, and the dragon becomes the ally. The loop still catches everything else as a loop does.
- **The ally** (`course.ally`, plain data, or null): its head follows the ship's recent path, `CALL_LAG` s behind, never faster than
  `CALL_V`; the body follows the head's own path, part `i` the same spacing as before. For `CALL_SECS` (pick 5) each part:
  - stops any enemy bullet it touches (lasers pass; no bite: it is not ink);
  - cuts any live air craft it touches (a kill, as wet ink's cut; a hostile dragon's head only by the ally's head);
  - washes the ground under it (the brush's wash: `RUN_DMG` at most once per `WET_SECS` per object).
  It never touches the ship. When `CALL_SECS` is up it climbs off the top of the screen, freed, in colour, and is gone.
- One ally at a time. A respawn sets `course.ally` to null (a call never spans a death). `course.ally` and `course.called` are hashed only
  when present, so Legs 1-4 hash as before. `course.called` is never rolled back (a call made stays made).

### The new obstacle: bell cranes

- A dock crane on a quay at the band's edge: a ground kind `'crane'` whose arm swings across the band like a clock hand, its angle a pure
  function of the scroll (`dist - at`), its reach `CRANE_L`, with a bell at the tip that clangs at each end of the swing (`'craneClang'`).
- The arm rams the ship's swept path and **wipes the ink it sweeps through** (the line, a half-drawn loop); a called dragon is not wiped.
- It can be shot (its arm or pivot) and broken (`GROUND_SCORE` kind); seeds, washes and loops treat it as round at the pivot. A broken crane's
  arm drops and no longer rams or wipes.
- Data rules: the arm leaves at least `BAND_MIN` of the band open at full reach; no crane in a lantern's quiet stretch or at a hold.
- The view: the crane, its arm, the bell, and the sweep's pencil arc on the water so the reach is always visible.

### The finale: the Bell Mole and the elder dragon

- The hold: a breakwater carrying three belfries (the hold's gates, ground gates as the Glass Ring's and the Cairn Line's).
- When the scroll stops, an **elder dragon** comes down and circles the belfries (a dragon on an elliptical orbit round the gates' centre, wider
  than the outer belfries and low enough that its top stays on the screen (db3bade), `ELDER_N`
  parts, bigger hp) for as long as it lives; its body is a moving wall that soaks shots aimed at the belfries, while seeds still fall through to
  them. It breathes. It counts as one flight, and while it lives no other flights come (`HOLD_FLIGHTS_MAX` counts dragon heads, not parts).
- Gun and seeds can kill it and break the belfries (the clear kit does). Called (a loop round its head), it is an ally like any other: led
  over the belfries, it washes them.
- When the last bell falls (the hold breaks), every dragon called during the leg (`course.called`) comes back in colour and circles overhead
  through the flood and the run-out (the view only).

### Leg 5 in the course of the leg (direction for the data)

- **Stretch 1, the outer harbour** (seed, line, lasso, brush): kites and Smudges, turrets on the quays, the first bell crane alone, a Kite
  Train, gust lanes, and **one dragon alone** before the lantern: it coils round you, loops slip off it, the gun plinks its body. Lantern 1
  grants `'voice'` ("YOUR VOICE.").
- **Stretch 2, the inner harbour:** right after the lantern a dragon coils in open water with a Flock wheeling beyond it, so the natural loop
  round the coil calls it, and the called dragon is led through the Flock (the call found by placement). Then dragons with cranes apart, a
  turret row to lead a called dragon down. Lantern 2.
- **Stretch 3, the quays at dusk:** two dragons coiling at once (call one and set it on the other), cranes with Smudge curtains, a Kite Train.
- **The hold, the Bell Mole:** the elder dragon round three belfries; its flights Smudges and kites once it is gone. The flood, the dragons
  called come back, the run-out, the last card.
- Speed about 240 px/s, about two minutes, a new seed. `OWN[22]` gains a value above Leg 4's.

## What the player sees and hears with the plain leg

- The dragons: grey paper, horned and whiskered, alive as above; the coil's pencil circle; the jaw before a breath; the loop snapping off.
- A call: the loop rings, colour floods the dragon from head to tail (harbour vermilion and lamp gold), it rears and follows; its wash paints
  the harbour; freed, it climbs away.
- The cranes, their arcs, the bell; the belfries; the called dragons circling at the end.
- Sounds: the call's bell (in the road loop's major scale), a dragon's breath (a paper hiss), the crane's clang, a fold (paper crumpling).
- Leg 5's seed colours: harbour vermilion and lamp gold.

## Leg 5 joins the game

- `w22-5` after `w22-4`; 110 levels in all, swept through the repo (README, index.html meta and JSON-LD, CLAUDE.md, llms.txt, og.html,
  og.png). `OPENINGS['w22-5'] = 'THE MARGINS WAKE.'`, `ABILITY_CAPTIONS.voice = 'YOUR VOICE.'`.

## Measuring

- Leg 4 is pinned (fingerprint and clear-kit hash) before any core change, beside Legs 1-3.
- The clear kit clears Leg 5 within its pars, the elder dragon by the gun.
- A test through `stepWorld`, **at the leg's own speed**, flies a loop round a coiling dragon, calls it, leads it through a Flock and over a
  turret row: the call, the follow, every mote cut, the turrets washed, the drops.
- The constant rules (the ring never closes; a coil can be looped in time) are tests that read the constants.

## Data and checkpoints

- `levels-8-harbour.js` (and a second file at a seam), `land: LAND_HARBOUR`, two lanterns, the hold. The course kit's fairness rules plus
  Leg 5's: no dragon alive when a hold starts and none in its flights but the elder; the dragon before lantern 1 and the first after it come
  alone; crane rules as above.

## Settled before planning (my calls, from the builder check)

- **The coil's centre** is the ship's position, x and y, at the lock, clamped so the whole coil lies inside the free zone (world 22 flies
  free): the dragon coils round where the glider is. (`aim` is a point; the free-zone data rule for coils goes, the clamp guarantees it.)
- **The ally's path** is a bounded array of the ship's positions, one a tick from the moment of the call, hashed while the ally exists; the head
  starts where the called head was and makes for the position `CALL_LAG` s back (the oldest kept, while fewer are kept), at most `CALL_V`.
- **The elder, called, helps; it need not finish the hold:** belfries take the wash (`RUN_DMG` once per `WET_SECS`, about a third of a belfry's
  hp a wash, as the Cairn Line), and after `CALL_SECS` it climbs away and the hold's flights resume. It counts in `course.called`.
- **Hold flights** count a dragon as one flight (its head) in every hold; other craft count as before, so Legs 1-4 (no dragons) are unchanged.
- **Ally against a hostile dragon:** any ally part cuts a hostile body part (a kill); only the ally's head cuts a hostile head, which folds
  it. The one-drop and fold rules stand. A respawn after a call keeps `course.called`.
- **The crane:** shots hit its arm (a segment `ARM_W` wide) or its pivot disc; seeds, washes and loops treat it as round at the pivot and
  ignore the arm.
- **A call is a loop:** it spends the loop's ink and starts `LASSO_RECHARGE` like any other.

## Left to the builder

- Exact numbers (named, exported constants, first guesses to be tuned on the owner's flight): `DRAGON_N`, `DRAGON_GAP`, `DRAGON_LOCK`,
  `COIL_R`, `COIL_Y`, `DRAGON_GAP_MIN`, the breath's, the hp, `CALL_SECS`, `CALL_LAG`, `CALL_V`, `DRAGON_CALL_SCORE`, the crane's, the elder's.
- The file split; where the ally and the cranes step in the tick (the ally after the ship moves and before collide).

## After the owner's flight

The harbour's art and the map table (the trace: the harbour charted, the dragons in its margins drawn as they flew; what it shows is his call),
any trailer cards (his words), tuning from his notes (the coil, the call's strength, the cranes).
