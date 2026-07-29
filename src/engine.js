export const FIELD_W = 360;
export const FIELD_H = 520;
export const ROUND_SECONDS = 60;

const FIXED_STEP = 1 / 120;
const BALL_RADIUS = 6;
const PADDLE_WIDTH = 84;
const START_SPEED = 296;
const MAX_SPEED = 420;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const TIER_CONFIG = [
  { id: "etch", min: 0, seed: 1, cap: 4, prism: 4 },
  { id: "resonance", min: 12, seed: 2, cap: 6, prism: 4 },
  { id: "critical", min: 28, seed: 3, cap: 8, prism: 3 },
];

export class InkbreakEngine {
  constructor({ fieldHeight = FIELD_H } = {}) {
    this.fieldHeight = clamp(Math.round(fieldHeight), FIELD_H, 700);
    this.paddleY = this.fieldHeight - 34;
    this.speedScale = this.fieldHeight / FIELD_H;
    this.reset();
  }

  reset() {
    this.phase = "ready";
    this.elapsed = 0;
    this.accumulator = 0;
    this.lives = 3;
    this.score = 0;
    this.paddleX = FIELD_W / 2;
    this.nextBallId = 1;
    this.balls = [this.makeBall(0)];
    this.bricks = this.createBricks();
    this.prismCharged = false;
    this.prismTimer = 0;
    this.lastTickSecond = ROUND_SECONDS;
    this.events = [];
    this.metrics = {
      paddleHits: 0,
      brickHits: 0,
      cracked: 0,
      broken: 0,
      ballsLost: 0,
      prisms: 0,
      maxChain: 0,
      maxTier: "etch",
    };
  }

  makeBall(id, overrides = {}) {
    return {
      id,
      x: FIELD_W / 2,
      y: this.paddleY - 14,
      vx: 0,
      vy: 0,
      brickCooldown: 0,
      paddleCooldown: 0,
      ...overrides,
    };
  }

  createBricks() {
    const bricks = [];
    const width = 33;
    const height = 18;
    const gapX = 3;
    const gapY = 6;
    const startX = 58;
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
          state: "intact",
          impactX: 0.5,
          impactY: 0.5,
        });
      }
    }
    return bricks;
  }

  setPaddle(x) {
    this.paddleX = clamp(x, PADDLE_WIDTH / 2 + 4, FIELD_W - PADDLE_WIDTH / 2 - 4);
    if (this.phase === "ready" || this.phase === "serve") {
      const ball = this.balls[0];
      ball.x = this.paddleX;
      ball.y = this.paddleY - 14;
    }
  }

  pointerDown(x) {
    this.setPaddle(x);
    if (this.phase === "ready" || this.phase === "serve") this.launch();
  }

  launch() {
    if (this.phase !== "ready" && this.phase !== "serve") return;
    const ball = this.balls[0];
    const direction = this.metrics.ballsLost % 2 === 0 ? 1 : -1;
    const startSpeed = START_SPEED * this.speedScale;
    ball.vx = 142 * this.speedScale * direction;
    ball.vy = -Math.sqrt(startSpeed ** 2 - ball.vx ** 2);
    this.phase = "playing";
    this.events.push({ type: "launch", x: ball.x, y: ball.y });
  }

  advance(delta) {
    const safeDelta = Math.min(delta, 0.05);
    if (this.phase === "serve") {
      this.elapsed = Math.min(ROUND_SECONDS, this.elapsed + safeDelta);
      this.emitCountdownTicks();
      if (this.elapsed >= ROUND_SECONDS - 1e-6) this.finish("time");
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
    if (this.prismTimer > 0) {
      this.prismTimer = Math.max(0, this.prismTimer - dt);
      if (this.prismTimer === 0 && this.balls.length > 1) {
        this.balls = [this.balls.slice().sort((a, b) => a.id - b.id)[0]];
        this.events.push({ type: "prism-end" });
      }
    }

    const activeBalls = [...this.balls];
    for (const ball of activeBalls) {
      if (!this.balls.includes(ball)) continue;
      ball.brickCooldown = Math.max(0, ball.brickCooldown - dt);
      ball.paddleCooldown = Math.max(0, ball.paddleCooldown - dt);
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      this.resolveWalls(ball);
      this.resolvePaddle(ball);
      this.resolveBrick(ball);
    }

    const lost = this.balls.filter((ball) => ball.y > this.fieldHeight + BALL_RADIUS);
    if (lost.length) {
      for (const ball of lost) {
        this.events.push({
          type: "ball-out",
          id: ball.id,
          x: ball.x,
          y: this.fieldHeight - 3,
        });
      }
      this.balls = this.balls.filter((ball) => ball.y <= this.fieldHeight + BALL_RADIUS);
      if (this.balls.length === 0) this.loseLife();
    }

    if (this.bricks.every((brick) => brick.state === "broken")) this.finish("won");
    if (this.elapsed >= ROUND_SECONDS - 1e-6 && this.phase === "playing") {
      this.elapsed = ROUND_SECONDS;
      this.finish("time");
    }
    this.emitCountdownTicks();
  }

  resolveWalls(ball) {
    if (ball.x <= BALL_RADIUS && ball.vx < 0) {
      ball.x = BALL_RADIUS;
      ball.vx *= -1;
      this.events.push({ type: "wall", x: ball.x, y: ball.y });
    } else if (ball.x >= FIELD_W - BALL_RADIUS && ball.vx > 0) {
      ball.x = FIELD_W - BALL_RADIUS;
      ball.vx *= -1;
      this.events.push({ type: "wall", x: ball.x, y: ball.y });
    }
    if (ball.y <= BALL_RADIUS && ball.vy < 0) {
      ball.y = BALL_RADIUS;
      ball.vy *= -1;
      this.events.push({ type: "wall", x: ball.x, y: ball.y });
    }
  }

  resolvePaddle(ball) {
    if (ball.vy <= 0 || ball.paddleCooldown > 0) return;
    const left = this.paddleX - PADDLE_WIDTH / 2;
    const right = this.paddleX + PADDLE_WIDTH / 2;
    if (
      ball.x + BALL_RADIUS < left
      || ball.x - BALL_RADIUS > right
      || ball.y + BALL_RADIUS < this.paddleY - 6
      || ball.y - BALL_RADIUS > this.paddleY + 6
    ) return;

    ball.y = this.paddleY - 6 - BALL_RADIUS;
    const offset = clamp((ball.x - this.paddleX) / (PADDLE_WIDTH / 2), -1, 1);
    const speed = Math.min(
      MAX_SPEED * this.speedScale,
      Math.hypot(ball.vx, ball.vy) * 1.022,
    );
    const angle = offset * (68 * Math.PI / 180);
    ball.vx = Math.sin(angle) * speed;
    ball.vy = -Math.cos(angle) * speed;
    ball.paddleCooldown = 0.05;
    this.metrics.paddleHits += 1;
    this.events.push({ type: "paddle", x: ball.x, y: this.paddleY, offset });

    if (this.prismCharged && this.balls.length === 1) {
      this.releasePrism(ball, speed, angle);
    }
  }

  releasePrism(ball, speed, angle) {
    const spread = 18 * Math.PI / 180;
    const firstAngle = clamp(angle - spread, -1.25, 1.25);
    const secondAngle = clamp(angle + spread, -1.25, 1.25);
    ball.vx = Math.sin(firstAngle) * speed;
    ball.vy = -Math.cos(firstAngle) * speed;
    const extra = this.makeBall(this.nextBallId++, {
      x: ball.x,
      y: ball.y,
      vx: Math.sin(secondAngle) * speed,
      vy: -Math.cos(secondAngle) * speed,
      paddleCooldown: 0.05,
    });
    this.balls.push(extra);
    this.prismCharged = false;
    this.prismTimer = 8;
    this.metrics.prisms += 1;
    this.events.push({ type: "prism", x: ball.x, y: ball.y, seconds: 8 });
  }

  resolveBrick(ball) {
    if (ball.brickCooldown > 0) return;
    for (const brick of this.bricks) {
      if (brick.state === "broken") continue;
      const nearestX = clamp(ball.x, brick.x, brick.x + brick.width);
      const nearestY = clamp(ball.y, brick.y, brick.y + brick.height);
      const dx = ball.x - nearestX;
      const dy = ball.y - nearestY;
      if (dx * dx + dy * dy > BALL_RADIUS * BALL_RADIUS) continue;

      const previousState = brick.state;
      const incoming = { x: ball.vx, y: ball.vy };
      const incomingLength = Math.max(1, Math.hypot(incoming.x, incoming.y));
      const tierBefore = this.tier.id;
      this.metrics.brickHits += 1;

      if (previousState === "intact") {
        const cracked = this.seedCracks(brick, nearestX, nearestY, incoming);
        this.score += 25;
        this.events.push({
          type: "crack",
          x: nearestX,
          y: nearestY,
          nx: incoming.x / incomingLength,
          ny: incoming.y / incomingLength,
          bricks: cracked.map((item) => item.id),
        });
      } else {
        const chain = this.breakNetwork(brick);
        this.events.push({
          type: "chain",
          x: nearestX,
          y: nearestY,
          nx: incoming.x / incomingLength,
          ny: incoming.y / incomingLength,
          count: chain.length,
          nodes: chain.map((item, index) => ({
            id: item.id,
            x: item.x + item.width / 2,
            y: item.y + item.height / 2,
            delay: index * 0.028,
          })),
        });
      }

      this.reflectFromBrick(ball, brick);
      ball.brickCooldown = 0.035;

      if (this.tier.id !== tierBefore) {
        this.metrics.maxTier = this.tier.id;
        this.events.push({ type: "tier", tier: this.tier.id });
      }
      return;
    }
  }

  seedCracks(origin, impactX, impactY, incoming) {
    const changed = [];
    this.crack(origin, impactX, impactY, changed);
    const candidates = this.neighbors(origin)
      .filter((brick) => brick.state === "intact")
      .sort((a, b) => {
        const perpendicular = Math.abs(incoming.x) > Math.abs(incoming.y)
          ? Math.abs(a.row - origin.row) - Math.abs(b.row - origin.row)
          : Math.abs(a.col - origin.col) - Math.abs(b.col - origin.col);
        return perpendicular || ((a.id + origin.id) % 7) - ((b.id + origin.id) % 7);
      });
    for (const neighbor of candidates.slice(0, this.tier.seed)) {
      this.crack(
        neighbor,
        neighbor.x + neighbor.width / 2,
        neighbor.y + neighbor.height / 2,
        changed,
      );
    }
    return changed;
  }

  crack(brick, impactX, impactY, changed) {
    if (!brick || brick.state !== "intact") return;
    brick.state = "cracked";
    brick.impactX = clamp((impactX - brick.x) / brick.width, 0.12, 0.88);
    brick.impactY = clamp((impactY - brick.y) / brick.height, 0.16, 0.84);
    this.metrics.cracked += 1;
    changed.push(brick);
  }

  breakNetwork(origin) {
    const queue = [origin];
    const visited = new Set();
    const connected = [];
    while (queue.length && connected.length < this.tier.cap) {
      const brick = queue.shift();
      if (!brick || visited.has(brick.id) || brick.state !== "cracked") continue;
      visited.add(brick.id);
      connected.push(brick);
      for (const neighbor of this.neighbors(brick)) queue.push(neighbor);
    }

    for (const brick of connected) brick.state = "broken";
    const count = connected.length;
    const multiplier = Math.min(4, 1 + Math.floor((count - 1) / 2));
    this.metrics.broken += count;
    this.metrics.maxChain = Math.max(this.metrics.maxChain, count);
    this.score += 120 * count * multiplier;

    if (count >= this.tier.prism && !this.prismCharged && this.prismTimer <= 0) {
      this.prismCharged = true;
      this.events.push({ type: "prism-charge", count });
    }
    return connected;
  }

  neighbors(brick) {
    return [
      this.at(brick.row - 1, brick.col),
      this.at(brick.row + 1, brick.col),
      this.at(brick.row, brick.col - 1),
      this.at(brick.row, brick.col + 1),
    ].filter(Boolean);
  }

  at(row, col) {
    if (row < 0 || row >= 6 || col < 0 || col >= 8) return null;
    return this.bricks[row * 8 + col];
  }

  reflectFromBrick(ball, brick) {
    const overlapX = Math.min(
      Math.abs(ball.x + BALL_RADIUS - brick.x),
      Math.abs(brick.x + brick.width - (ball.x - BALL_RADIUS)),
    );
    const overlapY = Math.min(
      Math.abs(ball.y + BALL_RADIUS - brick.y),
      Math.abs(brick.y + brick.height - (ball.y - BALL_RADIUS)),
    );
    if (overlapX < overlapY) {
      ball.x = ball.x < brick.x + brick.width / 2
        ? brick.x - BALL_RADIUS
        : brick.x + brick.width + BALL_RADIUS;
      ball.vx *= -1;
    } else {
      ball.y = ball.y < brick.y + brick.height / 2
        ? brick.y - BALL_RADIUS
        : brick.y + brick.height + BALL_RADIUS;
      ball.vy *= -1;
    }
  }

  loseLife() {
    this.metrics.ballsLost += 1;
    this.lives -= 1;
    this.prismCharged = false;
    this.prismTimer = 0;
    this.events.push({ type: "lost", lives: this.lives });
    if (this.lives <= 0) {
      this.finish("failed");
      return;
    }
    this.phase = "serve";
    this.balls = [this.makeBall(this.nextBallId++, { x: this.paddleX })];
  }

  emitCountdownTicks() {
    const second = Math.ceil(this.timeLeft);
    if (second <= 10 && second >= 1 && second < this.lastTickSecond) {
      this.lastTickSecond = second;
      this.events.push({ type: "tick", second });
    }
  }

  finish(reason) {
    if (["won", "failed", "time"].includes(this.phase)) return;
    this.phase = reason;
    this.events.push({ type: "finish", reason });
  }

  consumeEvents() {
    const events = this.events;
    this.events = [];
    return events;
  }

  get ball() {
    return this.balls[0];
  }

  get timeLeft() {
    return Math.max(0, ROUND_SECONDS - this.elapsed);
  }

  get tier() {
    const broken = this.metrics.broken;
    return [...TIER_CONFIG].reverse().find((tier) => broken >= tier.min) || TIER_CONFIG[0];
  }

  get crackedCount() {
    return this.bricks.filter((brick) => brick.state === "cracked").length;
  }

  get isPrismActive() {
    return this.prismTimer > 0 && this.balls.length > 1;
  }
}
