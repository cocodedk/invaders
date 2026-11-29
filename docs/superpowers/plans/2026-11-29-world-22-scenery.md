# World 22: scenery for every leg's land Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each of world 22's six lands drawn with pencil scenery of its own place, baked into the strips, view only.

**Architecture:** Each land file (`src/ui/course-land-*.js`) scatters more pieces as a function of the row and the seed, pencil on the sketch and colour on the painted twin, as the valley's fields do; Leg 3 gets its own land file first. A scenery test counts pieces a strip and bounds the bake's draw calls.

**Tech Stack:** Plain ES modules, `node:test`, canvas 2D. No dependencies, no build step.

**Spec:** `docs/superpowers/specs/2026-11-29-world-22-pacing-design.md` (parents: the journey design and the six leg designs).

## Global Constraints

- `src/core` and `src/fx` never touch `window`, `document`, canvas, `Math.random` or `Date.now`; arrays only for runtime data. `RUN_V` stays 11.
- No pin moves: worlds 1-21 and every Leg pin stay green (view only).
- Every code file < 200 lines: split at a natural seam (a leg's extra spawns in a new `levels-8-<leg>-more.js`, scenery in a new `course-land-<leg>-scenery.js`).
- Tuning values are named, exported constants, defined once; tests read them.
- Pi 4 at 60 fps: scenery only in the strip bake (paths, no new canvases, no gradient, no `shadowBlur`), `BAKES_PER_FRAME` stays 2.
- Browser checks: serve no-store on your own port (8100+, never 8022, the owner's); stop only your own process, by PID.
- Conventional Commits ending with a Co-Authored-By line naming the model that wrote the commit; never bypass hooks; `git add` by path; never commit `memory/` or `.superpowers/`.

## Review Focus

1. Scenery under a seed's mark: the colour shows through as the fields' does (Task 0 look).
2. Nothing of the scenery draws outside the band or past the land's end (Task 0 test).
3. A land's work leaves every other land's strips unchanged (each task's call-list check).
4. A scenery piece next to a ground target: the target still reads as a target (each task's look).
5. The run-out past the land's end keeps its pencil line (each task's look).

---

### Task 0: The Mirror Flats' own land, with scenery

**Files:** Create `src/ui/course-land-flats.js`, `test/ui/course-land-scenery.test.js`; modify `src/ui/course-land-art.js` (a `LAND_FLATS` branch in `paintStrip` and `paintRunout`'s line).

**Interfaces:**
- Consumes: `STRIP_SPAN`, `dice`, `bandAt`, `landEnd`, `PAL`, `GROUND_R`.
- Produces: `paintFlats(g, painted, k, seed, course, end)`, `scatterFlats(seed, k, course) -> { pieces }` (each piece `{ x, y, kind }` in the strip), `SCENERY_MIN`, `BAKE_OPS_MAX` (in the test kit), a counting context helper in the new test file.

- [ ] **Step 1: Failing tests** in course-land-scenery.test.js:
  - every strip of `w22-3` before its land's end holds at least `SCENERY_MIN` pieces, all inside the band;
  - painting one strip of `w22-3` into a counting context makes at most `BAKE_OPS_MAX` draw calls (`fill`, `stroke`, `fillRect`, `drawImage`, `fillText`) and calls no `createLinearGradient`/`createRadialGradient`, sets no `shadowBlur`;
  - painting a `w22-1` strip is unchanged by the new branch (its counting context's call list equals the one taken before the change).
- [ ] **Step 2:** Run it: it fails.
- [ ] **Step 3: Implement** salt cracks (a network of thin pencil lines), mirror pools (pale ovals that hold a little sky in colour), salt cones (small pencil peaks), on the sketch as pencil only (line alpha no higher than the valley's scatter, no shadow, no closed ring of radius near `GROUND_R`), and in colour on the painted twin. A function of `at` and the seed only.
- [ ] **Step 4:** `npm test` passes. Look: serve on your own port, open `/?debug&level=w22-3`, screenshot a full frame and a crop; the land reads as salt flats, simple pencil, and every target still reads as a target.
- [ ] **Step 5:** Commit `feat(world-22): the Mirror Flats get their own land, salt cracks, pools and cones`.

### Tasks 1-5: Scenery for the other five lands

| Task | Leg | Land file | Scenery (the spec's list) |
|---|---|---|---|
| 1 | `w22-1` | `course-land-valley.js` | farm houses with roofs, hedgerows between fields, a lane, haystacks |
| 2 | `w22-2` | `course-land-wood.js` | denser canopies, fallen logs, ferns and toadstools, side paths |
| 3 | `w22-4` | `course-land-moor.js` | dry-stone walls across the moor, denser heather and gorse, cairns, a burn |
| 4 | `w22-5` | `course-land-harbour.js` | quays with bollards, moored boats, piers, buoys, rope coils, water lines |
| 5 | `w22-6` | `course-land-kilns.js` | striped hay meadows, hayricks, hedges, small kilns, a stream with stars in it |

**Files (each):** the land file, or a new `course-land-<leg>-scenery.js` it calls if it would pass 199 lines; `test/ui/course-land-scenery.test.js` (the leg added to its strip and bake tests).

**Interfaces:** Consumes Task 0's `SCENERY_MIN`, `BAKE_OPS_MAX`, counting context. Each land exports its scatter's pieces (`{ x, y, kind }`) for the count.

- [ ] **Step 1:** Add the leg to the scenery test's strip count and bake bound, and to the unchanged-call-list check for every other land: it fails.
- [ ] **Step 2: Implement** the row's scenery by the same rules as Task 0 Step 3, keeping what the land draws today.
- [ ] **Step 3:** `npm test` passes, no pin moves.
- [ ] **Step 4:** Look, as Task 0 Step 4, at `/?debug&level=<leg>`.
- [ ] **Step 5:** Commit `feat(world-22): <place> land drawn with <its scenery>`.
