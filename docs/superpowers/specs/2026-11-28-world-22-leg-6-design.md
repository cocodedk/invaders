# World 22, Leg 6: the Kiln Downs at Firefly Night — design

Status: approved by the owner, 2026-11-28 ("yes, build it", to the pitch and its words). Branch `world-22-leg-6`, cut from `world-22-leg-5` (local).
Parent designs: `docs/superpowers/specs/2026-11-22-world-22-journey-design.md` (R74) and the Leg 2-5 designs beside it. Everything they say about
courses, checkpoints, rule B, holds, the run-out, shooting, the line, the lasso, the brush, the voice and the art bar holds here unless this file
says otherwise.

## Intent

After Leg 5 the owner said "they all look good, I want this to continue", and then, while Leg 6 was being drafted, "let the mythical flying
creatures appear along the story" (vault note `world-22-mythic-creatures`): from Leg 5's dragons on, every leg brings a mythical flying creature
as its star. Four concepts were drafted from different angles and scored by three judges (delight, depth, buildability); the owner approved the
winner with its words, word for word:

- opening card **"THE NIGHT IS STILL BEING DRAWN."**
- ability caption **"YOUR LIGHT."**

The idea: on a warm firefly night over the Kiln Downs, grey **Cinder Phoenixes** (fire-birds that forgot they were fire) swoop and stoop at the
glider and set its ink alight. Shot down, a phoenix folds into a heap of ash that stirs and rises again, grey, unless the ash is put out. At the
first lantern the light finds its own flame: colour carried to an ash heap (a loop round it, wet ink over it, a called dragon's wash) rekindles
it, and the bird rises gold and circles the glider as a ring of fire. In the story the light drew these birds once; kindling one is remembering it.

The phoenix is the leg's star: it must read as a phoenix at a glance (broad fingered wings, a crest of flame, a long streaming tail) and feel
alive, at world 22's simple art bar (vault notes `art-ambition`, `boss-alive`). The night is warm and joyful, never gloomy (`music-not-gloomy`).

## Goals

- A sixth leg of about two minutes, harder than Leg 5, flown with the seed, the line, the lasso, the brush and the voice from the start.
- **The Cinder Phoenixes:** a Hush that will not stay down and turns the player's line against them.
- **Your light:** kindle an ash heap with the colour the player already carries; the firebird circles the glider as a ring of fire.
- **Kiln stacks:** a new obstacle whose spark plumes catch ink, teaching the burning line in a fixed place first.
- **The finale:** the Great Kiln, an elder phoenix circling its three fire-mouths; when the last falls, every firebird lit that leg rises in colour.
- Leg 6 in the level grid beside Legs 1-5, playable any time (Normal): 111 levels in all.

## Non-goals

- Hardcore; new controls (no new button); new music (the world's `road` loop).
- The trace's art (the pencil sketching the land ahead), the kiln land's lavish art and trailer words: after the owner's flight.
- Ink as bait (a phoenix bending toward hanging ink): kept for later if the flight asks for more depth.

## Anti-goals

- Legs 1-5 changing: each is pinned before any core change (Leg 5's pin is new, the first task).
- Slowing, easing or capping the pointer (R68). The firebird is the one that is capped (`FIRE_V`), never the ship.
- Darkness that hides a threat: the night is a look only; everything that fires, rams or burns is drawn clearly on top of it.
- A burning line that costs a life: the owner's ruling is that a coal reaching the glider burns its ink, not the glider.
- A light needed to finish the leg: the clear kit (gun and seeds, no loops) clears it, the elder included.
- Farming: a reborn phoenix scores and drops nothing.

## Approaches

- **A. The Cinder Phoenixes and your light, the kindle (picked, owner-approved).** The phoenix's own myth (reborn from ash) is the rule; the
  answer is the colour the player already carries; the reward is a ring of fire round the glider, unlike the dragon that follows.
- B. Wickbirds sleeping in unfinished blanks of the map, lit by seed-lamps before they hatch. A strong question at each roost, but six systems
  and auto-fire seeds would light them by themselves.
- C. Your stillness: let go and fire stops; a grey firebird drinks your calm. Charming, but resting fights the owner's love of pace.
- D. Your hand: join star-dots to wake a firebird drawn in stars. Cleanest build, but the star is a scatter of dots most of the time.
- Graft from B: the phoenix's telegraphed falcon stoop (a pencil line to the glider, then a straight dive), which gives the gun its moment.

## How it works

### The Cinder Phoenixes (core, world 22 only)

- One air entry with the path `'phoenix'` spawns `PHOENIX_N` = 5 parts in `world.aliens`, ordinary air craft (`ALIEN_R` discs that ram) with
  `group` and `i`: part 0 the body, parts 1 and 2 the wings at `WING_DX` either side across the path's heading, parts 3 and 4 the tail plumes
  trailing the body by `TAIL_GAP` and twice that along its own path.
- **Its flight**, a pure function of its clock, its spawn x and its locked aim (no rng, no history): it falls in from the top, flies one
  figure-eight swoop across the band round its x, then **stoops**: at the lock it takes the glider's position as its aim (clamped into the
  free zone), rears for `STOOP_WARN` s (the view draws a pencil line from it to the aim), then dives straight through the aim at `STOOP_V` and
  off the screen. It never curves after the lock.
- **Ash fans:** while in view the body sheds `ASH_N` shots of the existing `'rain'` pattern every `ASH_COOL` s, within `MAX_BULLETS`; the
  wings and tail fire nothing. Its own cadence, out of the shared fire filter, like the dragon's breath.
- **Hits:** wings and tail have `PHOENIX_PLUME_HP`, the body `PHOENIX_HP` (about 2 s of steady fire); a shot is spent on the first part it touches.
  The body at 0 folds every part (one `'phoenixFold'`, no per-part kills), scores `PHOENIX_SCORE`, drops one pickup, and leaves an **ash heap**
  where it fell.
- **The ash heap:** a ground object of kind `'ash'` (round, never rams, drifts with the land) with hp, a rise countdown of `REBIRTH_SECS` and
  the bird's x. For its last `REBIRTH_WARN` s it stirs (`'ashStir'`). If it is still whole and in view at 0, it goes and a phoenix **rises**
  from it (`'phoenixRise'`): straight up, then the same swoop and stoop round the heap's x. A heap that scrolls off the bottom never rises; a
  reborn bird carries `reborn: true` and scores and drops nothing. Seeds and shots break a heap (`BREAK_SECS.ash`, quicker than the stir);
  before the light, a loop or a wash breaks it too.
- **It sets ink alight:** when a phoenix's body passes within `SINGE_R` of a segment of dry ink (at most once per `SINGE_COOL` per bird), the
  line **catches** there (see the ember).
- Holds count a phoenix as one flight (its body), as they count a dragon. Data rule: no phoenix alive when a hold starts, except the elder.
- The view: a broad-winged bird seen from above, five fingered primaries a wing, a hooked beak, a crest of three flame-tongues that flicker,
  a three-plume tail that streams and lags; grey charcoal with faint embers. Alive within `LIFE_MAX_PX`: wings lift before a downbeat, the crest
  flares before the stoop, a hit makes it flinch, the plumes trail from pivots. The fold: it folds in on itself into a small cone of ash. The
  heap glows and twitches while it stirs; the rising bird unfolds upward.

### The ember (core)

- When a segment catches, the ink older than it flashes to ash at once (the fire runs back down the tail), and a **coal** sits at the old end of
  what is left. Every `LINE_STEP / EMBER_V` s the coal eats the oldest segment and moves to the next, toward the glider (`'emberStep'` is not
  needed: the view reads the line).
- It **goes out** (`'emberOut'`) when the next segment does not join on (a break in the chain: a bite, a crane's wipe) or is wet (the brush's
  colour running back meets it head-on); it goes with its ink when a loop closes over it or the ink ages out.
- If the coal reaches the newest segment, the whole line burns (`'emberPen'`): the ink is gone and the lasso recharges, **and the glider is not
  hurt** (the owner's ruling).
- Fairness, tests that read the constants: `EMBER_V` is at most half the ship's top key speed, so a glider flying on outruns it; no segment
  within `EMBER_SAFE` px of the pen catches.

### Your light, the kindle (core)

- The ability `'light'`. Leg 6 starts with `['seed', 'line', 'lasso', 'brush', 'voice']`; its first lantern grants `'light'`.
- With `'light'` held, colour that reaches an ash heap **kindles** it instead of breaking it: a loop that holds the heap, wet ink washing over it
  (the brush's run), a called dragon's wash, or a firebird's ring. The heap goes (no ground score), `KINDLE_SCORE` scores once, `'kindle'`
  { x, y, freed } is said and `course.kindled` counts it. Seeds and shots still just put a heap out.
- If no firebird is flying the heap becomes **the firebird**, `course.fire` (plain data, or null, beside `course.ally`): it circles the glider at
  `ORBIT_R`, a lap every `ORBIT_SECS`, steering for its place on the circle at no more than `FIRE_V`. The last `TRAIL_N` places of its flight are
  a **ring of fire** round the glider for `FIRE_SECS` (pick 5). Each place in the ring:
  - stops the enemy bullets it touches (lasers pass);
  - cuts the air craft it touches (a grey phoenix's body included, so it folds into ash under the ring; a hostile dragon's head excepted);
  - washes the ground under it (the brush's wash), and so kindles ash.
  It never touches the ship. When its time is up it spirals off the top, freed.
- A heap kindled while a firebird flies rises gold and flies off freed (`freed: true`, scored, no second ring): the chain.
- A dragon (voice) and a firebird (light) may fly at once. A respawn sets `course.fire` to null; `course.kindled` is never rolled back.
  `course.fire` and `course.kindled` are hashed only when present, so Legs 1-5 hash as before.

### The new obstacle: kiln stacks

- Brick chimneys standing in the band: a ground kind `'stack'`, a box (rams while it stands, shots wear it down, `BREAK_SECS.stack` about a
  pillar's, a broken stack is gone).
- Every `STACK_PERIOD` of scroll (a pure function of `dist - at`, nothing new to hash) a stack's mouth glows for `PLUME_WARN` s, then puffs a
  spark plume of radius `PLUME_R` round its top for `PLUME_SECS` (`'stackPuff'`). Ink inside a plume catches, as at a phoenix's touch.
- Data rules: stacks leave `BAND_MIN` open at every row; none in a lantern's quiet stretch or at a hold; a plume never spans the band.
- The view: brick chimneys, a mouth that glows before the puff, a dotted pencil circle showing the plume's reach while it glows, sparks.

### The finale: the Great Kiln and the elder phoenix

- The hold: a great beehive kiln with three glowing fire-mouths (the hold's gates).
- When the scroll stops an **elder phoenix** (`ELDER_PHOENIX_N` parts, bigger hp) comes down and circles the gates' centre on an ellipse wide
  enough to pass under all three mouths and low enough to stay on the screen (as Leg 5's elder dragon); its wings soak shots aimed at the mouths,
  seeds still fall through to them, it sheds ash fans and never stoops. It counts as one flight; while it lives no other flight comes.
- Downed, its ash falls on the kiln's crown and stirs, and it rises again while the scroll stands still, as a young phoenix (it stoops, and other flights come once the elder is down), unless the gun or a seed puts the heap
  out (the clear kit's way). With the light, a loop round the crown heap gives a great firebird whose ring washes the mouths as the glider flies
  past them.
- When the last mouth breaks, every firebird kindled during the leg (`course.kindled`) rises out of the kiln in colour and circles overhead
  through the flood and the run-out (the view only).

### Leg 6 in the course of the leg (direction for the data)

- **Stretch 1, the lower downs** (seed, line, lasso, brush, voice): fireflies, Smudges, kites, turrets on the slopes; **the first kiln stack
  alone** (its plume catches the line, the brush puts the coal out); then **one phoenix alone**: it swoops, sheds ash, stoops, sets the line
  alight; shot down it folds to ash, the heap stirs and the bird rises again, grey; the gun puts the next heap out. Lantern 1 grants `'light'`
  ("YOUR LIGHT.").
- **Stretch 2, the firefly meadows:** right after the lantern one phoenix over open meadow, downed high so its ash lands in the open: the natural
  loop round the heap kindles it (found by placement). Then a stack row with a phoenix weaving between, where a long line and a small loop at the
  far end send the brush's colour back across a heap to kindle it from afar. Lantern 2.
- **Stretch 3, the kiln hamlet:** two phoenixes at once, stacks and turrets, a Margin Dragon coiling: call the dragon, lead its wash over fresh ash.
- **The hold, the Great Kiln:** the elder phoenix round three fire-mouths; then Smudges and kites as its flights. The flood, the firebirds rise,
  the run-out, the last card.
- Speed about 240 px/s, about two minutes, a new seed. `OWN[22]` gains a value above Leg 5's.

## What the player sees and hears with the plain leg

- The night: parchment washed a warm indigo with a gold cast (one cached vignette sprite, never a per-frame gradient), a soft gold glow under
  the glider, warm pools at lit lanterns, a few drifting firefly motes (cached sprite, well within the 600 cap). Every threat stayed clearly
  readable on the built wash (checked by eye, 2026-11-29), so no pale rim was added; the wash is a soft lilac dusk, darker is one constant.
- The phoenixes, alive as above; the stoop's pencil line; the ash heap that stirs; the coal crawling down the line; the stacks and their plumes.
- A kindle: the heap erupts in gold and kiln rose, the firebird flares and circles, its ring of fire, the wash it leaves; freed birds rising.
- Sounds: the kindle (a rising major arpeggio with a soft whoomph, in the road loop's scale), the phoenix's fold (a paper whoosh), the ember
  going out (a hiss), the stack's puff (a soft pop of sparks).
- Leg 6's seed colours: firefly gold and kiln rose.

## Leg 6 joins the game

- `w22-6` after `w22-5`; 111 levels in all, swept through the repo (README, index.html meta and JSON-LD, CLAUDE.md, llms.txt, og.html,
  og.png). `OPENINGS['w22-6'] = 'THE NIGHT IS STILL BEING DRAWN.'`, `ABILITY_CAPTIONS.light = 'YOUR LIGHT.'`.

## Measuring

- Leg 5 is pinned (fingerprint and clear-kit hash) before any core change, beside Legs 1-4.
- The clear kit clears Leg 6 within its pars, the elder by the gun.
- A test through `stepWorld`, **at the leg's own speed and with the enemy's fire on**, downs a phoenix, loops its ash, gets the firebird, has its
  ring cut a second phoenix and kindle that ash (freed), and puts out a coal with a brush run.
- The fairness rules (the coal is outrun; the gun beats the stir; a plume never spans the band) are tests that read the constants.

## Data and checkpoints

- `levels-8-kilns.js` (and a second file at a seam), `land: LAND_KILNS`, two lanterns, the hold with its elder. The course kit's fairness rules
  plus Leg 6's: no phoenix alive when a hold starts and none in its flights but the elder; the phoenix before lantern 1 and the first after it come
  alone; no phoenix or stack in a lantern's quiet stretch; stack rules as above.

## Calls I made (the owner may overrule any)

- A coal that reaches the glider burns all its ink but costs no life (said in the pitch).
- When ink catches, the ink older than the caught segment burns at once and the coal crawls on from the old end, so nothing is spliced from the
  middle of the line (simpler and safer for the lasso, the brush and the hash).
- The stoop is grafted from the runner-up; ink as bait is not.
- The trace (the pencil sketching the land ahead) waits for the owner's flight, as Leg 4's and Leg 5's did.

## Settled before planning (my calls, from the builder check)

- **The ring and the elder:** the ring never cuts an elder's part; it stops the elder's ash and washes the mouths. Young phoenixes it cuts.
- **The hold ends** when its three mouths are broken, as every hold; the elder and any heap go with the break (as Leg 5's elder dragon).
- **Lantern 2 grants nothing**, as in Leg 5.
- **The heap is ground:** an `'ash'` object in `course.ground` (`at = SPAWN_Y + dist - y`, plus its rise countdown and the bird's x), hashed with
  the ground (new fields only when present); its countdown runs on `dt`, so it stirs and rises in a hold too; `BREAK_SECS.ash` applies.
- **A kindling loop is a loop:** it catches everything else as usual and spends one charge; only the heap kindles instead of breaking. Wet ink and
  washes kindle through the brush's existing wash (`washAt`), no new line hook.
- **Burnt ink is gone:** the burnt segments leave the line from its old end; the coal is an age field on the oldest segment, hashed only when
  present. A half-drawn loop older than the catch is lost. `'emberPen'` clears the line and starts `LASSO_RECHARGE`, as a closed loop does.
- **A plume burns ink only**, never the ship.
- **The stoop's aim** is kept on the parts like the dragon's aim; a body folding mid-stoop folds every part.
- **Tick order:** the ring steps beside the dragon ally (after the ship moves, before collide); within it the cut comes before the wash, so a
  phoenix the ring folds leaves ash the same ring kindles (freed while the ring's own bird flies).

## Left to the builder

- Exact numbers (named, exported constants, first guesses to be tuned on the owner's flight): `PHOENIX_N`, `WING_DX`, `TAIL_GAP`, the swoop's,
  `STOOP_WARN`, `STOOP_V`, `ASH_N`, `ASH_COOL`, the hp, `REBIRTH_SECS`, `REBIRTH_WARN`, `SINGE_R`, `SINGE_COOL`, `EMBER_V`, `EMBER_SAFE`,
  `ORBIT_R`, `ORBIT_SECS`, `FIRE_V`, `TRAIL_N`, `FIRE_SECS`, `KINDLE_SCORE`, `PHOENIX_SCORE`, the stack's, the elder's.
- The file split; where the firebird and the ember step in the tick (the firebird beside the dragon ally; the coal after the line is drawn).

## After the owner's flight

The trace's art, the kiln land's art, any trailer cards (his words), tuning from his notes (the coal, the rebirth, the ring's strength).
