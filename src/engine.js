export const FIELD_W = 360;
export const FIELD_H = 520;
export const ROUND_SECONDS = 60;

const FIXED_STEP = 1 / 120;
const BALL_RADIUS = 6;
const PADDLE_Y = 486;
const PADDLE_WIDTH = 84;
const FLOW_WINDOW = 2;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class InkbreakEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.phase = "ready";
    this.elapsed = 0;
    this.accumulator = 0;
    this.lives = 3;
    this.score = 0;
    this.paddleX = FIELD_W / 2;
    this.ball = { x: FIELD_W / 2, y: PADDLE_Y - 14, vx: 0, vy: 0 };
    this.brickCooldown = 0;
    this.bricks = this.createBricks();
    this.flow = 1;
    this.maxFlow = 1;
    this.lastBreakAt = -Infinity;
    this.dryHitsSinceBreak = 0;
    this.pressure = 0;
    this.bleedReturns = 0;
    this.bleedFlight = false;
    this.lastTickSecond = ROUND_SECONDS;
    this.events = [];
    this.metrics = {
      paddleHits: 0,
      brickHits: 0,
      wetHits: 0,
      broken: 0,
      ballsLost: 0,
      bleeds: 0,
      bleedBreaks: 0,
    };
  }

  createBricks() {
    const bricks = [];
    const width = 38;
    const height = 18;
    const gapX = 4;
    const gapY = 6;
    const startX = 14;
    const startY = 66;
    for (let row = 0; row < 6; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        bricks.push({
          id: row * 8 + col,
          row,
          col,
          x: startX + col * (width + gapX),
          y: startY + row * (height + gapY),
          width,
          height,
          state: "dry",
        });
      }
    }
    return bricks;
  }

  setPaddle(x) {
    this.paddleX = clamp(x, PADDLE_WIDTH / 2 + 4, FIELD_W - PADDLE_WIDTH / 2 - 4);
    if (this.phase === "ready" || this.phase === "serve") {
      this.ball.x = this.paddleX;
      this.ball.y = PADDLE_Y - 14;
    }
  }

  pointerDown(x) {
    this.setPaddle(x);
    if (this.phase === "ready" || this.phase === "serve") this.launch();
  }

  launch() {
    if (this.phase !== "ready" && this.phase !== "serve") return;
    const direction = this.metrics.ballsLost % 2 === 0 ? 1 : -1;
    this.ball.vx = 142 * direction;
    this.ball.vy = -260;
    this.phase = "playing";
    this.events.push({ type: "launch", x: this.ball.x, y: this.ball.y });
  }

  advance(delta) {
    const safeDelta = Math.min(delta, 0.05);
    if (this.phase === "serve") {
      this.elapsed = Math.min(ROUND_SECONDS, this.elapsed + safeDelta);
      this.emitCountdownTicks();
      if (this.elapsed >= ROUND_SECONDS - 1e-6) {
        this.elapsed = ROUND_SECONDS;
        this.finish("time");
      }
      return;
    }
    if (this.phase !== "playing") return;
    this.accumulator += safeDelta;
    while (this.accumulator >= FIXED_STEP && this.phase === "playing") {
      this.step(FIXED_STEP);
      this.accumulator -= FIXED_STEP;
    }
  }

  step(dt) {
    this.elapsed += dt;
    this.brickCooldown = Math.max(0, this.brickCooldown - dt);
    if (this.elapsed - this.lastBreakAt > FLOW_WINDOW && this.flow !== 1) {
      this.flow = 1;
      this.events.push({ type: "flow-reset" });
    }

    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;

    if (this.ball.x <= BALL_RADIUS && this.ball.vx < 0) {
      this.ball.x = BALL_RADIUS;
      this.ball.vx *= -1;
      this.events.push({ type: "wall", x: this.ball.x, y: this.ball.y });
    } else if (this.ball.x >= FIELD_W - BALL_RADIUS && this.ball.vx > 0) {
      this.ball.x = FIELD_W - BALL_RADIUS;
      this.ball.vx *= -1;
      this.events.push({ type: "wall", x: this.ball.x, y: this.ball.y });
    }
    if (this.ball.y <= BALL_RADIUS && this.ball.vy < 0) {
      this.ball.y = BALL_RADIUS;
      this.ball.vy *= -1;
      this.events.push({ type: "wall", x: this.ball.x, y: this.ball.y });
    }

    this.resolvePaddle();
    this.resolveBrick();

    if (this.ball.y > FIELD_H + BALL_RADIUS) this.loseBall();
    if (this.bricks.every((brick) => brick.state === "broken")) this.finish("won");
    if (this.elapsed >= ROUND_SECONDS - 1e-6 && this.phase === "playing") {
      this.elapsed = ROUND_SECONDS;
      this.finish("time");
    }
    this.emitCountdownTicks();
  }

  resolvePaddle() {
    if (this.ball.vy <= 0) return;
    const left = this.paddleX - PADDLE_WIDTH / 2;
    const right = this.paddleX + PADDLE_WIDTH / 2;
    if (
      this.ball.x + BALL_RADIUS < left
      || this.ball.x - BALL_RADIUS > right
      || this.ball.y + BALL_RADIUS < PADDLE_Y - 6
      || this.ball.y - BALL_RADIUS > PADDLE_Y + 6
    ) return;

    this.ball.y = PADDLE_Y - 6 - BALL_RADIUS;
    const offset = clamp((this.ball.x - this.paddleX) / (PADDLE_WIDTH / 2), -1, 1);
    const speed = Math.min(410, Math.hypot(this.ball.vx, this.ball.vy) * 1.025);
    const angle = offset * (68 * Math.PI / 180);
    this.ball.vx = Math.sin(angle) * speed;
    this.ball.vy = -Math.cos(angle) * speed;
    this.metrics.paddleHits += 1;

    if (this.bleedReturns > 0) {
      this.bleedReturns -= 1;
      this.bleedFlight = true;
    } else if (this.bleedFlight) {
      this.bleedFlight = false;
      this.events.push({ type: "bleed-end" });
    }
    this.events.push({
      type: "paddle",
      x: this.ball.x,
      y: PADDLE_Y,
      offset,
      bleed: this.isBleedActive,
    });
  }

  resolveBrick() {
    if (this.brickCooldown > 0) return;
    for (const brick of this.bricks) {
      if (brick.state === "broken") continue;
      const nearestX = clamp(this.ball.x, brick.x, brick.x + brick.width);
      const nearestY = clamp(this.ball.y, brick.y, brick.y + brick.height);
      const dx = this.ball.x - nearestX;
      const dy = this.ball.y - nearestY;
      if (dx * dx + dy * dy > BALL_RADIUS * BALL_RADIUS) continue;

      const speedBefore = Math.hypot(this.ball.vx, this.ball.vy);
      const previousState = brick.state;
      const incoming = { x: this.ball.vx, y: this.ball.vy };
      this.metrics.brickHits += 1;
      let pierced = false;

      if (previousState === "dry" && this.isBleedActive) {
        pierced = true;
        this.breakBrick(brick, true);
      } else if (previousState === "dry") {
        this.wetCluster(brick.row, brick.col);
        this.score += 30;
        this.dryHitsSinceBreak += 1;
        if (this.dryHitsSinceBreak >= 3 && this.flow !== 1) {
          this.flow = 1;
          this.events.push({ type: "flow-reset" });
        }
      } else {
        this.breakBrick(brick, false);
        const slowed = Math.max(255, speedBefore * 0.94);
        const scale = slowed / Math.max(1, speedBefore);
        this.ball.vx *= scale;
        this.ball.vy *= scale;
      }

      if (!pierced) this.reflectFromBrick(brick);
      else {
        const length = Math.max(1, Math.hypot(incoming.x, incoming.y));
        this.ball.x += incoming.x / length * 3;
        this.ball.y += incoming.y / length * 3;
      }

      this.events.push({
        type: pierced ? "bleed-break" : previousState === "dry" ? "wet" : "break",
        x: nearestX,
        y: nearestY,
        nx: incoming.x / Math.max(1, Math.hypot(incoming.x, incoming.y)),
        ny: incoming.y / Math.max(1, Math.hypot(incoming.x, incoming.y)),
        row: brick.row,
        col: brick.col,
        flow: this.flow,
      });
      this.brickCooldown = 0.035;
      return;
    }
  }

  reflectFromBrick(brick) {
    const overlapX = Math.min(
      Math.abs(this.ball.x + BALL_RADIUS - brick.x),
      Math.abs(brick.x + brick.width - (this.ball.x - BALL_RADIUS)),
    );
    const overlapY = Math.min(
      Math.abs(this.ball.y + BALL_RADIUS - brick.y),
      Math.abs(brick.y + brick.height - (this.ball.y - BALL_RADIUS)),
    );
    if (overlapX < overlapY) {
      this.ball.x = this.ball.x < brick.x + brick.width / 2
        ? brick.x - BALL_RADIUS
        : brick.x + brick.width + BALL_RADIUS;
      this.ball.vx *= -1;
    } else {
      this.ball.y = this.ball.y < brick.y + brick.height / 2
        ? brick.y - BALL_RADIUS
        : brick.y + brick.height + BALL_RADIUS;
      this.ball.vy *= -1;
    }
  }

  breakBrick(brick, bleedBreak) {
    brick.state = "broken";
    this.metrics.broken += 1;
    this.metrics.wetHits += bleedBreak ? 0 : 1;
    if (bleedBreak) this.metrics.bleedBreaks += 1;

    const previousFlow = this.flow;
    this.flow = this.elapsed - this.lastBreakAt <= FLOW_WINDOW
      ? Math.min(4, this.flow + 1)
      : 1;
    this.maxFlow = Math.max(this.maxFlow, this.flow);
    this.lastBreakAt = this.elapsed;
    this.dryHitsSinceBreak = 0;
    this.score += (bleedBreak ? 110 : 140) * this.flow;
    this.wetNeighbors(brick.row, brick.col);
    this.pressure = Math.min(100, this.pressure + 34);

    if (this.flow > previousFlow) {
      this.events.push({ type: "flow", level: this.flow });
    }
    if (this.pressure >= 100) {
      this.pressure = 0;
      this.bleedReturns = 3;
      this.bleedFlight = true;
      this.metrics.bleeds += 1;
      this.events.push({ type: "bleed", returns: 3 });
    }
  }

  wetCluster(row, col) {
    this.setWet(row, col);
    this.wetNeighbors(row, col);
  }

  wetNeighbors(row, col) {
    this.setWet(row - 1, col);
    this.setWet(row + 1, col);
    this.setWet(row, col - 1);
    this.setWet(row, col + 1);
  }

  setWet(row, col) {
    const brick = this.bricks.find((candidate) => candidate.row === row && candidate.col === col);
    if (brick && brick.state === "dry") brick.state = "wet";
  }

  loseBall() {
    this.metrics.ballsLost += 1;
    this.lives -= 1;
    this.pressure = Math.max(0, this.pressure - 35);
    this.flow = 1;
    this.bleedReturns = 0;
    this.bleedFlight = false;
    this.events.push({ type: "lost", lives: this.lives });
    if (this.lives <= 0) {
      this.finish("failed");
      return;
    }
    this.phase = "serve";
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.x = this.paddleX;
    this.ball.y = PADDLE_Y - 14;
  }

  emitCountdownTicks() {
    const second = Math.ceil(this.timeLeft);
    if (second <= 10 && second >= 1 && second < this.lastTickSecond) {
      this.lastTickSecond = second;
      this.events.push({ type: "tick", second });
    }
  }

  finish(reason) {
    if (this.phase === "won" || this.phase === "failed" || this.phase === "time") return;
    this.phase = reason;
    this.events.push({ type: "finish", reason });
  }

  consumeEvents() {
    const events = this.events;
    this.events = [];
    return events;
  }

  get timeLeft() {
    return Math.max(0, ROUND_SECONDS - this.elapsed);
  }

  get wetCount() {
    return this.bricks.filter((brick) => brick.state === "wet").length;
  }

  get isBleedActive() {
    return this.bleedFlight || this.bleedReturns > 0;
  }

  get bleedDisplay() {
    return this.isBleedActive ? Math.max(1, this.bleedReturns) : 0;
  }
}
