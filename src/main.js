import "./style.css";
import { FIELD_H, FIELD_W, InkbreakEngine } from "./engine.js";
import { InkbreakRenderer } from "./renderer.js";
import { inkbreakAudio } from "./audio.js";
import { t } from "./i18n.js";

const app = document.querySelector("#app");

app.innerHTML = `
  <section class="ib-shell">
    <header class="ib-header">
      <div>
        <small>${t("eyebrow")}</small>
        <h1>INKBREAK</h1>
      </div>
      <img class="ib-mark" src="./alteru.svg" alt="" aria-hidden="true" draggable="false" />
    </header>
    <div class="ib-hud" aria-label="Game status">
      <span><b data-stat="time">60</b><small>${t("time")}</small></span>
      <span><b data-stat="lives">3</b><small>${t("lives")}</small></span>
      <span><b data-stat="broken">0/48</b><small>${t("broken")}</small></span>
      <span><b data-stat="score">0</b><small>${t("score")}</small></span>
    </div>
    <div class="ib-field">
      <canvas class="ib-canvas" width="${FIELD_W}" height="${FIELD_H}" tabindex="0" aria-label="${t("drag")}"></canvas>
      <div class="ib-growth" aria-live="polite">
        <span>${t("flow")} <b data-flow>×1</b></span>
        <span class="ib-pressure"><i data-pressure></i></span>
        <span class="ib-bleed" data-bleed hidden>${t("bleed")} <b>3</b></span>
      </div>
      <div class="ib-hint">
        <strong>${t("drag")}</strong>
        <span>${t("dragSub")}</span>
      </div>
      <div class="ib-callout" aria-live="polite"></div>
      <section class="ib-result" hidden>
        <small data-result-label></small>
        <h2 data-result-score>0</h2>
        <p>${t("best")} <b data-result-best>0</b></p>
        <div class="ib-result-grid">
          <span><b data-result="broken">0/48</b><small>${t("resultBroken")}</small></span>
          <span><b data-result="flow">×1</b><small>${t("maxFlow")}</small></span>
          <span><b data-result="bleeds">0</b><small>${t("bleeds")}</small></span>
        </div>
        <button class="ib-replay" type="button">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7v5h5M6.4 16.5A7 7 0 1 0 5.2 9.1" /></svg>
          <span>${t("replay")}</span>
        </button>
      </section>
    </div>
  </section>
`;

const canvas = app.querySelector(".ib-canvas");
const field = app.querySelector(".ib-field");
const hint = app.querySelector(".ib-hint");
const callout = app.querySelector(".ib-callout");
const result = app.querySelector(".ib-result");
const replay = app.querySelector(".ib-replay");
const engine = new InkbreakEngine();
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const renderer = new InkbreakRenderer(canvas, engine, { reduced });
const activePointer = { id: null };
const keys = new Set();
let previous = performance.now();
let resultShown = false;
let calloutTimer = 0;

const stat = (name) => app.querySelector(`[data-stat="${name}"]`);
const resultValue = (name) => app.querySelector(`[data-result="${name}"]`);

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
  calloutTimer = setTimeout(() => callout.classList.remove("is-visible"), 680);
}

function vibrate(pattern) {
  if (!reduced && navigator.vibrate) navigator.vibrate(pattern);
}

function handleEvents(events) {
  renderer.process(events);
  for (const event of events) {
    if (event.type === "launch") inkbreakAudio.launch();
    if (event.type === "paddle") inkbreakAudio.paddle();
    if (event.type === "wet") {
      inkbreakAudio.wet();
      showCallout(t("wet"));
    }
    if (event.type === "break" || event.type === "bleed-break") {
      inkbreakAudio.hit(event.flow);
      showCallout(event.type === "bleed-break" ? t("bleed") : t("break"), event.type);
      if (event.type === "bleed-break") vibrate(16);
    }
    if (event.type === "flow") inkbreakAudio.flow(event.level);
    if (event.type === "bleed") {
      inkbreakAudio.bleed();
      showCallout(t("bleed"), "bleed");
      vibrate([14, 35, 22]);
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
  stat("time").textContent = String(Math.ceil(engine.timeLeft));
  stat("lives").textContent = String(engine.lives);
  stat("broken").textContent = `${engine.metrics.broken}/48`;
  stat("score").textContent = String(engine.score);
  app.querySelector("[data-flow]").textContent = `×${engine.flow}`;
  app.querySelector("[data-pressure]").style.width = `${engine.pressure}%`;
  const bleed = app.querySelector("[data-bleed]");
  bleed.hidden = !engine.isBleedActive;
  bleed.querySelector("b").textContent = String(engine.bleedDisplay);
  field.classList.toggle("is-bleed", engine.isBleedActive);
  field.classList.toggle("is-last-ten", engine.timeLeft <= 10 && engine.phase === "playing");
  if (engine.phase === "playing") hint.classList.add("is-gone");
}

function showResult(reason) {
  if (resultShown) return;
  resultShown = true;
  const bestKey = "inkbreak_best";
  const oldBest = Number.parseInt(localStorage.getItem(bestKey) || "0", 10);
  const best = Math.max(oldBest, engine.score);
  localStorage.setItem(bestKey, String(best));
  const labels = { won: t("won"), failed: t("failed"), time: t("timeOver") };
  app.querySelector("[data-result-label]").textContent = labels[reason] || labels.time;
  app.querySelector("[data-result-score]").textContent = String(engine.score);
  app.querySelector("[data-result-best]").textContent = String(best);
  resultValue("broken").textContent = `${engine.metrics.broken}/48`;
  resultValue("flow").textContent = `×${engine.maxFlow}`;
  resultValue("bleeds").textContent = String(engine.metrics.bleeds);
  result.hidden = false;
  hint.classList.add("is-gone");
}

function reset() {
  engine.reset();
  renderer.reset();
  resultShown = false;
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
    if (direction) engine.setPaddle(engine.paddleX + direction * 260 * delta);
    engine.advance(delta);
    const events = engine.consumeEvents();
    handleEvents(events);
    renderer.update(delta);
    updateHud();
    renderer.draw();
  }
  requestAnimationFrame(frame);
}

window.__INKBREAK__ = { engine, renderer, reset };
updateHud();
renderer.draw();
requestAnimationFrame(frame);
