# World 22: more action (all six legs) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** No empty sky or bare ground for long in any of world 22's six legs, stones in every lantern stretch, and a phoenix's ash that always rises on the screen. (The scenery is its own plan: `2026-11-29-world-22-scenery.md`.)

**Architecture:** Three new data rules and one flight measure live in a new test kit (`test/core/course-lively-kit.js`), held to a list of legs that grows a leg a task. The ash heap's floor and the reborn bird's empty fold are core changes in `src/core/course-ash.js`. Each leg's data gets stones, ground targets and flights in its own `levels-8*.js` files.

**Tech Stack:** Plain ES modules, `node:test`, canvas 2D. No dependencies, no build step.

**Spec:** `docs/superpowers/specs/2026-11-29-world-22-pacing-design.md` (parents: the journey design and the six leg designs).

## Global Constraints

- `src/core` and `src/fx` never touch `window`, `document`, canvas, `Math.random` or `Date.now`; arrays only for runtime data. `RUN_V` stays 11.
- Worlds 1-21's pins (`test/core/worlds-unchanged.test.js`) never move. A Leg pin (`test/core/leg-N-unchanged.test.js`) is re-taken only in its own leg's data task, by the procedure in its own comment, with the comment saying it was re-taken on purpose for the pacing design (2026-11-29) and why; every other Leg pin stays green in every task.
- Every code file < 200 lines: split at a natural seam (a leg's extra spawns in a new `levels-8-<leg>-more.js`, scenery in a new `course-land-<leg>-scenery.js`).
- Tuning values are named, exported constants, defined once; tests read them. `ACTION_GAP_MAX = 3`, `GROUND_GAP_MAX = 3` (s), `HARMLESS = ['stone']` (in `test/core/course-fair-kit.js`: only the data rules read it).
- No new enemies, obstacles or abilities; no change outside world 22; story words untouched.
- Browser checks: serve no-store on your own port (8100+, never 8022, the owner's); stop only your own process, by PID.
- Conventional Commits ending with a Co-Authored-By line naming the model that wrote the commit; never bypass hooks; `git add` by path; never commit `memory/` or `.superpowers/`.

## Review Focus

1. A stone in a lantern's quiet stretch: it never rams or fires, and a respawn at that lantern brings it back (Task 0 test; a stone never rams today, `course-ground.js`).
2. A phoenix downed low (y 900): its heap waits at `ASH_FLOOR_Y` and rises there; a reborn bird folds to no heap (Task 3 test).
3. A heap waiting on the floor when the ship dies: the respawn leaves no heap (Task 3 test).
4. A leg's new flights near a hold: none alive when the scroll stops (the leg's own rule, already in `unfair()`; each data task runs it).
5. A leg's new stones near its first creature: the leg's lone rule still passes (a data task moves the creature or the stone, the rule is unchanged).

---

### Task 0: A stone may stand in a quiet stretch (test kit)

**Files:** Modify `test/core/course-fair-kit.js` (`HARMLESS`, `quiet()`), `test/core/course-fair.test.js`.

- [ ] **Step 1: Failing test** in course-fair.test.js: on a hand-built course, `unfair()` passes a stone inside a checkpoint's quiet stretch and still reports a turret there.
- [ ] **Step 2:** Run it: fails.
- [ ] **Step 3:** Export `HARMLESS = ['stone']` from course-fair-kit.js; `quiet()` skips spawns whose kind is in it.
- [ ] **Step 4:** `npm test`: all pass, no pin moves. Commit `test(world-22): a stone may stand in a quiet stretch`.
### Task 0b: The stones rule (test kit)

**Files:** Create `test/core/course-lively-kit.js`; modify `test/core/course-fair-kit.js`, `test/core/course-lively.test.js`.

**Interfaces:** Produces `quietStretches(level) -> [lo, hi][]` (the spawn rows `(lo, hi]` of the start's and each checkpoint's quiet stretch, exported from course-fair-kit.js, `quiet()` using it); `stoneless(level) -> string[]`; `LIVELY` (leg ids, `[]` now).

- [ ] **Step 1: Failing tests:** `stoneless` fails a stretch with no stone and passes one where at every `dist` in `(lo, hi]` some stone's `SPAWN_Y + dist - at` lies in `[0, HEIGHT]`; for every id in `LIVELY`, `stoneless` is `[]`; `LIVELY.length` asserted (0).
- [ ] **Step 2:** Run: fails.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` passes. Commit `test(world-22): a rule that the quiet stretches hold stones`.
### Task 1: The bare-ground rule (test kit)

**Files:** Modify `test/core/course-lively-kit.js`, `test/core/course-lively.test.js`.

**Interfaces:** Consumes `LIVELY`. Produces `GROUND_GAP_MAX = 3`, `bareGround(level) -> string[]`.

- [ ] **Step 1: Failing tests:** `bareGround` fails two consecutive hurtable ground spawns (kinds in `GROUND_SCORE`) with `at2 - at1 - HEIGHT > GROUND_GAP_MAX * speed`, and a start-to-first stretch the same; passes within; ignores checkpoints and rows past the hold's stop; the `LIVELY` loop also asserts `bareGround` is `[]`.
- [ ] **Step 2:** Run: fails.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` passes. Commit `test(world-22): a rule against bare ground`.
### Task 2: The empty-sky measure (test kit)

**Files:** Modify `test/core/course-lively-kit.js`, `test/core/course-lively.test.js`.

**Interfaces:** Consumes `quietStretches`, `steer` and `CLEAR_PARS` (course-clear-kit.js), `parOf`, `inView`. Produces `ACTION_GAP_MAX`, `pacing(level) -> { from, secs }[]` (every stretch longer than `ACTION_GAP_MAX`).

- [ ] **Step 1: Failing tests:** `pacing` on a hand-built course with one air craft early and nothing after returns one stretch; with craft spaced closer than `ACTION_GAP_MAX` it returns none; the `LIVELY` loop also asserts `pacing` returns `[]`.
- [ ] **Step 2:** Run: fails.
- [ ] **Step 3:** Implement: fly as `flyCourse` does (invulnerable, `steer`, `CLEAR_PARS * parOf` bound); count consecutive ticks with no live air craft in view, no enemy bullet, no live turret in view; skip the intro, ticks whose `course.dist` lies in a `quietStretches` range, ticks a hold stands (`course.held !== null`) and ticks after the last hold broke.
- [ ] **Step 4:** `npm test` passes. Commit `test(world-22): a measure of empty sky on the clear kit's flight`.

### Task 3: The ash rises on the screen (core, Leg 6)

**Files:** Modify `src/core/course-ash.js`, `src/core/course-phoenix.js` (the fold: no heap for `reborn`), `test/core/course-ash.test.js`; create `test/core/course-kindle-keys.test.js` (the kindle measure).

**Interfaces:**
- Consumes: `dropAsh(world, x, y)`, `stepAsh(world, dt)`, `spawnPhoenix`, `FREE_ZONE`, `LOOP_MIN_AREA`, the `flight()` kit (course-kit.js), `steer`-style pilots as in the scratchpad sweep `/tmp/claude-1000/-home-cocodedk-0-projects-invaders/73ddd321-7759-4d19-abb0-807f38274370/scratchpad/kindle6.mjs` (read it, copy what helps).
- Produces: `ASH_FLOOR_Y`, `LOOP_FIT = 130` (px), `REBIRTH_SECS` (raised, at most 5), `KINDLE_STARTS`.

- [ ] **Step 1: Failing tests:**
  - `ASH_FLOOR_Y + LOOP_FIT <= FREE_ZONE.y1`.
  - A heap dropped at y 900 at Leg 6's speed: its y never exceeds `ASH_FLOOR_Y`, and `'phoenixRise'` comes `REBIRTH_SECS` after the fold, on the screen (replaces the old "scrolls off and never rises" test).
  - A reborn bird (`reborn: true`) that folds leaves no heap in `course.ground`.
  - A heap waiting on the floor when the ship's last life is lost: after the respawn no `'ash'` is in `course.ground`.
  - The kindle measure, at Leg 6's speed with fire on: a lone `phoenix(0, 960)`, the gun downs it from below, then a loop round a centre led ahead of the heap, `KINDLE_STARTS` start offsets each for keys (`dx, dy`) and pointer (`target`), 24 runs each: pointer with a vulnerable ship kindles at least 23; keys with the ship invulnerable after the fold kindle at least 18.
- [ ] **Step 2:** Run them: they fail.
- [ ] **Step 3: Implement.** In `stepAsh`, keep each live heap's `at` at least `SPAWN_Y + course.dist - ASH_FLOOR_Y` so its y stays at most the floor; the rise clock runs from the fold as now. Raise `REBIRTH_SECS` until the keys measure passes (at most 5; if 5 does not reach it, move `ASH_FLOOR_Y` inside its bounds; if still short, stop and report the best value as DONE_WITH_CONCERNS). `BREAK_SECS.ash` stays below `REBIRTH_WARN`.
- [ ] **Step 4:** `npm test`: all pass, all five Leg pins green; Leg 6's own flight and honest tests pass (update a measured value only with a comment).
- [ ] **Step 5:** Commit `feat(world-22): the ash waits on the screen and rises there; a reborn bird leaves no heap`.

### Tasks 4-9: One leg's data each

| Task | Leg | Data files | Pin |
|---|---|---|---|
| 4 | `w22-1` Dawn Valley | `src/core/levels-8.js` | `test/core/leg-1-unchanged.test.js` |
| 5 | `w22-2` Pencil Wood | `src/core/levels-8-wood.js` | `leg-2-unchanged` |
| 6 | `w22-3` Mirror Flats | `src/core/levels-8-flats*.js` | `leg-3-unchanged` |
| 7 | `w22-4` Kite Highlands | `src/core/levels-8-highlands*.js` | `leg-4-unchanged` |
| 8 | `w22-5` Harbour of Bells | `src/core/levels-8-harbour*.js` | `leg-5-unchanged` |
| 9 | `w22-6` Kiln Downs | `src/core/levels-8-kilns*.js` | none |

**Files (each):** the leg's data files (a new `levels-8-<leg>-more.js` if one would pass 199 lines), `test/core/course-lively.test.js` (`LIVELY`), the leg's pin, the leg's `test/core/levels-8-*.test.js` and flight tests where a count or measured value moves.

**Interfaces:** Consumes Tasks 0-2's `stoneless`, `bareGround`, `pacing`, `LIVELY`; the kit's spawn helpers (`levels-8-kit.js`) and the leg's own Hush.

- [ ] **Step 1:** Add the leg's id to `LIVELY` (and its asserted length); run course-lively.test.js: it fails, listing the leg's quiet stretches without stones, bare ground stretches and sky gaps.
- [ ] **Step 2:** Add data: stones spread through each quiet stretch (the start's too); ground targets (turrets, crates, stones, the leg's own ground kind) into each bare stretch; air entries of the leg's own Hush into each sky gap, or a turret where the leg's own rule keeps its creature out (none alive at a hold, the lone window). Each new spawn keeps the leg's rules in `unfair()` passing.
- [ ] **Step 3:** Run `node --test test/core/course-lively.test.js test/core/course-fair.test.js` and the leg's own tests: all pass. The clear kit clears the leg within `CLEAR_PARS` pars.
- [ ] **Step 4:** Re-take the leg's pin (Tasks 4-8) by its comment's procedure; record in its comment the date, the pacing design and why. Read off the fingerprint's `shipHit` and `kill` before and after and put both in the report.
- [ ] **Step 5:** `npm test`: all pass, every other Leg pin green. Commit `feat(world-22): Leg N gets stones at its lanterns, more ground targets and flights in its empty sky`.

### Task 10: The quiet stretch is the respawn's own window

**Files:** Modify `test/core/course-fair-kit.js` (`quietStretches`), `test/core/course-lively.test.js`, each leg's data files (`src/core/levels-8*.js`), the Leg pins `test/core/leg-1..5-unchanged.test.js`.

**Interfaces:** `quietStretches(level)` returns `(record, record + speed * RESPAWN_SAFE]` for each checkpoint (`record = at + RESPAWN_Y - SPAWN_Y`) and `(startDist, startDist + speed * RESPAWN_SAFE]` for the start; `quiet()`, `stoneless` and `pacing` use it unchanged.

- [ ] **Step 1: Failing test:** `quietStretches` of a hand-built course with one checkpoint returns the short range; `quiet()` passes a turret at a row between the checkpoint's row and its record, and fails one inside the short range.
- [ ] **Step 2:** Run: fails. **Step 3:** Implement; then run `course-lively.test.js`: `pacing` now finds gaps in the freed rows of each leg.
- [ ] **Step 4:** For each leg, add flights of its own Hush in the freed rows until `pacing`, `stoneless`, `bareGround` and `unfair()` all pass (the leg's lone and hold rules still hold).
- [ ] **Step 5:** Re-take the Leg pins 1-5 (comment: the quiet stretch was cut to the respawn window on the owner's word, 2026-11-29). `npm test` passes, worlds 1-21 green. Commit `feat(world-22): the lanterns' calm is the respawn's own two seconds; flights fill the rest`.

### Task 11: The waiting heap smoulders; the action build's minors

**Files:** Modify `src/ui/course-fire-view.js` (or wherever the heap's stir glow is drawn), `src/core/course-ash.js` (comment), `test/core/course-kindle-keys.test.js`, `src/core/levels-8-wood.js`, the heap view's test.

- [ ] **Step 1: Failing test:** a heap at `ASH_FLOOR_Y` with more than `REBIRTH_WARN` left draws a faint ember glow (a cached sprite, counting context), stronger in the last `REBIRTH_WARN` s as today.
- [ ] **Step 2:** Run: fails. **Step 3:** Implement the glow (no gradient, no `shadowBlur` per frame). Also: `REBIRTH_SECS`'s comment gives the floor as the reason, not the old top-third one; `course-kindle-keys.test.js` derives the 24 from `KINDLE_STARTS`' parts instead of the literal; `levels-8-wood.js` lines 41 and 60 lose the stray 3-space indents.
- [ ] **Step 4:** `npm test` passes, no pin moves. Commit `fix(world-22): a heap waiting on the floor smoulders; stale comment and literal`.
