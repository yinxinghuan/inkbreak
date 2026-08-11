import "./directions.css";

const root = document.querySelector("#directions");

const directions = [
  {
    id: "signal",
    index: "A",
    name: "SIGNAL CUT",
    cn: "信号切面",
    thesis: "编辑设计 × 构成主义",
    detail: "黑、米白、警戒红。砖块像被排版刀切开的信息块；撞击生成楔形断片与硬切闪帧。",
    tags: ["高对比", "强排版", "断片粒子"],
  },
  {
    id: "moire",
    index: "B",
    name: "MOIRÉ CORE",
    cn: "干涉核心",
    thesis: "光学艺术 × 动态线场",
    detail: "纯黑、骨白、酸绿。球穿过真实干涉线场，撞击会切断并重排附近频率。",
    tags: ["动态纹理", "线场粒子", "玩法可视化"],
  },
  {
    id: "xray",
    index: "C",
    name: "X-RAY BLOOM",
    cn: "层析绽放",
    thesis: "放射扫描 × 折射结构",
    detail: "深钴、骨白、珊瑚红。砖块是层析切片；连锁传播像一次结构扫描，而不是普通爆炸。",
    tags: ["空间层次", "折射带", "冷暖冲突"],
  },
];

root.innerHTML = `
  <header class="vd-head">
    <div>
      <span>FRACTURE FIELD / ART DIRECTION TEST 02</span>
      <h1>选一套值得继续的视觉世界</h1>
    </div>
    <p>同一局面 · 同一信息量 · 同一高反馈时刻</p>
  </header>
  <section class="vd-grid">
    ${directions.map((direction) => `
      <article class="vd-card vd-card--${direction.id}" data-direction="${direction.id}">
        <div class="vd-card__top">
          <span>${direction.index}</span>
          <div>
            <h2>${direction.name}</h2>
            <small>${direction.cn}</small>
          </div>
          <i></i>
        </div>
        <div class="vd-stage">
          <canvas aria-label="${direction.name} 动态游戏画面"></canvas>
          <span class="vd-stage__label">PRISM / 04.8</span>
        </div>
        <div class="vd-card__copy">
          <strong>${direction.thesis}</strong>
          <p>${direction.detail}</p>
          <ul>${direction.tags.map((tag) => `<li>${tag}</li>`).join("")}</ul>
        </div>
        <button type="button" data-select="${direction.id}" aria-pressed="false">
          <span>选择 ${direction.index}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M14 7l5 5-5 5" /></svg>
        </button>
      </article>
    `).join("")}
  </section>
  <footer class="vd-foot">
    <span>选择只锁定视觉方向，不锁定后续数值。</span>
    <b data-choice>尚未选择</b>
  </footer>
`;

const canvases = new Map();

function setupCanvas(card) {
  const canvas = card.querySelector("canvas");
  const id = card.dataset.direction;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const width = 300;
  const height = 430;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  canvases.set(id, { canvas, ctx, width, height });
}

document.querySelectorAll(".vd-card").forEach(setupCanvas);

const hash = (value) => {
  const n = Math.sin(value * 83.17) * 43758.5453;
  return n - Math.floor(n);
};

function brickLayout() {
  const bricks = [];
  for (let row = 0; row < 6; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      bricks.push({
        id: row * 7 + col,
        row,
        col,
        x: 18 + col * 38,
        y: 62 + row * 25,
        w: 33,
        h: 17,
        state: [3, 4, 5, 10, 11, 12, 17, 18, 24].includes(row * 7 + col)
          ? "cracked"
          : [0, 1, 7, 8, 14, 21].includes(row * 7 + col)
            ? "broken"
            : "solid",
      });
    }
  }
  return bricks;
}

const bricks = brickLayout();

function ballAt(time, offset = 0) {
  const t = (time * 0.00016 + offset) % 1;
  const points = [
    [150, 365],
    [58, 225],
    [198, 178],
    [260, 295],
    [112, 356],
  ];
  const scaled = t * (points.length - 1);
  const index = Math.floor(scaled);
  const mix = scaled - index;
  const a = points[index];
  const b = points[Math.min(points.length - 1, index + 1)];
  return {
    x: a[0] + (b[0] - a[0]) * mix,
    y: a[1] + (b[1] - a[1]) * mix,
  };
}

function drawSignal(ctx, width, height, time) {
  ctx.fillStyle = "#e9e1d2";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#11110f";
  ctx.fillRect(0, 0, 58, height);
  ctx.save();
  ctx.translate(26, 238);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#e9e1d2";
  ctx.font = "900 15px Arial";
  ctx.letterSpacing = "2px";
  ctx.fillText("BREAK / 18", 0, 0);
  ctx.restore();
  ctx.fillStyle = "#e23b2f";
  ctx.beginPath();
  ctx.moveTo(58, 0);
  ctx.lineTo(106, 0);
  ctx.lineTo(58, 100);
  ctx.closePath();
  ctx.fill();

  for (const brick of bricks) {
    if (brick.state === "broken") continue;
    const x = brick.x + 44;
    const y = brick.y;
    ctx.fillStyle = brick.state === "cracked" ? "#e23b2f" : "#11110f";
    ctx.fillRect(x, y, brick.w, brick.h);
    if (brick.state === "cracked") {
      ctx.strokeStyle = "#e9e1d2";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x + 3, y + 14);
      ctx.lineTo(x + 14, y + 4);
      ctx.lineTo(x + 22, y + 12);
      ctx.lineTo(x + 31, y + 3);
      ctx.stroke();
    }
  }

  const ball = ballAt(time);
  ctx.fillStyle = "#11110f";
  ctx.beginPath();
  ctx.arc(ball.x + 18, ball.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e23b2f";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ball.x + 18, ball.y);
  ctx.lineTo(ball.x - 18, ball.y + 30);
  ctx.stroke();

  const pulse = (time * 0.004) % 1;
  for (let index = 0; index < 7; index += 1) {
    const angle = -2.8 + index * 0.34;
    const distance = 15 + pulse * (26 + index * 2);
    ctx.save();
    ctx.translate(208 + Math.cos(angle) * distance, 188 + Math.sin(angle) * distance);
    ctx.rotate(angle);
    ctx.fillStyle = index % 2 ? "#11110f" : "#e23b2f";
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.lineTo(8, 0);
    ctx.lineTo(-5, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = "#11110f";
  ctx.fillRect(102, 388, 150, 12);
  ctx.fillStyle = "#e23b2f";
  ctx.fillRect(170, 384, 8, 20);
  ctx.font = "900 11px Arial";
  ctx.fillStyle = "#11110f";
  ctx.fillText("SIGNAL // 02", 72, 34);
}

function drawMoire(ctx, width, height, time) {
  ctx.fillStyle = "#050505";
  ctx.fillRect(0, 0, width, height);
  const ball = ballAt(time, 0.16);
  ctx.save();
  ctx.strokeStyle = "rgba(239,244,232,.17)";
  ctx.lineWidth = 0.7;
  for (let radius = 14; radius < 240; radius += 7) {
    ctx.beginPath();
    ctx.ellipse(
      150 + Math.sin(time * 0.0005) * 12,
      235,
      radius,
      radius * 0.68,
      Math.sin(time * 0.00025) * 0.12,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  }
  ctx.restore();

  for (const brick of bricks) {
    if (brick.state === "broken") continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(brick.x, brick.y, brick.w, brick.h);
    ctx.clip();
    ctx.strokeStyle = brick.state === "cracked" ? "#b7ff32" : "#edf1e8";
    ctx.lineWidth = brick.state === "cracked" ? 1.4 : 0.8;
    for (let x = brick.x + 2; x < brick.x + brick.w; x += 4) {
      ctx.beginPath();
      ctx.moveTo(x, brick.y);
      ctx.lineTo(x + Math.sin(time * 0.001 + x) * 2, brick.y + brick.h);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = brick.state === "cracked" ? "#b7ff32" : "rgba(237,241,232,.35)";
    ctx.strokeRect(brick.x + 0.5, brick.y + 0.5, brick.w - 1, brick.h - 1);
  }

  ctx.strokeStyle = "#b7ff32";
  ctx.lineWidth = 1.1;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(ball.x, ball.y);
  ctx.lineTo(ball.x - 58, ball.y + 48);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#edf1e8";
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 6, 0, Math.PI * 2);
  ctx.fill();

  const pulse = (time * 0.003) % 1;
  ctx.strokeStyle = "#b7ff32";
  for (let index = 0; index < 11; index += 1) {
    const angle = index * Math.PI * 2 / 11;
    const inner = 8 + pulse * 18;
    const outer = inner + 9 + (index % 3) * 4;
    ctx.beginPath();
    ctx.moveTo(188 + Math.cos(angle) * inner, 188 + Math.sin(angle) * inner);
    ctx.lineTo(188 + Math.cos(angle) * outer, 188 + Math.sin(angle) * outer);
    ctx.stroke();
  }

  ctx.fillStyle = "#edf1e8";
  ctx.fillRect(108, 388, 84, 8);
  ctx.fillStyle = "#b7ff32";
  ctx.fillRect(146, 384, 8, 16);
  ctx.fillStyle = "#b7ff32";
  ctx.font = "700 10px monospace";
  ctx.fillText("FREQ 03 / 6.42HZ", 18, 28);
}

function drawXray(ctx, width, height, time) {
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#08164f");
  gradient.addColorStop(1, "#10102f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(225,239,255,.08)";
  ctx.lineWidth = 1;
  for (let y = 20; y < height; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  for (const brick of bricks) {
    if (brick.state === "broken") continue;
    const glow = ctx.createLinearGradient(brick.x, brick.y, brick.x + brick.w, brick.y + brick.h);
    glow.addColorStop(0, brick.state === "cracked" ? "#ff6f61" : "rgba(225,239,255,.86)");
    glow.addColorStop(1, brick.state === "cracked" ? "#ffb0a6" : "rgba(139,181,255,.42)");
    ctx.fillStyle = glow;
    ctx.fillRect(brick.x, brick.y, brick.w, brick.h);
    ctx.strokeStyle = brick.state === "cracked" ? "#fff3ec" : "rgba(225,239,255,.55)";
    ctx.strokeRect(brick.x + 0.5, brick.y + 0.5, brick.w - 1, brick.h - 1);
    if (brick.state === "cracked") {
      ctx.strokeStyle = "#08164f";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(brick.x + 3, brick.y + 4);
      ctx.lineTo(brick.x + 16, brick.y + 10);
      ctx.lineTo(brick.x + 29, brick.y + 3);
      ctx.stroke();
    }
  }

  const ball = ballAt(time, 0.32);
  const second = ballAt(time, 0.38);
  for (let index = 5; index > 0; index -= 1) {
    ctx.globalAlpha = 0.08 * index;
    ctx.strokeStyle = index % 2 ? "#ff6f61" : "#dce9ff";
    ctx.lineWidth = index;
    ctx.beginPath();
    ctx.moveTo(ball.x - index * 4, ball.y + index * 6);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#f4f7ff";
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff6f61";
  ctx.beginPath();
  ctx.arc(second.x, second.y, 5, 0, Math.PI * 2);
  ctx.fill();

  const pulse = (time * 0.0025) % 1;
  ctx.save();
  ctx.translate(190, 188);
  ctx.rotate(time * 0.0005);
  for (let index = 0; index < 8; index += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = index % 2 ? "rgba(255,111,97,.7)" : "rgba(220,233,255,.55)";
    ctx.fillRect(12 + pulse * 24, -1.2, 18, 2.4);
  }
  ctx.restore();

  ctx.fillStyle = "rgba(220,233,255,.88)";
  ctx.fillRect(108, 388, 84, 8);
  ctx.fillStyle = "#ff6f61";
  ctx.fillRect(146, 384, 8, 16);
  ctx.fillStyle = "#dce9ff";
  ctx.font = "700 10px Arial";
  ctx.fillText("XR / SLICE 18—42", 18, 28);
}

function frame(time) {
  for (const [id, item] of canvases) {
    const { ctx, width, height } = item;
    ctx.clearRect(0, 0, width, height);
    if (id === "signal") drawSignal(ctx, width, height, time);
    if (id === "moire") drawMoire(ctx, width, height, time);
    if (id === "xray") drawXray(ctx, width, height, time);
  }
  requestAnimationFrame(frame);
}

document.querySelectorAll("[data-select]").forEach((button) => {
  button.addEventListener("click", () => {
    const selected = button.dataset.select;
    document.querySelectorAll(".vd-card").forEach((card) => {
      card.classList.toggle("is-selected", card.dataset.direction === selected);
    });
    document.querySelectorAll("[data-select]").forEach((candidate) => {
      candidate.setAttribute("aria-pressed", String(candidate === button));
    });
    const direction = directions.find((candidate) => candidate.id === selected);
    document.querySelector("[data-choice]").textContent = `当前选择：${direction.index} · ${direction.name}`;
    alteruLocalStorage.setItem("fracture_direction_choice", selected);
  });
});

requestAnimationFrame(frame);
