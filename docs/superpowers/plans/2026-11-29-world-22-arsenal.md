# World 22: the arsenal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Four new world 22 power-ups (sound wave, flame thrower, guided missiles with a tap-started lock sweep, stealth charges) and a super combo charged by kills that fires many weapons at once.

**Architecture:** Three new input booleans (`lock`, `stealth`, `super`) reach the core through a superset of the run encoding. The weapons live in new core files (`sonic.js`, `flame.js`, `missiles.js`, `stealth.js`, `super.js`), hooked into the ship's gun (moved out of the 198-line `ship.js` first). Every aim at the ship goes through `aimPoint(world)`. Views, HUD and sounds follow.

**Tech Stack:** Plain ES modules, `node:test`, canvas 2D, Web Audio. No dependencies, no build step.

**Spec:** `docs/superpowers/specs/2026-11-29-world-22-arsenal-design.md` (read its "Settled before planning").

## Global Constraints

- `src/core` and `src/fx` never touch `window`, `document`, canvas, `Math.random` or `Date.now`; arrays only. `RUN_V` stays 11.
- Worlds 1-21's play, drops, rng and pins (`test/core/worlds-unchanged.test.js`) never move; the new rules act only where a new power, a stealth charge, the meter or a new flag is in play, and those exist only in world 22.
- Every code file < 200 lines; tuning values named, exported, defined once; tests read them.
- Keys `KeyE` (lock), `KeyQ` (stealth), `KeyR` (super): taps, never holds. Never ease, slow or cap the pointer.
- Pi 4 at 60 fps: cached sprites with `'lighter'`, no per-frame `shadowBlur` or gradient, at most 600 particles, at most 400 enemy bullets.
- A new core event is in `SILENT` (and the sound tests' lists) or has a handler. The ship's fire never in the enemy's hue.
- Browser checks: serve no-store on your own port (8100+, never 8022); stop only your own process, by PID.
- Conventional Commits ending with a Co-Authored-By line naming the model; never bypass hooks; `git add` by path; never commit `memory/` or `.superpowers/`.

## Review Focus

1. An old run string (from the codec tests) decodes to exactly the same inputs after the change (Task 0 test).
2. A stealth started while a diver has already locked: the diver keeps its old aim; a new diver aims at the decoy (Task 2 test).
3. A missiles power displaced by another catch: its sweep and locks go, missiles in flight fly on (Task 5 test).
4. The super started while flame runs: flame and the reserve pause and resume after with their time left (Task 6 test).
5. A death mid-sweep: locks cleared, no launch at the respawn (Task 5 test).

---

### Task 0: Three new input flags (codec superset)

**Files:** Modify `src/core/input-codec.js`, `src/ui/input.js`, `test/core/input-codec.test.js` (or the codec's existing test file).

**Interfaces:** Produces `IDLE` with `lock: false, stealth: false, super: false`; `quantizeInput` passes them as booleans; `LOCK_KEY = 'KeyE'`, `STEALTH_KEY = 'KeyQ'`, `SUPER_KEY = 'KeyR'` (input.js); the encoding: a tick with none set encodes byte for byte as today; one with any set is written with an escape token (a character the decoder rejects today) carrying the three bits before the usual token.

- [ ] **Step 1: Failing tests:** every run string in the existing codec tests decodes to the same inputs as before; a sequence with each new flag set on some ticks round-trips through encode and decode; a string with the escape token is rejected by the old decoder's rules (check by reading the old HEADS/DIGITS alphabet, not by running old code).
- [ ] **Step 2:** Run: fails.
- [ ] **Step 3:** Implement; `readInput` sets each flag while its key is down in play (a tap holds it for at least one tick).
- [ ] **Step 4:** `npm test`: all pass, all pins green. Commit `feat(input): lock, stealth and super flags, encoded as a superset`.

### Task 0b: Green where an enemy dies (core)

**Files:** Create `src/core/course-bloom.js`, `test/core/course-bloom.test.js`; call `bloomAt` where an alien dies (`awardKill`) and where a ground target breaks (`hurtGround`); re-take `test/core/leg-1..5-unchanged.test.js`.

**Interfaces:** Produces `KILL_MARK_R` (less than `SEED_R`), `bloomAt(world, x, y)` (pushes `{ x, at: SPAWN_Y + course.dist - y, r: KILL_MARK_R }` onto `course.marks`; a no-op outside a course).

- [ ] **Step 1: Failing tests:** an air craft killed at (x, y) in a course adds one mark at that ground row; a broken ground target adds one at its row; a death outside a course adds none.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement.
- [ ] **Step 4:** Re-take the Leg pins 1-5 by their comments' procedure (the marks count is in the state hash), each comment saying so; `npm test` passes, worlds 1-21 green. Commit `feat(world-22): the ground wakes green wherever an enemy dies`.

### Task 1: World 22's drop list and the stealth charge

**Files:** Modify `src/core/kinds.js` (`SONIC`, `FLAME`, `MISSILES`, `STEALTH`, `POWERS_22`, `DROPS[22]`), `src/core/powerups.js` (a caught `STEALTH` adds a charge to `ship.stealthCharges` up to `STEALTH_MAX` instead of taking the slot; `powersUsed` counts it), `src/core/ship.js` (`createShip`: `stealthCharges: 0`), the Leg pins `test/core/leg-1..5-unchanged.test.js`, a new `test/core/arsenal-drops.test.js`.

**Interfaces:** Produces the four kind constants, `POWERS_22 = [...POWERS, SONIC, FLAME, MISSILES, STEALTH]`, `STEALTH_MAX = 3`.

- [ ] **Step 1: Failing tests:** `powersFor` of a world 22 level is `POWERS_22`, of every other world unchanged; catching `STEALTH` adds a charge (capped at `STEALTH_MAX`), leaves `ship.power` alone and costs the medal.
- [ ] **Step 2:** Run: fails.
- [ ] **Step 3:** Implement. The new slot kinds do nothing yet (later tasks give them their effect).
- [ ] **Step 4:** Re-take the Leg pins 1-5 by their comments' procedure (the drop list moves the rng's picks), each comment saying so with the date. `npm test`: all pass, worlds 1-21 green. Commit `feat(world-22): sound wave, flame, missiles and stealth join the drops`.

### Task 1b: A power's clock waits for something to shoot (core)

**Files:** Modify `src/core/powerups.js` (`tickPower`), `test/core/arsenal-drops.test.js` (or a new `test/core/power-clock.test.js`).

**Interfaces:** Produces `hostileInView(world) -> boolean` (a live air craft or a live turret in view, an enemy bullet, or `course.held !== null`).

- [ ] **Step 1: Failing tests:** in a world 22 level a running power's `left` does not fall on a tick with nothing hostile on the screen and falls by `dt` on a tick with one; in a world 1 level it falls by `dt` either way.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement (world 22 only).
- [ ] **Step 4:** `npm test` passes; re-take a Leg pin only if it moves, with a comment. Commit `feat(world-22): a power's clock waits while there is nothing to shoot`.

### Task 2: Stealth and the decoy (core)

**Files:** Create `src/core/stealth.js`, `test/core/stealth.test.js`; modify the aim sites: `src/core/course-air.js` (fire, dive lock), `course-ground.js` (turret), `course-dragon.js` (coil, breath), `course-phoenix.js` (stoop lock), the homing bullet's steer (where `stepBullet` steers toward the ship).

**Interfaces:** Consumes `input.stealth`, `ship.stealthCharges`. Produces `STEALTH_SECS = 5`, `stepStealth(world, dt, input)` (a fresh press with a charge and no stealth running starts it: `ship.stealth = STEALTH_SECS`, `ship.decoy = { x, y }`), `aimPoint(world) -> { x, y }` (the decoy while `ship.stealth > 0`, else the ship), events `'stealthOn'`, `'stealthOff'` (into `SILENT`).

- [ ] **Step 1: Failing tests:** a tap with a charge starts stealth and spends one; with none does nothing; a tap while stealthed does nothing; each aim site aims at the decoy while stealthed and at the ship otherwise (one test per site); a dive locked before stealth keeps its aim; a respawn ends stealth and keeps the charges; a bullet still hits a stealthed ship.
- [ ] **Step 2:** Run: fail.
- [ ] **Step 3:** Implement; call `stepStealth` where the ship steps.
- [ ] **Step 4:** `npm test` passes, every pin green. Commit `feat(world-22): stealth charges; the enemies aim at a decoy`.

### Task 3: The sound wave (core)

**Files:** Create `src/core/ship-gun.js` (move `shoot` and `sideGuns` out of `ship.js` unchanged first, its own commit, all pins green), `src/core/sonic.js`, `test/core/sonic.test.js`.

**Interfaces:** Produces `SONIC_COOLDOWN = 0.4`, `SONIC_W0`, `SONIC_W1`, `SONIC_SPEED`, `SONIC_DMG`; a sonic arc in `world.shots` (`pattern: 'sonic'`, `hit` = ids already hurt); event `'fire'` with `power: 'sonic'`.

- [ ] **Step 1: Failing tests:** under `'sonic'` a trigger pull sends one arc at `SONIC_COOLDOWN`; the arc widens from `SONIC_W0` to `SONIC_W1`; it hurts each air craft, boss part and ground target it crosses once by `SONIC_DMG`; it breaks a plain enemy bullet it crosses and not a turret's heavy shot.
- [ ] **Step 2:** Run: fail.
- [ ] **Step 3:** Implement (the move first, then the arc).
- [ ] **Step 4:** `npm test` passes. Commit `feat(world-22): the sound wave`.

### Task 4: The flame thrower (core)

**Files:** Create `src/core/flame.js`, `test/core/flame.test.js`; hook it where the beam steps (`weapons.js` `stepBeam`'s caller).

**Interfaces:** Produces `FLAME_RANGE = 320`, `FLAME_HALF`, `FLAME_DPS` (twice `BEAM_DPS`), `stepFlame(world, dt, input)`, `ship.flame` (on this tick, for the drawing).

- [ ] **Step 1: Failing tests:** under `'flame'` with fire held, every target inside the cone (range and half-angle from the muzzle) takes `FLAME_DPS * dt`, one just outside takes none; no bolt is fired while it burns; without fire held it is off.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement. **Step 4:** `npm test` passes. Commit `feat(world-22): the flame thrower`.

### Task 5: Guided missiles (core)

**Files:** Create `src/core/missiles.js`, `test/core/missiles.test.js`.

**Interfaces:** Consumes `input.lock`, the targets set (air craft, damageable boss and elder parts, ground targets with hp, on screen). Produces `LOCK_HALF_W`, `LOCK_SECS`, `LOCK_MAX_SECS`, `MISSILE_LOCKS = 6`, `MISSILE_SPEED`, `MISSILE_TURN`, `MISSILE_DMG = 6`; `ship.lock = null | { t, ids: [] }`; `stepMissiles(world, dt, input)`; a missile in `world.shots` (`pattern: 'missile'`, `targetId`); events `'lockOn'`, `'missileLaunch'` (into `SILENT`).

- [ ] **Step 1: Failing tests:** under `'missiles'` a tap starts the sweep; targets in the lock column lock one every `LOCK_SECS` up to `MISSILE_LOCKS`; a second tap, the cap or `LOCK_MAX_SECS` launches one missile per lock; a missile steers to its target and hits for `MISSILE_DMG`; its target dead, it turns to the nearest target ahead, with none it flies on; the power displaced drops the sweep, missiles flying fly on; a death mid-sweep clears it; the gun fires as usual.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement. **Step 4:** `npm test` passes. Commit `feat(world-22): guided missiles with a lock sweep`.

### Task 6: The super combo (core)

**Files:** Create `src/core/super.js`, `test/core/super.test.js`; hook the meter into `awardKill` and the ground target's award (world 22 only).

**Interfaces:** Consumes Tasks 3-5's weapons. Produces `SUPER_KILLS = 40`, `SUPER_SECS = 5`, `ship.meter`, `ship.super` (s left), `stepSuper(world, dt, input)`; events `'superReady'`, `'superOn'` (into `SILENT`).

- [ ] **Step 1: Failing tests:** each scoring death fills one, capped at `SUPER_KILLS`; a broken bullet does not; a tap when full starts the super and empties the meter; a tap when not full does nothing; while it runs the gun fires the spread at the rapid rate with homing bolts, the beam and the flame burn, an arc goes up every `SONIC_COOLDOWN`, a missile launched at each target in view at the start (up to `MISSILE_LOCKS`); `ship.power` and the reserve pause and resume with their time; a respawn keeps the meter; the medal is not lost by it.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement. **Step 4:** `npm test` passes. Commit `feat(world-22): the super combo`.

### Task 7: Pickups, HUD and key hints (view)

**Files:** the pickup sprites' file for world 22's kinds, `src/ui/hud*.js` (power icons, the meter, stealth charges, key hints by `hud-autofire.js`), their tests.

- [ ] **Step 1: Failing tests:** each new kind has a pickup sprite and a HUD icon; the meter draws in world 22 only; the key hint shows the first time each power is caught in a level, and "R super" when the meter fills.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement (cached sprites). **Step 4:** `npm test` passes; look at /?debug&level=w22-1 with each power granted by a scratch hook. Commit `feat(world-22): arsenal pickups, icons, meter and key hints`.

### Task 8: The weapons' looks (view)

**Files:** new view files for the arc, the flame cone, missiles and reticles, the stealth shimmer and the super; their tests.

- [ ] **Step 1: Failing tests:** each draws from a cached sprite with no gradient and no `shadowBlur` per frame (counting context); the flame's particles stay within `FLAME_PARTICLES`; a stealthed ship draws faint; colours outside the enemy fire's hue.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement. **Step 4:** `npm test` passes; look at each weapon and the super firing at a phoenix flight: loud, readable, the enemy's fire still visible. Commit `feat(world-22): how the arsenal looks`.

### Task 9: The weapons' sounds and the measure

**Files:** a world 22 sfx file for the new events (out of `SILENT`), `test/core/course-arsenal-flight.test.js`.

- [ ] **Step 1: Failing tests:** each new event has a sound (the sound tests' lists); the flight measure at Leg 6's speed with fire on: the super fired at a phoenix flight downs every bird within `SUPER_SECS`; fired at the Great Kiln's start, the hold lasts at least half its plain length (the clear kit's flight).
- [ ] **Step 2:** Run: fail. **Step 3:** Implement the sounds in world 22's scale (vault `music-not-gloomy`: bright, punchy); tune values only if the measure fails. **Step 4:** `npm test` passes. Commit `feat(world-22): arsenal sounds, and the measure of the super`.

### Task F1: The arsenal's follow-ups

**Files:** `src/core/super.js` (and where the gun reads fire), `src/core/course-bloom.js` (marks carry `kind: 'kill'`), `src/ui/course-land.js` (a kill mark stamps green), `src/ui/wander-kit.js` (`PAL.killGreen`), the HUD file that draws the stealth pips; their tests.

- [ ] **Step 1: Failing tests:** while the super runs the gun, the beam, the flame and the arcs fire with fire not held (auto-fire off); a kill's mark has `kind: 'kill'` and a seed's has none; stamping a kill mark on a Kiln Downs strip paints `PAL.killGreen` under it, a seed mark the land's colour; the stealth pips draw a "Q" label.
- [ ] **Step 2:** Run: fail. **Step 3:** Implement (the mark's kind is core state: keep `stateHash` and the respawn's rollback right; re-take a Leg pin only if it moves, with a comment).
- [ ] **Step 4:** `npm test` passes. Commit `fix(world-22): the super fires on its own, kills wake the ground green on every land, the stealth pips are labelled`.
