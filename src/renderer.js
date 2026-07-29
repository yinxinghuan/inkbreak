import { FIELD_H, FIELD_W } from "./engine.js";

const PAPER = "#f1eee5";
const CHARCOAL = "#151918";
const MUTED = "#a7a297";
const INK = "#163c52";
const INK_EDGE = "#2d6570";
const GOLD = "#b8892e";
const DANGER = "#a44639";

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
    this.maxParticles = this.compact || reduced ? 150 : 260;
    this.maxTrail = this.compact || reduced ? 10 : 26;
    this.dpr = Math.min(devicePixelRatio || 1, this.compact || reduced ? 1.15 : 1.5);
    this.particles = [];
    this.pulses = [];
    this.trail = [];
    this.lastBall = null;
    this.paperDots = Array.from({ length: 280 }, (_, index) => ({
      x: hash(index * 3 + 1) * FIELD_W,
      y: hash(index * 3 + 2) * FIELD_H,
      a: 0.025 + hash(index * 3 + 3) * 0.045,
      l: 1 + hash(index * 7) * 4,
    }));
    this.resize();
  }

  resize() {
    this.canvas.width = Math.round(FIELD_W * this.dpr);
    this.canvas.height = Math.round(FIELD_H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  reset() {
    this.particles.length = 0;
    this.pulses.length = 0;
    this.trail.length = 0;
    this.lastBall = null;
  }

  process(events) {
    for (const event of events) {
      if (event.type === "wet") {
        this.pulses.push({ x: event.x, y: event.y, life: 0.36, max: 0.36, color: INK_EDGE });
        this.spawn(event, this.reduced ? 6 : 12, "fiber");
      }
      if (event.type === "break") {
        this.pulses.push({ x: event.x, y: event.y, life: 0.28, max: 0.28, color: INK });
        this.spawn(event, this.reduced ? 14 : 28, "break");
      }
      if (event.type === "bleed-break") {
        this.pulses.push({ x: event.x, y: event.y, life: 0.42, max: 0.42, color: GOLD });
        this.spawn(event, this.reduced ? 22 : 44, "bleed");
      }
      if (event.type === "paddle") {
        this.spawn({ ...event, nx: event.offset, ny: -1 }, this.reduced ? 3 : 7, "paper");
      }
      if (event.type === "lost") {
        this.spawn({ x: this.engine.ball.x, y: FIELD_H - 4, nx: 0, ny: 1 }, this.reduced ? 12 : 24, "danger");
      }
    }
  }

  spawn(event, count, kind) {
    const available = Math.max(0, this.maxParticles - this.particles.length);
    const total = Math.min(count, available);
    for (let index = 0; index < total; index += 1) {
      const spread = (hash(index * 31 + event.x * 0.17 + event.y) - 0.5) * 2.2;
      const base = Math.atan2(event.ny || -1, event.nx || 0) + Math.PI;
      const angle = base + spread;
      const speed = (kind === "bleed" ? 105 : kind === "break" ? 76 : 48)
        * (0.45 + hash(index * 13 + event.y) * 0.8);
      this.particles.push({
        x: event.x,
        y: event.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: kind === "fiber" ? 0.48 : 0.62,
        max: kind === "fiber" ? 0.48 : 0.62,
        size: kind === "fiber" ? 0.7 : 1 + hash(index + event.x) * 1.7,
        kind,
        spin: (hash(index * 5 + event.x) - 0.5) * 7,
        rotation: hash(index * 17) * Math.PI,
      });
    }
  }

  update(delta) {
    const ball = this.engine.ball;
    if (this.engine.phase === "playing") {
      const moved = !this.lastBall || Math.hypot(ball.x - this.lastBall.x, ball.y - this.lastBall.y) > 2.6;
      if (moved) {
        this.trail.push({ x: ball.x, y: ball.y, life: this.engine.isBleedActive ? 0.48 : 0.18 });
        const limit = this.engine.isBleedActive ? this.maxTrail : Math.min(10, this.maxTrail);
        if (this.trail.length > limit) this.trail.splice(0, this.trail.length - limit);
        this.lastBall = { x: ball.x, y: ball.y };
      }
    }
    for (const item of this.trail) item.life -= delta;
    this.trail = this.trail.filter((item) => item.life > 0);
    for (const pulse of this.pulses) pulse.life -= delta;
    this.pulses = this.pulses.filter((pulse) => pulse.life > 0);
    for (const particle of this.particles) {
      particle.life -= delta;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vx *= Math.exp(-2.4 * delta);
      particle.vy = particle.vy * Math.exp(-2.1 * delta) + 14 * delta;
      particle.rotation += particle.spin * delta;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
  }

  draw() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, FIELD_W, FIELD_H);
    this.drawPaper(ctx);
    this.drawRails(ctx);
    this.drawBricks(ctx);
    this.drawPulses(ctx);
    this.drawTrail(ctx);
    this.drawPaddle(ctx);
    this.drawBall(ctx);
    this.drawParticles(ctx);
    this.drawServeGuide(ctx);
  }

  drawPaper(ctx) {
    ctx.strokeStyle = "rgba(21,25,24,.055)";
    ctx.lineWidth = 0.6;
    for (const dot of this.paperDots) {
      ctx.globalAlpha = dot.a;
      ctx.beginPath();
      ctx.moveTo(dot.x, dot.y);
      ctx.lineTo(dot.x + dot.l, dot.y + hash(dot.x + dot.y) * 1.4 - 0.7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawRails(ctx) {
    ctx.strokeStyle = "rgba(21,25,24,.12)";
    ctx.lineWidth = 1;
    ctx.setLineDash([1, 7]);
    ctx.beginPath();
    ctx.moveTo(8, 54);
    ctx.lineTo(8, 464);
    ctx.moveTo(FIELD_W - 8, 54);
    ctx.lineTo(FIELD_W - 8, 464);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawBricks(ctx) {
    for (const brick of this.engine.bricks) {
      if (brick.state === "broken") continue;
      ctx.save();
      ctx.translate(brick.x, brick.y);
      if (brick.state === "dry") {
        ctx.fillStyle = "#e7e1d5";
        ctx.fillRect(0, 0, brick.width, brick.height);
        ctx.strokeStyle = MUTED;
        ctx.lineWidth = 1;
        ctx.strokeRect(0.5, 0.5, brick.width - 1, brick.height - 1);
        ctx.strokeStyle = "rgba(21,25,24,.14)";
        ctx.beginPath();
        ctx.moveTo(6, brick.height / 2);
        ctx.lineTo(brick.width - 6, brick.height / 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = INK;
        ctx.fillRect(0, 0, brick.width, brick.height);
        ctx.beginPath();
        ctx.rect(0, 0, brick.width, brick.height);
        ctx.clip();
        ctx.fillStyle = INK_EDGE;
        for (let index = 0; index < 5; index += 1) {
          const x = hash(brick.id * 19 + index) * brick.width;
          const y = hash(brick.id * 23 + index) * brick.height;
          ctx.beginPath();
          ctx.arc(x, y, 2.5 + hash(brick.id + index) * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = "rgba(241,238,229,.42)";
        ctx.lineWidth = 0.8;
        for (let index = 0; index < 3; index += 1) {
          const y = 4 + index * 5 + hash(brick.id * 7 + index) * 2;
          ctx.beginPath();
          ctx.moveTo(5, y);
          ctx.lineTo(brick.width - 5, y + hash(brick.id + index) * 2 - 1);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  drawPulses(ctx) {
    for (const pulse of this.pulses) {
      const progress = 1 - pulse.life / pulse.max;
      ctx.save();
      ctx.globalAlpha = (1 - progress) * 0.7;
      ctx.strokeStyle = pulse.color;
      ctx.lineWidth = 1.4 - progress * 0.7;
      ctx.beginPath();
      ctx.ellipse(pulse.x, pulse.y, 7 + progress * 42, 4 + progress * 17, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawTrail(ctx) {
    if (this.trail.length < 2) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let index = 1; index < this.trail.length; index += 1) {
      const previous = this.trail[index - 1];
      const current = this.trail[index];
      const alpha = index / this.trail.length;
      ctx.globalAlpha = alpha * (this.engine.isBleedActive ? 0.72 : 0.18);
      ctx.strokeStyle = this.engine.isBleedActive ? INK_EDGE : CHARCOAL;
      ctx.lineWidth = this.engine.isBleedActive ? 1 + alpha * 3.4 : 0.8 + alpha;
      ctx.beginPath();
      ctx.moveTo(previous.x, previous.y);
      ctx.lineTo(current.x, current.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPaddle(ctx) {
    ctx.save();
    ctx.translate(this.engine.paddleX, 0);
    ctx.fillStyle = CHARCOAL;
    ctx.fillRect(-42, 480, 84, 12);
    ctx.fillStyle = PAPER;
    ctx.fillRect(-1, 482, 2, 8);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-30, 477);
    ctx.lineTo(30, 477);
    ctx.stroke();
    ctx.restore();
  }

  drawBall(ctx) {
    const ball = this.engine.ball;
    if (this.engine.isBleedActive) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = CHARCOAL;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(ball.x - 2, ball.y - 2, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawParticles(ctx) {
    for (const particle of this.particles) {
      const alpha = Math.max(0, particle.life / particle.max);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);
      ctx.fillStyle = particle.kind === "danger"
        ? DANGER
        : particle.kind === "bleed"
          ? (hash(particle.x + particle.y) > 0.7 ? GOLD : INK_EDGE)
          : particle.kind === "paper"
            ? MUTED
            : INK;
      if (particle.kind === "fiber" || particle.kind === "paper") {
        ctx.fillRect(-particle.size * 2, -0.4, particle.size * 4, 0.8);
      } else {
        ctx.beginPath();
        ctx.ellipse(0, 0, particle.size * 1.5, particle.size * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawServeGuide(ctx) {
    if (this.engine.phase !== "ready" && this.engine.phase !== "serve") return;
    const direction = this.engine.metrics.ballsLost % 2 === 0 ? 1 : -1;
    ctx.save();
    ctx.strokeStyle = "rgba(21,25,24,.32)";
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    ctx.moveTo(this.engine.ball.x, this.engine.ball.y - 5);
    ctx.lineTo(this.engine.ball.x + direction * 38, this.engine.ball.y - 70);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  get particleCount() {
    return this.particles.length;
  }
}
