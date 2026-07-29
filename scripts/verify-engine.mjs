import assert from "node:assert/strict";
import { InkbreakEngine, ROUND_SECONDS } from "../src/engine.js";

function advanceFor(engine, seconds, fps = 60) {
  const frames = Math.round(seconds * fps);
  for (let index = 0; index < frames; index += 1) engine.advance(1 / fps);
}

function hitBrick(engine, brick, state = brick.state) {
  brick.state = state;
  engine.phase = "playing";
  const ball = engine.balls[0];
  ball.brickCooldown = 0;
  ball.x = brick.x + brick.width / 2;
  ball.y = brick.y - 7;
  ball.vx = 0;
  ball.vy = 290;
  advanceFor(engine, 0.025, 120);
}

const crack = new InkbreakEngine();
const first = crack.bricks[9];
hitBrick(crack, first, "intact");
assert.equal(first.state, "cracked");
assert.equal(crack.crackedCount, 2, "ETCH hit must crack target plus one neighbor");
assert.equal(crack.score, 25);

const chain = new InkbreakEngine();
for (const id of [0, 1, 2, 3]) chain.bricks[id].state = "cracked";
chain.metrics.cracked = 4;
hitBrick(chain, chain.bricks[0], "cracked");
assert.equal(chain.metrics.broken, 4);
assert.equal(chain.metrics.maxChain, 4);
assert.equal(chain.prismCharged, true, "four-chain must charge PRISM");
assert.equal(chain.score, 960, "four-chain uses x2 multiplier");

const angle = new InkbreakEngine();
angle.phase = "playing";
angle.paddleX = 180;
angle.balls[0].x = 211;
angle.balls[0].y = 470;
angle.balls[0].vx = 0;
angle.balls[0].vy = 280;
advanceFor(angle, 0.08, 120);
assert.ok(angle.balls[0].vy < 0);
assert.ok(angle.balls[0].vx > 0, "right-side paddle contact must return right");

const prism = new InkbreakEngine();
prism.phase = "playing";
prism.prismCharged = true;
prism.paddleX = 180;
prism.balls[0].x = 180;
prism.balls[0].y = 470;
prism.balls[0].vx = 0;
prism.balls[0].vy = 280;
advanceFor(prism, 0.08, 120);
assert.equal(prism.balls.length, 2);
assert.equal(prism.metrics.prisms, 1);
assert.ok(prism.prismTimer > 7.8);
assert.notEqual(prism.balls[0].vx, prism.balls[1].vx, "PRISM balls must split by angle");

prism.balls[1].y = 530;
prism.balls[1].vy = 200;
advanceFor(prism, 0.05, 120);
assert.equal(prism.balls.length, 1);
assert.equal(prism.lives, 3, "losing one PRISM ball must not cost a life");

const tiers = new InkbreakEngine();
tiers.metrics.broken = 12;
assert.equal(tiers.tier.id, "resonance");
assert.equal(tiers.tier.seed, 2);
tiers.metrics.broken = 28;
assert.equal(tiers.tier.id, "critical");
assert.equal(tiers.tier.cap, 8);
assert.equal(tiers.tier.prism, 3);

const lost = new InkbreakEngine();
lost.pointerDown(180);
lost.balls[0].y = 530;
lost.balls[0].vy = 200;
advanceFor(lost, 0.05, 120);
assert.equal(lost.lives, 2);
assert.equal(lost.phase, "serve");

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

const tall = new InkbreakEngine({ fieldHeight: 690 });
assert.equal(tall.fieldHeight, 690);
assert.equal(tall.paddleY, 656);
tall.pointerDown(180);
assert.equal(tall.ball.y, 642, "tall field serve ball must stay anchored to the paddle");
assert.ok(
  Math.abs(Math.hypot(tall.ball.vx, tall.ball.vy) - 296 * 690 / 520) < 0.01,
  "tall field must preserve bounce cadence by scaling ball speed",
);

console.log("fracture field engine verification passed");
console.log({
  cracked: crack.crackedCount,
  chain: chain.metrics.maxChain,
  prismBalls: prism.balls.length,
  tiers: ["etch", "resonance", "critical"],
  paddleVelocity: [angle.ball.vx, angle.ball.vy],
});
