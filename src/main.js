import "./style.css";
import { FIELD_H, FIELD_W, InkbreakEngine } from "./engine.js";
import { InkbreakRenderer } from "./renderer.js";
import { inkbreakAudio } from "./audio.js";
import { t } from "./i18n.js";
import { FractureLeaderboard } from "./leaderboard.js";

const app = document.querySelector("#app");

app.innerHTML = `
  <section class="ib-shell">
    <header class="ib-header">
      <div class="ib-identity">
        <span class="ib-index">FF—01</span>
        <div>
          <h1>${t("title")}</h1>
          <small data-stage>${t("etch")}</small>
        </div>
      </div>
      <div class="ib-clock">
        <b data-stat="time">60</b>
        <span class="ib-lives" aria-label="3 balls">
          <i></i><i></i><i></i>
        </span>
      </div>
    </header>

    <div class="ib-field">
      <canvas class="ib-canvas" width="${FIELD_W}" height="${FIELD_H}" tabindex="0" aria-label="${t("drag")}"></canvas>
      <div class="ib-prism" data-prism hidden>${t("prismReady")}</div>
      <div class="ib-hint">
        <strong>${t("drag")}</strong>
        <span>${t("dragSub")}</span>
      </div>
      <div class="ib-callout" aria-live="polite"></div>
      <section class="ib-result" hidden>
        <span class="ib-result-line"></span>
        <small data-result-label></small>
        <h2 data-result-score>0</h2>
        <p>${t("best")} <b data-result-best>0</b></p>
        <div class="ib-result-grid">
          <span><b data-result="broken">0/48</b><small>${t("broken")}</small></span>
          <span><b data-result="chain">0</b><small>${t("maxChain")}</small></span>
          <span><b data-result="prisms">0</b><small>${t("prisms")}</small></span>
          <span><b data-result="tier">—</b><small>${t("finalTier")}</small></span>
        </div>
        <div class="ib-result-actions">
          <button class="ib-replay" type="button">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7v5h5M6.4 16.5A7 7 0 1 0 5.2 9.1" /></svg>
            <span>${t("replay")}</span>
          </button>
          <button class="ib-result-rank" type="button">${t("leaderboard")}</button>
        </div>
      </section>
    </div>

    <footer class="ib-footer">
      <div><small>${t("score")}</small><b data-stat="score">0</b></div>
      <div class="ib-fractured"><b data-stat="broken">0</b><small>/ 48 ${t("broken")}</small></div>
      <button class="ib-rank-trigger" type="button">${t("leaderboard")}</button>
      <img src="./alteru.svg" alt="" aria-hidden="true" draggable="false" />
    </footer>
    <section class="ib-leaderboard" role="dialog" aria-modal="true" aria-labelledby="ib-leaderboard-title" hidden>
      <div class="ib-leaderboard__panel">
        <header>
          <small>${t("leaderboardSub")}</small>
          <h2 id="ib-leaderboard-title">${t("leaderboardTitle")}</h2>
        </header>
        <div class="ib-leaderboard__list"></div>
        <button class="ib-leaderboard__close" type="button">${t("close")}</button>
      </div>
    </section>
  </section>
`;

const canvas = app.querySelector(".ib-canvas");
const field = app.querySelector(".ib-field");
const hint = app.querySelector(".ib-hint");
const callout = app.querySelector(".ib-callout");
const result = app.querySelector(".ib-result");
const replay = app.querySelector(".ib-replay");
const prism = app.querySelector("[data-prism]");
const fieldRect = field.getBoundingClientRect();
const logicalFieldHeight = Math.round(FIELD_W * fieldRect.height / fieldRect.width);
const engine = new InkbreakEngine({ fieldHeight: logicalFieldHeight });
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const renderer = new InkbreakRenderer(canvas, engine, { reduced });
const activePointer = { id: null };
const keys = new Set();
let previous = performance.now();
let resultShown = false;
let calloutTimer = 0;
let onboardingStep = 0;

const leaderboard = new FractureLeaderboard({
  modal: app.querySelector(".ib-leaderboard"),
  list: app.querySelector(".ib-leaderboard__list"),
  close: app.querySelector(".ib-leaderboard__close"),
  triggers: [
    app.querySelector(".ib-rank-trigger"),
    app.querySelector(".ib-result-rank"),
  ],
});

const stat = (name) => app.querySelector(`[data-stat="${name}"]`);
const resultValue = (name) => app.querySelector(`[data-result="${name}"]`);
const tierLabel = (id) => t(id);

function logicalX(event) {
  const rect = canvas.getBoundingClientRect();
  return (event.clientX - rect.left) / rect.width * FIELD_W;
}

function pointerDown(event) {
  if (resultShown || (activePointer.id !== null && activePointer.id !== event.pointerId)) return;
  event.preventDefault();
  inkbreakAudio.unlock();
  activePointer.id = event.pointerId;
  canvas.setPointerCapture?.(event.pointerId);
  engine.pointerDown(logicalX(event));
  hint.classList.add("is-gone");
}

function pointerMove(event) {
  if (event.pointerId !== activePointer.id) return;
  event.preventDefault();
  engine.setPaddle(logicalX(event));
}

function releasePointer(event) {
  if (event.pointerId !== activePointer.id) return;
  activePointer.id = null;
}

function showCallout(label, kind = "") {
  callout.textContent = label;
  callout.className = `ib-callout is-visible ${kind}`.trim();
  clearTimeout(calloutTimer);
  calloutTimer = setTimeout(() => callout.classList.remove("is-visible"), 720);
}

function vibrate(pattern) {
  if (!reduced && navigator.vibrate) navigator.vibrate(pattern);
}

function handleEvents(events) {
  renderer.process(events);
  for (const event of events) {
    if (event.type === "launch") inkbreakAudio.launch();
    if (event.type === "paddle") inkbreakAudio.paddle();
    if (event.type === "crack") {
      inkbreakAudio.crack();
      if (onboardingStep === 0) {
        showCallout(t("trace"));
        onboardingStep = 1;
      }
    }
    if (event.type === "chain") {
      inkbreakAudio.chain(event.count);
      showCallout(`${t("chain")} ×${event.count}`, event.count >= 4 ? "major" : "");
      if (event.count >= 4) vibrate(14);
      onboardingStep = 2;
    }
    if (event.type === "tier") {
      inkbreakAudio.tier();
      showCallout(tierLabel(event.tier), "major");
      vibrate([10, 30, 14]);
    }
    if (event.type === "prism-charge") {
      inkbreakAudio.prismCharge();
      showCallout(t("prismReady"), "major");
      vibrate(18);
    }
    if (event.type === "prism") {
      inkbreakAudio.prism();
      showCallout(t("prism"), "major");
      vibrate([14, 28, 18]);
    }
    if (event.type === "lost") {
      inkbreakAudio.lost();
      hint.querySelector("strong").textContent = t("serve");
      hint.querySelector("span").textContent = "";
      hint.classList.remove("is-gone");
      vibrate(28);
    }
    if (event.type === "tick") inkbreakAudio.tick();
    if (event.type === "finish") {
      inkbreakAudio.finish(event.reason === "won");
      showResult(event.reason);
    }
  }
}

function updateHud() {
  stat("time").textContent = String(Math.ceil(engine.timeLeft)).padStart(2, "0");
  stat("score").textContent = String(engine.score).padStart(5, "0");
  stat("broken").textContent = String(engine.metrics.broken).padStart(2, "0");
  app.querySelector("[data-stage]").textContent = tierLabel(engine.tier.id);
  app.querySelectorAll(".ib-lives i").forEach((dot, index) => {
    dot.classList.toggle("is-empty", index >= engine.lives);
  });
  const prismActive = engine.isPrismActive;
  prism.hidden = !engine.prismCharged && !prismActive;
  prism.textContent = prismActive
    ? `${t("prism")} ${engine.prismTimer.toFixed(1)}`
    : t("prismReady");
  field.classList.toggle("is-prism", prismActive);
  field.classList.toggle("is-charged", engine.prismCharged);
  field.classList.toggle("is-last-ten", engine.timeLeft <= 10 && engine.phase === "playing");
  if (engine.phase === "playing") hint.classList.add("is-gone");
}

function showResult(reason) {
  if (resultShown) return;
  resultShown = true;
  const bestKey = "fracture_field_best";
  const oldBest = Number.parseInt(alteruLocalStorage.getItem(bestKey) || "0", 10);
  const best = Math.max(oldBest, engine.score);
  alteruLocalStorage.setItem(bestKey, String(best));
  const labels = { won: t("won"), failed: t("failed"), time: t("timeOver") };
  app.querySelector("[data-result-label]").textContent = labels[reason] || labels.time;
  app.querySelector("[data-result-score]").textContent = String(engine.score);
  app.querySelector("[data-result-best]").textContent = String(best);
  resultValue("broken").textContent = `${engine.metrics.broken}/48`;
  resultValue("chain").textContent = `×${engine.metrics.maxChain}`;
  resultValue("prisms").textContent = String(engine.metrics.prisms);
  resultValue("tier").textContent = tierLabel(engine.tier.id);
  result.hidden = false;
  hint.classList.add("is-gone");
  leaderboard.submit(engine.score);
}

function reset() {
  engine.reset();
  renderer.reset();
  resultShown = false;
  onboardingStep = 0;
  result.hidden = true;
  hint.querySelector("strong").textContent = t("drag");
  hint.querySelector("span").textContent = t("dragSub");
  hint.classList.remove("is-gone");
  updateHud();
  canvas.focus({ preventScroll: true });
}

canvas.addEventListener("pointerdown", pointerDown);
canvas.addEventListener("pointermove", pointerMove);
canvas.addEventListener("pointerup", releasePointer);
canvas.addEventListener("pointercancel", releasePointer);
canvas.addEventListener("lostpointercapture", releasePointer);
replay.addEventListener("click", reset);

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "KeyA", "KeyD", "Space", "Enter"].includes(event.code)) {
    event.preventDefault();
    inkbreakAudio.unlock();
    keys.add(event.code);
    if (event.code === "Space" || event.code === "Enter") {
      if (resultShown) reset();
      else engine.launch();
      hint.classList.add("is-gone");
    }
  }
});
window.addEventListener("keyup", (event) => keys.delete(event.code));
document.addEventListener("visibilitychange", () => {
  activePointer.id = null;
  previous = performance.now();
});

function frame(now) {
  const delta = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  if (!document.hidden) {
    const direction = (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0)
      - (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0);
    if (direction) engine.setPaddle(engine.paddleX + direction * 280 * delta);
    engine.advance(delta);
    const events = engine.consumeEvents();
    handleEvents(events);
    renderer.update(delta);
    updateHud();
    renderer.draw();
  }
  requestAnimationFrame(frame);
}

window.__INKBREAK__ = { engine, renderer, leaderboard, reset };
updateHud();
renderer.draw();
requestAnimationFrame(frame);
