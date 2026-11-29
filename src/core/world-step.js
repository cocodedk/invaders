import { stepShip } from './ship.js';
import { stepStealth } from './stealth.js';
import { stepSuper } from './super.js';
import { stepAliens, spawnWave } from './aliens.js';
import { stepBoss } from './boss.js';
import { applyTwist } from './twists.js';
import { enemyDt } from './twists-2.js';
import { stepPickups, sweepPickups, tickPower } from './powerups.js';
import { stepBeam, stepBomb } from './weapons.js';
import { stepFlame } from './flame.js';
import { stepMissiles } from './missiles.js';
import { collide } from './collide.js';
import { sonicHits } from './sonic-hit.js';
import { stepCourse } from './course.js';
import { cutBullets } from './course-cut.js';
import { stepCurtain } from './trophy-curtain.js';
import { stepMotes } from './trophy-motes.js';
import { stepKites } from './trophy-kites.js';
import { stepThorns } from './trophy-thorns.js';
import { stepCoil } from './trophy-coil.js';
import { stepRebirth } from './trophy-rebirth.js';
import { drawLine, lineStops } from './course-line.js';
import { stepRun } from './course-run.js';
import { stepEmber } from './course-ember.js';
import { stepAlly } from './course-voice.js';
import { stepFire } from './course-firebird.js';
import { gunVsGround } from './course-shots.js';
import { stepBullet } from './patterns.js';
import { tickCombo, awardClear, stars } from './scoring.js';
import { emit, prune } from './util.js';
import { WIDTH, HEIGHT } from './kinds.js';

// One tick of play, in the order that decides ties:
//   combo -> projectiles move -> ship moves and shoots -> aliens and the boss move, dive, shoot ->
//   power-ups, bomb and beam -> the ship's line (course-line.js) and then the shots and the beam break incoming bullets (world 22
//   only) -> collisions -> the shots and the beam hurt the ground (world 22 only) -> a course's scroll, ground and air craft (world 22
//   only) -> the world's twist -> the dead are pruned -> wave flow -> win or lose.
// New projectiles stay where they were fired until the next tick. Projectiles move before anything
// is fired and collisions run after every kill and hit is possible, so a shot in flight still kills
// the last alien on the tick the ship loses its last life, and settle() then favours the player.

const WAVE_GAP = 1.2; // s between a wave's last death and the next wave

const MARGIN = 60; // how far off screen a projectile may fly before it is dropped
const inside = (b) => b.x > -MARGIN && b.x < WIDTH + MARGIN && b.y > -MARGIN && b.y < HEIGHT + MARGIN;

function cull(world) {
  prune(world.shots, (s) => s.life > 0 && inside(s));
  prune(world.bullets, (b) => b.life > 0 && inside(b));
  prune(world.aliens, (a) => a.hp > 0);
}

// A field with no alien, no wreck standing and no fuse still lit (world 14) is empty, so the last
// shell of a level bursts before the clear.
const empty = (world) => world.aliens.length === 0 && world.wrecks.length === 0 && !world.twist.fuses?.length;

// An empty field ends the wave: waveClear on that very tick, then the gap, then the next wave.
// Boss levels have no waves (boss.js runs the fight).
function stepWave(world, dt) {
  const waves = world.level.waves;
  if (!waves) return;
  if (world.gap !== null) {
    world.gap -= dt;
    if (world.gap <= 0) {
      world.gap = null;
      spawnWave(world);
    }
  } else if (empty(world)) {
    const last = world.wave >= waves.length;
    emit(world, 'waveClear', { wave: world.wave, last });
    if (!last) world.gap = WAVE_GAP;
  }
}

// The last wave gone, or the boss's destruction chain over, or a course scrolled to its length with no hold standing (course-hold.js).
// A course asks nothing of its respawn: once its last hold has broken no death starts or keeps a beat (course-check.js stepRespawn), so the
// scroll runs on to the length and the clear wins, as a shot in flight still kills the last alien on the tick the last life is lost.
function won(world) {
  const { waves } = world.level;
  if (world.course) return world.course.dist >= world.level.course.length && world.course.held === null;
  if (world.boss) return world.boss.dying === 0;
  return Boolean(waves) && world.wave >= waves.length && world.gap === null && empty(world);
}

// Cleared beats failed: the last wave gone is a clear even if the ship died that same tick. A clear
// first sweeps up the pickups still falling (their sweep events, then `cleared` with every point in).
// A course (world 22) never fails: its last life lost sends it back to its checkpoint (course-check.js).
function settle(world) {
  if (won(world)) {
    sweepPickups(world);
    const { bonus, medal } = awardClear(world); // the whole tally stays on world.tally
    world.state = 'cleared';
    emit(world, 'cleared', { score: world.score, bonus, stars: stars(world), medal });
  } else if (!world.course && world.ship.lives <= 0) {
    world.state = 'failed';
    emit(world, 'failed');
  }
}

export function stepPlay(world, dt, input) {
  const slow = enemyDt(world, dt); // enemy bullets, aliens and the boss move in this time
  tickCombo(world, dt);
  for (const s of world.shots) stepBullet(s, dt, world);
  for (const b of world.bullets) stepBullet(b, slow, world);
  stepShip(world, dt, input);
  stepStealth(world, dt, input);
  stepSuper(world, dt, input);
  stepAliens(world, slow);
  stepBoss(world, slow);
  tickPower(world, dt);
  stepPickups(world, dt);
  stepBomb(world);
  stepBeam(world, dt, input);
  stepFlame(world, dt, input);
  stepMissiles(world, dt, input);
  stepMotes(world, dt); // the Flock's trophy (trophy-motes.js)
  stepKites(world); // the Kite Train's: where the glider is, for its kites to trail (trophy-kites.js)
  if (world.course) {
    lineStops(world, slow); // the ink laid before this tick stops what flew into it, then this tick's move is drawn: it never shields itself
    drawLine(world, dt);
    stepRun(world, dt); // after the line: a loop's run starts the tick it closes
    stepEmber(world, dt); // after the run, so a segment it has just wetted is wet to the coal (Leg 6)
    stepFire(world, dt); // Leg 6's firebird beside it (course-firebird.js)
    stepAlly(world, dt); // after the ship has moved and the loop has called it, before collide (course-voice.js)
    stepCurtain(world); // the Smudge's trophy breaks what touches it before the gun's shots and the collisions weigh it (trophy-curtain.js)
    stepThorns(world, dt); // a hedge's trophy (trophy-thorns.js)
    stepCoil(world, dt); // the dragon's coil breaks what touches it and bites (trophy-coil.js)
    cutBullets(world, dt, slow);
  }
  collide(world, dt, slow);
  stepRebirth(world); // the phoenix's burst, the tick a hit was spent on it (trophy-rebirth.js)
  sonicHits(world, dt); // after collide: the arc spends itself on nothing, so it only hurts what it crossed
  if (world.course) {
    gunVsGround(world, dt); // after collide: an air craft takes a shot before the ground does
    stepCourse(world, dt, slow, input);
  }
  applyTwist(world, dt);
  cull(world);
  stepWave(world, dt);
  settle(world);
}
