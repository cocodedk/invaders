# World 22: four new guns — design

Status: approved by the owner in conversation (2026-12-01). Branch `world-22-guns`, cut from `main` (cc4c5e0). Calls he did not make
are marked **(my call)**.

**Amended the same day, after the owner played it:**
- "too few weapons are dropped. double it", then "remove boomerang and thorne weapons" and "also remove moth and increase the drop of
  other weapons". The boomerang is cut, so three guns remain (chain lightning, ricochet, drones); its section below is history. The
  thorns and the motes trophies are cut too (see the trophies design's amendment). "Moth" was read as the motes, the Flock's trophy
  (no world 22 thing is called a moth), and the owner confirmed it ("correct").
- A kill on a world 22 course drops a pickup `COURSE_DROP` (3) times as often (powerups.js), bombs and lives with the rest **(my call
  of the size)**. Over 8 seeds of the clear kit, Legs 1-6: about 143 pickups a run, 97 of them weapons (powers, not bombs or lives)
  and 24.5 of them the new guns; at 2 it was 117, 76 and 18.
- The pacing gate is kept by crossing kites (Legs 3, 4, 5) and turrets (Legs 1, 2, 5, 6), placed after the drop rules were settled.

## Intent

The owner, 2026-12-01: "i need more weapons". Asked where: "no, only 22". Asked whether they should be guns that change how you shoot,
like Leg 7's 360° gun: "yes and make it fast". Shown the four below: "yes and drop them more often".

## Goals

- Four new guns in world 22, each a timed power like the arsenal's (sonic, flame, missiles), caught from carriers and crates in every leg.
- **Drop more often (my reading of "drop them more often"):** world 22's drop list carries each new gun `GUN_WEIGHT` (2) times, so
  about 4 drops in 10 are a new gun. Leg 7 raises `NOVA_WEIGHT` to 6 so its share of novas stays about a quarter.
- **Twice the drops (the owner, later the same day: "too few weapons are dropped. double it"):** first built as `COURSE_DROP` 2; it is
  3 now (see the amendment at the top), and the kites and turrets that keep the pacing gate are listed there.

## The guns (mechanics are my calls)

- **Chain lightning** (`'chain'`, pop-up LIGHTNING): the gun's single bolt, marked `chain`. When it hits an air craft, the lightning
  jumps on to the nearest other live air craft on screen within `CHAIN_RANGE` of the last one, up to `CHAIN_JUMPS` jumps, each hurting
  as the bolt did. A `'chain'` event carries the points, and the view draws a short-lived bolt of lightning through them. Air craft only.
  (Superseded: the lightning now forks, see the amendment at the end.)
- **Ricochet** (`'ricochet'`, pop-up RICOCHET): each trigger pull fires two bolts angled `RICOCHET_DEG` either side of straight up. A
  ricochet bolt bounces off any screen edge up to `RICOCHET_BOUNCES` times and lives `RICOCHET_LIFE`.
- **Boomerang** (`'boomerang'`, pop-up BOOMERANG): one spinning blade per pull at its own slower cadence (`BOOMERANG_COOLDOWN`). It
  pierces like the trident (hurts each thing once per pass), flies out for `BOOMERANG_OUT` s, then turns and homes back on the glider,
  hurting everything again on the way back, and is spent when it reaches the glider (or at `BOOMERANG_LIFE`), or, as every shot in
  world 22 is (the trident's too, `course-cut.js`), on the first enemy bullet it cuts (my call: the existing rule, unchanged).
- **Drones** (`'drones'`, pop-up DRONES): two drones circle the glider at `DRONE_R`; their places are a pure function of the tick (no
  state). Each trigger pull, besides the gun's own bolt, sends one bolt from each drone aimed at the nearest live air craft on screen,
  straight up when there is none. Unlike the Kite Train's kites (which trail and fire straight up), drones aim.
- The super sets whichever power runs aside while it runs and gives it back after, as today: the four guns, the drones included, pause
  under it. A thrown boomerang turns at the top of the screen if it gets there before `BOOMERANG_OUT`, so a throw from high up is not lost. Mirror shards treat the new bolts as they treat plain ones.
- Legs 4 and 5 each gain one crossing kite near their first lantern (my call): the guns down a stretch's swoops faster, which left a
  quiet run past the pacing gate's `ACTION_GAP_MAX`.

## View and sound

A pickup icon for each in world 22's paper style, its shots in warm whites and golds (never the enemy fire's hue), the lightning and the
drones drawn, a sound each in the world's scale, and the pop-up names above (passed through `customer-words`). Cached sprites only, no
per-frame `shadowBlur` (Pi 4).

## Non-goals and anti-goals

- Worlds 1-21 unchanged: their drop lists and replay pins stay exactly as they are.
- No new controls, no new music, no new trophies.
- No gun that hurts its own glider; nothing unbounded (ricochet bolts die at their bounce cap and life, chain jumps are capped).

## Approaches

- **A. Add the four to `POWERS_22`, weighted (picked):** they drop in every leg, as he asked ("only 22", "more often").
- B. Leg 7 only, through its course's `powers`: dropped, he said all of world 22.
- C. Trophies dropped by one creature each: dropped, a player would have to beat a creature before they could have the gun.

## Cost

World 22's random drops change, so its replays change: `RUN_V` goes 11 → 12, and the Cinema's saved runs (every world, one version)
stop replaying; best scores are kept (told to the owner before he approved). World 22's leg pins are re-taken; worlds 1-21's are not.

## Checks

- Each gun's rule has core tests; the drop list holds each new gun `GUN_WEIGHT` times; worlds 1-21's drop lists and pins are unchanged.
- Every world 22 leg still clears with the clear kit; the fairness rules still pass.
- A browser run with each gun: seen working, no console errors, 60 fps on desktop.

## Left to the builder

The exact numbers, the art, the sounds.

## Amendment: the lightning forks (2026-12-01, later)

The owner played it and said "the lightning is not really different". Asked whether it should "fire crackling lightning bolts that jump from
anything they hit, in the air or on the ground, to up to four enemies farther away", he answered "yes and in multiple directions". Built:

- The bolt is drawn as crackling lightning in its tint, flickering between three shapes, instead of the plain white bolt.
- A chain bolt spent on anything, an air craft or a ground object, forks at once to the `CHAIN_FORKS` (4) nearest live enemies on screen
  within `CHAIN_RANGE` (420 px, from 260), each fork its own way, each hurting as the bolt did. "In multiple directions" was read as all
  forks at once from the hit, not one after another (my reading). The `'chain'` event is `{ from, to }`; each fork is drawn as its own
  crackling stroke.
- My call: the enemies are air craft and turrets. Stones, crates and gates are never struck by a fork: forks that broke the stones left
  Leg 6 with no stone on screen in a quiet stretch. Leg 2's crossing kite came 50 px earlier (14800) for the pacing gate.
- `RUN_V` stays 12, and the world 22 leg pins and the poster moment (`AT` 70.8 s) are re-taken.
