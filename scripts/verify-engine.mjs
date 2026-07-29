import assert from "node:assert/strict";
import { InkbreakEngine, ROUND_SECONDS } from "../src/engine.js";

function advanceFor(engine, seconds, fps = 60) {
  const frames = Math.round(seconds * fps);
  for (let index = 0; index < frames; index += 1) engine.advance(1 / fps);
}

function hitBrick(engine, brick, state = brick.state) {
  brick.state = state;
  engine.phase = "playing";
  engine.ball.x = brick.x + brick.width / 2;
  engine.ball.y = brick.y - 7;
  engine.ball.vx = 0;
  engine.ball.vy = 280;
  advanceFor(engine, 0.06, 120);
}

const wet = new InkbreakEngine();
const first = wet.bricks[0];
hitBrick(wet, first, "dry");
assert.equal(first.state, "wet");
assert.ok(wet.wetCount >= 3, "a corner dry hit must wet the target and valid neighbors");
assert.equal(wet.score, 30);

hitBrick(wet, first, "wet");
assert.equal(first.state, "broken");
assert.equal(wet.metrics.broken, 1);
assert.equal(wet.score, 170);

const angle = new InkbreakEngine();
angle.phase = "playing";
angle.paddleX = 180;
angle.ball.x = 211;
angle.ball.y = 470;
angle.ball.vx = 0;
angle.ball.vy = 270;
advanceFor(angle, 0.08, 120);
assert.ok(angle.ball.vy < 0);
assert.ok(angle.ball.vx > 0, "right-side paddle contact must return right");

const combo = new InkbreakEngine();
combo.phase = "playing";
for (const brick of combo.bricks.slice(0, 3)) {
  hitBrick(combo, brick, "wet");
  combo.ball.x = 180;
  combo.ball.y = 300;
}
assert.equal(combo.flow, 3);
assert.equal(combo.pressure, 0, "three breaks must consume full pressure");
assert.equal(combo.metrics.bleeds, 1);
assert.equal(combo.bleedReturns, 3);
assert.equal(combo.isBleedActive, true);

const dryPierce = combo.bricks[4];
dryPierce.state = "dry";
combo.brickCooldown = 0;
const beforeVy = 290;
combo.ball.x = dryPierce.x + dryPierce.width / 2;
combo.ball.y = dryPierce.y - 7;
combo.ball.vx = 0;
combo.ball.vy = beforeVy;
advanceFor(combo, 0.06, 120);
assert.equal(dryPierce.state, "broken", "BLEED must break a dry brick immediately");
assert.ok(combo.ball.vy > 0, "BLEED dry break must preserve travel direction");
assert.equal(combo.metrics.bleedBreaks, 1);

const lost = new InkbreakEngine();
lost.pointerDown(180);
lost.pressure = 70;
lost.bleedReturns = 3;
lost.bleedFlight = true;
lost.ball.y = 530;
lost.ball.vy = 200;
advanceFor(lost, 0.05, 120);
assert.equal(lost.lives, 2);
assert.equal(lost.phase, "serve");
assert.equal(lost.pressure, 35);
assert.equal(lost.isBleedActive, false);

const timer = new InkbreakEngine();
timer.pointerDown(180);
timer.phase = "serve";
advanceFor(timer, ROUND_SECONDS, 30);
assert.equal(timer.phase, "time", "serve must not pause the round clock");

const sixty = new InkbreakEngine();
const thirty = new InkbreakEngine();
sixty.pointerDown(180);
thirty.pointerDown(180);
advanceFor(sixty, 3, 60);
advanceFor(thirty, 3, 30);
assert.ok(Math.abs(sixty.ball.x - thirty.ball.x) < 0.05);
assert.ok(Math.abs(sixty.ball.y - thirty.ball.y) < 0.05);
assert.equal(sixty.metrics.brickHits, thirty.metrics.brickHits);

console.log("inkbreak engine verification passed");
console.log({
  wetCount: wet.wetCount,
  broken: wet.metrics.broken,
  paddleVelocity: [angle.ball.vx, angle.ball.vy],
  flow: combo.flow,
  bleeds: combo.metrics.bleeds,
  bleedBreaks: combo.metrics.bleedBreaks,
});
