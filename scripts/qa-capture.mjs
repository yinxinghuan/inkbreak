import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const baseUrl = process.env.QA_URL || "http://127.0.0.1:5177/";
const output = new URL("../_qa/ui/", import.meta.url);
await mkdir(output, { recursive: true });

const browser = await chromium.launch({ headless: true });

async function prepare(page, { hideGuest = true } = {}) {
  const url = new URL(baseUrl);
  if (hideGuest) {
    url.searchParams.set("api_origin", url.origin);
    url.searchParams.set("telegram_id", "qa-platform-user");
  }
  await page.goto(url.href, { waitUntil: "networkidle" });
  if (hideGuest) {
    await page.addStyleTag({ content: "#alteru-guest-banner{display:none!important}" });
  }
  await page.waitForFunction(() => Boolean(window.__INKBREAK__));
}

async function capture(viewport, name, setup, wait = 260) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  await prepare(page);
  if (setup) await page.evaluate(setup);
  await page.waitForTimeout(wait);
  await page.screenshot({ path: new URL(name, output).pathname });
  await page.close();
}

await capture({ width: 390, height: 844 }, "v5-full-height-platform-layout-ready-390x844.png");

await capture({ width: 390, height: 844 }, "v5-full-height-platform-layout-network-390x844.png", () => {
  const { engine, renderer } = window.__INKBREAK__;
  engine.reset();
  engine.phase = "playing";
  for (const id of [8, 9, 10, 16, 17, 18, 24]) {
    const brick = engine.bricks[id];
    brick.state = "cracked";
    brick.impactX = 0.35 + (id % 3) * 0.13;
    brick.impactY = 0.38 + (id % 2) * 0.2;
  }
  engine.metrics.cracked = 7;
  engine.metrics.broken = 9;
  engine.score = 2680;
  engine.balls[0].x = 192;
  engine.balls[0].y = 268;
  engine.balls[0].vx = 190;
  engine.balls[0].vy = -250;
  renderer.draw();
});

await capture({ width: 390, height: 844 }, "v5-full-height-platform-layout-prism-390x844.png", () => {
  const { engine, renderer } = window.__INKBREAK__;
  engine.reset();
  engine.phase = "playing";
  for (const id of [0, 1, 2, 3, 8, 9, 10, 11, 16, 17, 18, 19, 25, 26]) {
    engine.bricks[id].state = "broken";
  }
  for (const id of [20, 21, 22, 28, 29, 30]) {
    const brick = engine.bricks[id];
    brick.state = "cracked";
    brick.impactX = 0.42;
    brick.impactY = 0.55;
  }
  engine.metrics.broken = 14;
  engine.metrics.cracked = 6;
  engine.metrics.maxChain = 5;
  engine.metrics.prisms = 1;
  engine.score = 6840;
  engine.prismTimer = 6.4;
  engine.balls = [
    engine.makeBall(0, { x: 140, y: 292, vx: -210, vy: -244 }),
    engine.makeBall(1, { x: 225, y: 252, vx: 248, vy: -205 }),
  ];
  renderer.trails.set(0, Array.from({ length: 12 }, (_, index) => ({
    x: 185 - index * 4,
    y: 330 - index * 3.2,
    life: 0.3,
  })));
  renderer.trails.set(1, Array.from({ length: 12 }, (_, index) => ({
    x: 180 + index * 4,
    y: 326 - index * 5.5,
    life: 0.3,
  })));
  renderer.draw();
});

await capture({ width: 390, height: 844 }, "v5-full-height-platform-layout-result-390x844.png", () => {
  const { engine } = window.__INKBREAK__;
  engine.score = 12480;
  engine.metrics.broken = 33;
  engine.metrics.maxChain = 7;
  engine.metrics.prisms = 3;
  engine.finish("time");
});

await capture({ width: 390, height: 844 }, "v5-full-height-platform-layout-particles-390x844.png", () => {
  const { engine, renderer } = window.__INKBREAK__;
  engine.reset();
  engine.phase = "playing";
  for (const id of [8, 9, 10, 16, 17, 18]) engine.bricks[id].state = "cracked";
  engine.metrics.cracked = 6;
  engine.score = 3600;
  renderer.process([{
    type: "chain",
    x: 178,
    y: 164,
    nx: 0.55,
    ny: -0.84,
    count: 6,
    nodes: [8, 9, 10, 16, 17, 18].map((id, index) => {
      const brick = engine.bricks[id];
      return {
        id,
        x: brick.x + brick.width / 2,
        y: brick.y + brick.height / 2,
        delay: index * 0.012,
      };
    }),
  }]);
  renderer.draw();
}, 70);

await capture({ width: 320, height: 568 }, "v5-full-height-platform-layout-ready-320x568.png");
await capture({ width: 320, height: 568 }, "v5-full-height-platform-layout-prism-320x568.png", () => {
  const { engine, renderer } = window.__INKBREAK__;
  engine.reset();
  engine.phase = "playing";
  for (const id of [0, 1, 2, 8, 9, 10, 16, 17, 18, 24, 25, 26, 27]) {
    engine.bricks[id].state = "broken";
  }
  for (const id of [11, 19, 20, 21, 28, 29]) engine.bricks[id].state = "cracked";
  engine.metrics.broken = 13;
  engine.metrics.cracked = 6;
  engine.score = 4980;
  engine.prismTimer = 5.8;
  engine.balls = [
    engine.makeBall(0, { x: 130, y: 300, vx: -220, vy: -220 }),
    engine.makeBall(1, { x: 230, y: 255, vx: 230, vy: -210 }),
  ];
  renderer.draw();
});

await capture({ width: 390, height: 844 }, "v5-full-height-platform-layout-leaderboard-390x844.png", () => {
  const { leaderboard } = window.__INKBREAK__;
  window.Aigram.canRank = true;
  window.Aigram.isInAigram = true;
  leaderboard.api = window.Aigram;
  leaderboard.meId = "42";
  leaderboard.rows = [
    { rank: 1, user_id: "7", user_name: "Mira", head_url: "", score: 18420 },
    { rank: 2, user_id: "42", user_name: "Self", head_url: "", score: 14280 },
    { rank: 3, user_id: "9", user_name: "A very long player name for truncation", head_url: "", score: 12960 },
    { rank: 4, user_id: "13", user_name: "K", head_url: "", score: 11320 },
  ];
  leaderboard.modal.hidden = false;
  leaderboard.renderRows();
});

await capture({ width: 320, height: 568 }, "v5-full-height-platform-layout-leaderboard-320x568.png", () => {
  const { leaderboard } = window.__INKBREAK__;
  window.Aigram.canRank = true;
  window.Aigram.isInAigram = true;
  leaderboard.api = window.Aigram;
  leaderboard.meId = "42";
  leaderboard.rows = [
    { rank: 1, user_id: "7", user_name: "Mira", head_url: "", score: 18420 },
    { rank: 2, user_id: "42", user_name: "Self", head_url: "", score: 14280 },
    { rank: 3, user_id: "9", user_name: "A very long player name for truncation", head_url: "", score: 12960 },
  ];
  leaderboard.modal.hidden = false;
  leaderboard.renderRows();
});

const guestPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await prepare(guestPage, { hideGuest: false });
await guestPage.screenshot({ path: new URL("v5-full-height-external-guest-ready-390x844.png", output).pathname });
await guestPage.close();

await browser.close();
