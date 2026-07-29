import { FIELD_W, ROUND_SECONDS } from "./engine.js";

const BLACK = "#11110f";
const DEEP = "#080807";
const PAPER = "#e9e1d2";
const PAPER_DARK = "#b9b1a3";
const LOCATOR = "#d8d0c2";
const RED = "#e23b2f";
const WHITE = "#fff8ea";

const hash = (value) => {
  const x = Math.sin(value * 91.173) * 43758.5453;
  return x - Math.floor(x);
};

export class InkbreakRenderer {
  constructor(canvas, engine, { reduced = false } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.engine = engine;
    this.reduced = reduced;
    this.compact = matchMedia("(max-width: 340px), (max-height: 620px)").matches;
    this.maxParticles = this.compact || reduced ? 130 : 260;
    this.maxTrail = this.compact || reduced ? 7 : 14;
    this.dpr = Math.min(devicePixelRatio || 1, this.compact || reduced ? 1.15 : 1.5);
    this.particles = [];
    this.rays = [];
    this.trails = new Map();
    this.lastBalls = new Map();
    this.pendingBursts = [];
    this.stagePulse = 0;
    this.prismChargePulse = 0;
    this.resize();
  }

  resize() {
    this.canvas.width = Math.round(FIELD_W * this.dpr);
    this.canvas.height = Math.round(this.engine.fieldHeight * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  reset() {
    this.particles.length = 0;
    this.rays.length = 0;
    this.trails.clear();
    this.lastBalls.clear();
    this.pendingBursts.length = 0;
    this.stagePulse = 0;
    this.prismChargePulse = 0;
  }

  process(events) {
    for (const event of events) {
      if (event.type === "crack") {
        this.spawnRays(event, this.reduced ? 6 : 12);
        this.spawnShards(event, this.reduced ? 4 : 8, "crack");
      }
      if (event.type === "chain") {
        for (const node of event.nodes) {
          this.pendingBursts.push({
            delay: this.reduced ? 0 : node.delay * (24 / 28),
            event: { ...event, x: node.x, y: node.y },
            count: event.count >= 4 ? 8 : 5,
          });
        }
      }
      if (event.type === "paddle") {
        this.spawnShards({ ...event, nx: event.offset, ny: -1 }, this.reduced ? 2 : 4, "contact");
      }
      if (event.type === "tier") this.stagePulse = 0.36;
      if (event.type === "prism-charge") this.prismChargePulse = 0.7;
      if (event.type === "prism") {
        this.spawnRays({ ...event, nx: 0, ny: -1 }, this.reduced ? 9 : 18);
        this.spawnShards({ ...event, nx: 0, ny: -1 }, this.reduced ? 7 : 14, "prism");
      }
      if (event.type === "ball-out") {
        this.spawnShards({ ...event, nx: 0, ny: 1 }, this.reduced ? 5 : 10, "out");
      }
      if (event.type === "lost") {
        this.spawnRays({
          x: this.engine.paddleX,
          y: this.engine.fieldHeight - 5,
          nx: 0,
          ny: 1,
        }, 10);
      }
    }
  }

  spawnRays(event, count) {
    const available = Math.max(0, this.maxParticles - this.rays.length - this.particles.length);
    const total = Math.min(count, available);
    const incoming = Math.atan2(event.ny || -1, event.nx || 0);
    for (let index = 0; index < total; index += 1) {
      const angle = incoming + Math.PI + (hash(index * 17 + event.x + event.y) - 0.5) * 2.35;
      this.rays.push({
        x: event.x,
        y: event.y,
        angle,
        length: 9 + hash(index * 31 + event.x) * 20,
        width: 1 + hash(index * 7 + event.y) * 2.2,
        life: 0.12 + hash(index * 3) * 0.07,
        max: 0.19,
        color: index % 3 === 0 ? BLACK : RED,
      });
    }
  }

  spawnShards(event, count, kind = "chain") {
    const available = Math.max(0, this.maxParticles - this.rays.length - this.particles.length);
    const total = Math.min(count, available);
    const base = Math.atan2(event.ny || -1, event.nx || 0) + Math.PI;
    for (let index = 0; index < total; index += 1) {
      const angle = base + (hash(index * 29 + event.x * 0.4 + event.y) - 0.5) * 1.85;
      const speed = (kind === "chain" || kind === "prism" ? 112 : 72)
        * (0.55 + hash(index * 11 + event.y) * 0.75);
      this.particles.push({
        x: event.x,
        y: event.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: kind === "chain" || kind === "prism" ? 0.42 : 0.28,
        max: kind === "chain" || kind === "prism" ? 0.42 : 0.28,
        length: 5 + hash(index * 7 + event.x) * 11,
        width: 1.2 + hash(index * 13 + event.y) * 2.4,
        rotation: angle,
        spin: (hash(index * 5 + event.x) - 0.5) * 9,
        kind,
        color: index % 4 === 0 ? PAPER : index % 2 === 0 ? BLACK : RED,
      });
    }
  }

  update(delta) {
    const liveIds = new Set();
    for (const ball of this.engine.balls) {
      liveIds.add(ball.id);
      const previous = this.lastBalls.get(ball.id);
      if (!previous || Math.hypot(ball.x - previous.x, ball.y - previous.y) > 3) {
        const trail = this.trails.get(ball.id) || [];
        trail.push({ x: ball.x, y: ball.y, life: this.engine.isPrismActive ? 0.28 : 0.1 });
        const limit = this.engine.isPrismActive ? this.maxTrail : Math.min(5, this.maxTrail);
        if (trail.length > limit) trail.splice(0, trail.length - limit);
        this.trails.set(ball.id, trail);
        this.lastBalls.set(ball.id, { x: ball.x, y: ball.y });
      }
    }

    for (const [id, trail] of this.trails) {
      for (const point of trail) point.life -= delta;
      const alive = trail.filter((point) => point.life > 0);
      if (alive.length || liveIds.has(id)) this.trails.set(id, alive);
      else this.trails.delete(id);
    }

    for (const pending of this.pendingBursts) {
      pending.delay -= delta;
      if (pending.delay <= 0 && !pending.done) {
        pending.done = true;
        this.spawnShards(pending.event, this.reduced ? 3 : pending.count, "chain");
        this.spawnRays(pending.event, this.reduced ? 4 : 8);
      }
    }
    this.pendingBursts = this.pendingBursts.filter((pending) => !pending.done);

    for (const ray of this.rays) ray.life -= delta;
    this.rays = this.rays.filter((ray) => ray.life > 0);
    for (const particle of this.particles) {
      particle.life -= delta;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vx *= Math.exp(-3.6 * delta);
      particle.vy = particle.vy * Math.exp(-3.2 * delta) + 20 * delta;
      particle.rotation += particle.spin * delta;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
    this.stagePulse = Math.max(0, this.stagePulse - delta);
    this.prismChargePulse = Math.max(0, this.prismChargePulse - delta);
  }

  draw() {
    const ctx = this.ctx;
    const height = this.engine.fieldHeight;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, FIELD_W, height);
    this.drawComposition(ctx);
    this.drawGrid(ctx);
    this.drawConnections(ctx);
    this.drawBricks(ctx);
    this.drawTime(ctx);
    this.drawTrails(ctx);
    this.drawRays(ctx);
    this.drawPaddle(ctx);
    this.drawBalls(ctx);
    this.drawParticles(ctx);
    this.drawServeGuide(ctx);
  }

  drawComposition(ctx) {
    const height = this.engine.fieldHeight;
    ctx.fillStyle = PAPER_DARK;
    ctx.fillRect(0, 0, 48, height);
    ctx.fillStyle = RED;
    ctx.fillRect(43, 0, 5, height);
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.moveTo(48, 0);
    ctx.lineTo(105, 0);
    ctx.lineTo(48, 112);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(24, height * 0.58);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = BLACK;
    ctx.font = "900 14px Arial Narrow, Arial";
    ctx.textAlign = "center";
    ctx.fillText(`BREAK / ${String(this.engine.metrics.broken).padStart(2, "0")}`, 0, 0);
    ctx.restore();

    ctx.fillStyle = BLACK;
    ctx.font = "900 10px Arial Narrow, Arial";
    ctx.fillText("SIGNAL // 02", 116, 28);

    if (this.stagePulse > 0 && Math.floor(this.stagePulse * 30) % 2 === 0) {
      ctx.fillStyle = RED;
      ctx.fillRect(48, 0, FIELD_W - 48, 8);
      ctx.fillRect(FIELD_W - 7, 0, 7, height);
    }
  }

  drawGrid(ctx) {
    const gridBottom = this.engine.fieldHeight - 52;
    ctx.strokeStyle = LOCATOR;
    ctx.lineWidth = 0.6;
    for (let x = 58; x <= FIELD_W; x += 39) {
      ctx.beginPath();
      ctx.moveTo(x, 54);
      ctx.lineTo(x, gridBottom);
      ctx.stroke();
    }
    for (let y = 54; y <= gridBottom; y += 30) {
      ctx.beginPath();
      ctx.moveTo(48, y);
      ctx.lineTo(FIELD_W, y);
      ctx.stroke();
    }
  }

  drawTime(ctx) {
    const progress = this.engine.timeLeft / ROUND_SECONDS;
    ctx.fillStyle = BLACK;
    ctx.fillRect(58, 40, FIELD_W - 72, 3);
    ctx.fillStyle = this.engine.timeLeft <= 10 ? RED : PAPER_DARK;
    ctx.fillRect(58, 40, (FIELD_W - 72) * progress, 3);
  }

  drawConnections(ctx) {
    const cracked = this.engine.bricks.filter((brick) => brick.state === "cracked");
    const ids = new Set(cracked.map((brick) => brick.id));
    ctx.strokeStyle = RED;
    ctx.lineWidth = 2;
    for (const brick of cracked) {
      for (const neighbor of this.engine.neighbors(brick)) {
        if (!ids.has(neighbor.id) || neighbor.id < brick.id) continue;
        const ax = brick.x + brick.width / 2;
        const ay = brick.y + brick.height / 2;
        const bx = neighbor.x + neighbor.width / 2;
        const by = neighbor.y + neighbor.height / 2;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo((ax + bx) / 2 + (hash(brick.id * 7) - 0.5) * 4, (ay + by) / 2);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }
  }

  drawBricks(ctx) {
    for (const brick of this.engine.bricks) {
      if (brick.state === "broken") {
        ctx.strokeStyle = LOCATOR;
        ctx.lineWidth = 1;
        ctx.strokeRect(brick.x + 0.5, brick.y + 0.5, brick.width - 1, brick.height - 1);
        continue;
      }
      ctx.fillStyle = brick.state === "cracked" ? RED : BLACK;
      ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
      if (brick.state === "cracked") this.drawCrack(ctx, brick);
    }
  }

  drawCrack(ctx, brick) {
    const y = brick.y + brick.height / 2;
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(brick.x + 3, y + 4);
    ctx.lineTo(brick.x + 10, y - 4);
    ctx.lineTo(brick.x + 17, y + 3);
    ctx.lineTo(brick.x + 25, y - 5);
    ctx.lineTo(brick.x + brick.width - 3, y + 2);
    ctx.stroke();
  }

  drawTrails(ctx) {
    const ids = this.engine.balls.map((ball) => ball.id);
    const minId = ids.length ? Math.min(...ids) : -1;
    ctx.lineCap = "square";
    for (const [id, trail] of this.trails) {
      if (trail.length < 2) continue;
      const color = this.engine.isPrismActive && id !== minId ? RED : BLACK;
      for (let index = 1; index < trail.length; index += 1) {
        const a = trail[index - 1];
        const b = trail[index];
        ctx.strokeStyle = color;
        ctx.lineWidth = this.engine.isPrismActive ? 1 + index / trail.length * 2.4 : 1.2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }

  drawRays(ctx) {
    for (const ray of this.rays) {
      const progress = Math.max(0, ray.life / ray.max);
      ctx.save();
      ctx.translate(ray.x, ray.y);
      ctx.rotate(ray.angle);
      ctx.fillStyle = ray.color;
      ctx.fillRect(3, -ray.width / 2, ray.length * progress, ray.width);
      ctx.restore();
    }
  }

  drawPaddle(ctx) {
    const paddleTop = this.engine.paddleY - 6;
    ctx.save();
    ctx.translate(this.engine.paddleX, 0);
    ctx.fillStyle = BLACK;
    ctx.fillRect(-42, paddleTop, 84, 12);
    const charged = this.engine.prismCharged;
    ctx.fillStyle = RED;
    ctx.fillRect(charged ? -6 : -3, paddleTop - 4, charged ? 12 : 6, 20);
    if (charged && this.prismChargePulse > 0 && Math.floor(this.prismChargePulse * 20) % 2 === 0) {
      ctx.strokeStyle = RED;
      ctx.lineWidth = 2;
      ctx.strokeRect(-48, paddleTop - 6, 96, 24);
    }
    ctx.restore();
  }

  drawBalls(ctx) {
    const ids = this.engine.balls.map((ball) => ball.id);
    const minId = ids.length ? Math.min(...ids) : -1;
    for (const ball of this.engine.balls) {
      ctx.fillStyle = this.engine.isPrismActive && ball.id !== minId ? RED : BLACK;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawParticles(ctx) {
    for (const particle of this.particles) {
      const progress = Math.max(0, particle.life / particle.max);
      const scale = progress < 0.24 ? progress / 0.24 : 1;
      ctx.save();
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);
      ctx.scale(scale, scale);
      ctx.fillStyle = particle.color;
      if (particle.kind === "contact") {
        ctx.fillRect(-particle.length / 2, -particle.width / 2, particle.length, particle.width);
      } else {
        ctx.beginPath();
        ctx.moveTo(-particle.length * 0.55, -particle.width);
        ctx.lineTo(particle.length * 0.55, 0);
        ctx.lineTo(-particle.length * 0.3, particle.width);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawServeGuide(ctx) {
    if (this.engine.phase !== "ready" && this.engine.phase !== "serve") return;
    const ball = this.engine.ball;
    const direction = this.engine.metrics.ballsLost % 2 === 0 ? 1 : -1;
    ctx.strokeStyle = RED;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y - 7);
    ctx.lineTo(ball.x + direction * 36, ball.y - 72);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  get particleCount() {
    return this.particles.length + this.rays.length;
  }
}
