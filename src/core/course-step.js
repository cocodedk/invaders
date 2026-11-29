import { stepCourse } from './course.js';
import { cutBullets } from './course-cut.js';
import { stepCurtain } from './trophy-curtain.js';
import { stepThorns } from './trophy-thorns.js';
import { stepCoil } from './trophy-coil.js';
import { drawLine, lineStops } from './course-line.js';
import { stepRun } from './course-run.js';
import { stepEmber } from './course-ember.js';
import { stepAlly } from './course-voice.js';
import { stepFire } from './course-firebird.js';
import { gunVsGround } from './course-shots.js';

// World 22's two phases of a play tick (world-step.js stepPlay calls them when the world has a course), in the order that decides ties.

// Before the collisions: the ship's line, what the ink, the trophies and the gun's shots break of the incoming fire.
export function stepCourseAhead(world, dt, slow) {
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

// After the collisions: the gun and the beam hurt the ground, then the scroll, the ground and the air craft move.
export function stepCourseAfter(world, dt, slow, input) {
  gunVsGround(world, dt); // after collide: an air craft takes a shot before the ground does
  stepCourse(world, dt, slow, input);
}
