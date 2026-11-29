# World 22: trophy powers and a shorter alone time Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each defeated creature (Smudge, thorn hedge, Flock, Kite Train, dragon, phoenix) drops a power of its own trick; other enemies arrive half as late after a leg's new creature.

**Architecture:** One helper (`dropTrophy(world, kind, x, y)`) called from the creatures' death sites; six trophy kinds in world 22's power slot, each stepped in its own new core file; views and sounds on the arsenal's pattern. The lone rule's window halves and each leg's data fills the freed rows, gated by a hunter-pilot measure.

**Tech Stack:** Plain ES modules, `node:test`, canvas 2D, Web Audio. No dependencies, no build step.

**Spec:** `docs/superpowers/specs/2026-11-29-world-22-trophies-design.md` (read its "Settled before planning").

## Global Constraints

- `src/core` and `src/fx` never touch `window`, `document`, canvas, `Math.random` or `Date.now`; arrays only; `RUN_V` stays 11.
- Worlds 1-21's pins never move; a Leg pin is re-taken only where the task says, with a comment saying why.
- Every code file < 200 lines; tuning values named, exported, defined once; tests read them.
- Never ease, slow or cap the pointer; no new keys.
- Pi 4 at 60 fps: cached sprites, no per-frame `shadowBlur` or gradient, at most 600 particles, 400 enemy bullets.
- A new core event is in `SILENT` (and the sound tests' lists) or has a handler; the ship's fire never in the enemy's hue.
- Browser checks: serve no-store on your own port (8100+, never 8022); stop only your own process, by PID.
- Conventional Commits ending with a Co-Authored-By line naming the model; never bypass hooks; `git add` by path; never commit `memory/` or `.superpowers/`.

## Review Focus

1. A reborn phoenix downed: no trophy (Task 1 test).
2. A hedge with three pieces: only the first broken piece drops (Task 1 test).
3. Rebirth in the reserve when a hit lands: the life is lost as usual (Task 5 test).
4. The coil or curtain against a turret's heavy shot and the ash rain: both break (Tasks 2, 4 tests).
5. A trophy's kill of a creature drops that creature's trophy (Task 3 test).

---

### Task 0: The shorter alone time

**Files:** Modify `test/core/course-fair-flats.js` (`LONE_GAP` halved, its comment), `test/core/course-lively-kit.js` (`hunt`), `test/core/course-lively.test.js`, the data of Legs 3-6 (`src/core/levels-8-*.js`), the Leg 3-5 pins.

**Interfaces:** Produces `LONE_GAP = (HEIGHT - SPAWN_Y) / 2`; `hunt(level) -> { from, secs }[]` (as `pacing`, the steer shooting the air craft in view first).

- [ ] **Step 1: Failing test:** for Legs 3-6, no stretch from `hunt` longer than `ACTION_GAP_MAX` begins within `HEIGHT - SPAWN_Y` px of scroll after a lone creature's spawn (the first creatures the lone rules name).
- [ ] **Step 2:** Run: fails.
- [ ] **Step 3:** Halve `LONE_GAP`; add flights of the leg's own Hush or turrets beside each lone creature until the test passes, `unfair()`, `stoneless`, `bareGround` and `pacing` still passing.
- [ ] **Step 4:** Re-take the Leg 3-5 pins (comment: the alone time halved on the owner's word, 2026-11-29). `npm test` passes. Commit `feat(world-22): a new creature's alone time is halved; flights follow sooner`.

### Task 1: Trophy drops

**Files:** Create `src/core/trophy.js`, `test/core/trophy-drops.test.js`; modify the death sites (`course-air.js` hang craft, `course-flock.js` `dropLast`, `course-ground.js` thorn pieces, `course-dragon.js` head, `course-phoenix.js` fold), `src/core/kinds.js` (the six kinds), `src/core/course.js` (`hedgesPaid: []`), the Leg 2-5 pins.

**Interfaces:** Produces `CURTAIN_T = 'curtain'`, `THORNS_T = 'thorns'`, `MOTES_T = 'motes'`, `KITES_T = 'kites'`, `COIL_T = 'coil'`, `REBIRTH_T = 'rebirth'` (names the builder may adjust, defined once); `dropTrophy(world, kind, x, y)` (a falling pickup of that kind); the six kinds catch into the slot as powers.

- [ ] **Step 1: Failing tests:** each site drops its kind where the creature died (a hang craft, a Flock's and a Kite Train's last member instead of the random drop, a hedge's first broken piece only, a dragon's head, a phoenix's fold); a reborn phoenix, a ram and the hold's break drop nothing; a caught trophy takes the slot and costs the medal.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement (the kinds do nothing yet).
- [ ] **Step 4:** Re-take the Leg 2-5 pins (comment: trophies change the drops). `npm test` passes. Commit `feat(world-22): a defeated creature drops its trophy`.

### Task 2: Curtain and thorns (core)

**Files:** Create `src/core/trophy-curtain.js`, `src/core/trophy-thorns.js`, their tests.

**Interfaces:** Produces `CURTAIN_AHEAD`, `THORNS_R`, `THORNS_DPS`; `stepCurtain(world)`, `stepThorns(world, dt)`.

- [ ] **Step 1: Failing tests:** under `'curtain'` every enemy bullet touching the band `CURTAIN_W` wide, `CURTAIN_AHEAD` above the glider breaks (heavy shot and ash rain too), one beside it does not; under `'thorns'` an enemy body within `THORNS_R` takes `THORNS_DPS * dt` through the shot's hurt path, an armoured part does not.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement. **Step 4:** `npm test` passes. Commit `feat(world-22): the Smudge's curtain and the hedge's thorns as powers`.

### Task 3: Motes and kites (core)

**Files:** Create `src/core/trophy-motes.js`, `src/core/trophy-kites.js`, their tests.

**Interfaces:** Produces `MOTE_N`, `MOTE_COOL`, `MOTE_DMG`, `KITE_N`, `KITE_LAG`; `ship.motes`, `ship.kitePath` (arrays).

- [ ] **Step 1: Failing tests:** under `'motes'` every `MOTE_COOL` s one mote darts at the nearest target in view as a homing shot of `MOTE_DMG`, none with no target; under `'kites'` `KITE_N` kites follow the glider's path `KITE_LAG` s apart and each fires one base bolt on each trigger pull; a mote's kill of a dragon drops its trophy.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement. **Step 4:** `npm test` passes. Commit `feat(world-22): the Flock's motes and the Kite Train's kites as powers`.

### Task 4: The coil (core)

**Files:** Create `src/core/trophy-coil.js`, its test.

**Interfaces:** Produces `COIL_R`, `BITE_R`, `BITE_COOL`, `BITE_DMG`; `stepCoil(world, dt)`.

- [ ] **Step 1: Failing tests:** under `'coil'` the body (segments on a ring of `COIL_R`) breaks every enemy bullet it touches (heavy shot, ash rain, a dragon's breath too); the head bites the nearest enemy within `BITE_R` every `BITE_COOL` for `BITE_DMG`, none out of reach.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement. **Step 4:** `npm test` passes. Commit `feat(world-22): the dragon's coil as a power`.

### Task 5: Rebirth (core)

**Files:** Create `src/core/trophy-rebirth.js`, its test; hook it where a hit costs a life (`hitShip`).

**Interfaces:** Produces `REBIRTH_R`, `REBIRTH_DMG`; event `'rebirth'` (into `SILENT`).

- [ ] **Step 1: Failing tests:** under `'rebirth'` in the slot a hit costs no life, every enemy within `REBIRTH_R` takes `REBIRTH_DMG`, the ship blinks `INVULN`, the power ends; in the reserve a hit costs a life as usual; in world 1 nothing changes.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement. **Step 4:** `npm test` passes. Commit `feat(world-22): the phoenix's rebirth as a power`.

### Task 6: Trophies' pickups, icons and looks (view)

**Files:** the arsenal's pickup and HUD files (add the six), new view files for the curtain, thorns, motes, kites, coil and the rebirth burst, their tests.

- [ ] **Step 1: Failing tests:** each kind has a pickup sprite (a token of its creature) and a HUD icon; each effect draws from cached sprites, no gradient or `shadowBlur` per frame (counting context); colours outside the enemy fire's hue.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement. **Step 4:** `npm test` passes; look at each pickup and effect at /?debug&level=w22-2 (grant each by a scratch hook): readable, the enemy's fire still visible. Commit `feat(world-22): how the trophies look`.

### Task 7: Trophies' sounds and the measure

**Files:** the world 22 sfx file (the new events out of `SILENT`), `test/core/trophy-flight.test.js`.

- [ ] **Step 1: Failing tests:** each new event has a sound; at each leg's speed with fire on and a vulnerable ship, each trophy granted costs no more lives than the plain gun over the same stretch, and Rebirth saves exactly one hit.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement the sounds in world 22's scale (bright, punchy); tune values only if the measure fails. **Step 4:** `npm test` passes. Commit `feat(world-22): trophy sounds, and the measure of the trophies`.

### Task 8: A fast shooter meets no quiet stretch either

**Files:** `test/core/course-lively.test.js`, the data of Legs 4 and 6 (`src/core/levels-8-highlands*.js`, `src/core/levels-8-kilns*.js`), `test/core/leg-4-unchanged.test.js`, the spawn-count tests.

**Interfaces:** Consumes `hunt(level)` (`test/core/course-lively-hunt.js`), `LIVELY`, `ACTION_GAP_MAX`.

- [ ] **Step 1: Failing test:** `hunt(level)` is `[]` for every leg in `LIVELY` (as `pacing` is). Today it fails: w22-4 from 15728 (3.35 s), w22-6 from 3364 (4.23 s) and from 15468 (7.9 s, round Leg 6's second lantern).
- [ ] **Step 2:** Run: fails.
- [ ] **Step 3:** Add the leg's own Hush flights or turrets in those stretches until it passes, with `unfair()`, the lone rules, `stoneless`, `bareGround`, `pacing` and `respawnCalms` still passing (no hostile in a lantern's quiet window).
- [ ] **Step 4:** Re-take the Leg 4 pin (comment: flights for a fast shooter, 2026-11-29) and the spawn counts. `npm test` passes. Commit `feat(world-22): no quiet stretch for a fast shooter in Legs 4 and 6`.

### Task 9: The trophies' loose ends

**Files:** `src/ui/` trophy view (motes), the HUD file with the `R SUPER` hint, `src/ui/sfx-trophy.js`, `src/core/state-hash.js`, `src/core/trophy-coil.js` (and its importers), `src/fx/react-trophy.js`, the three level files' comments, `test/core/leg-5-unchanged.test.js`; their tests.

- [ ] **Step 1: Failing tests:** the motes' colour has a contrast ratio of at least 3 against the parchment (`PAL`'s paper colour) and is outside the enemy fire's hue; the `R SUPER` hint is not drawn while the super runs; a caught Rebirth plays its own patch (`TROPHY_ON.rebirth`), not the spread's; `stateHash` changes when `course.hedgesPaid` changes, and adds nothing where it is absent.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement. Also: rename the trophy's `COIL_R` (`trophy-coil.js`) so it no longer shares a name with `course-dragon.js`'s; name the puff values in `react-trophy.js`; correct the "a screen of scroll" comments in `levels-8-harbour-open.js`, `levels-8-highlands-open.js`, `levels-8-kilns-open.js` to the halved alone time; put the Leg 5 pin's re-take comments in order. Re-take a Leg pin only if the hash moves it, with a comment.
- [ ] **Step 4:** `npm test` passes. Commit `fix(world-22): motes that read, the super's hint, Rebirth's sound, the hedges in the hash`.

### Task 10: Flights really do come sooner after a new creature

The owner approved halving a new creature's alone time so other enemies arrive about 2.5 s after it; Task 0 only loosened the rule and moved no spawn, so in play each lone creature still has about a screen (about 5 s) to itself.

**Files:** `test/core/course-lively-hunt.js` (`FOLLOW_SLACK`, `followGaps`), `test/core/course-lively.test.js`, the data of Legs 3-6 (`src/core/levels-8-flats*.js`, `-highlands*.js`, `-harbour*.js`, `-kilns*.js`), the Leg 3-5 pins, the spawn-count tests.

**Interfaces:** Consumes `lonely(level)`, `LONE`, `LONE_GAP` (`course-fair-flats.js`). Produces `FOLLOW_SLACK = 120` (rows: how far past the alone time the first flight after a new creature may come) and `followGaps(level) -> string[]`.

- [ ] **Step 1: Failing test:** for every leg in `LONE`, for each row from `lonely(level)`, the first air craft or turret spawn after it comes at a row in `[at + LONE_GAP, at + LONE_GAP + FOLLOW_SLACK]`; `followGaps` returns one line per lone creature that breaks it. Today it fails for the eight lone creatures (w22-3 7700/9400, w22-4 5200/10800, w22-5 5360/8720, w22-6 5700/8800).
- [ ] **Step 2:** Run: fails.
- [ ] **Step 3:** Move the nearest later flight, or add one of the leg's own Hush or a turret, to fit, with `unfair()` (the lone rules), `stoneless`, `bareGround`, `pacing`, `hunt` and `respawnCalms` still passing.
- [ ] **Step 4:** Re-take the Leg 3-5 pins (comment: flights moved to half a screen after each new creature, the owner's halved alone time, 2026-11-29) and the spawn counts. `npm test` passes. Commit `feat(world-22): other enemies come half a screen after each new creature`.
