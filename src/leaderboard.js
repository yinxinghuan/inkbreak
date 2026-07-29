import { t } from "./i18n.js";

const ALTERU_APP_URL = "https://alteru.app";

function rowsFromResponse(response) {
  const rows = Array.isArray(response) ? response : response?.data;
  return Array.isArray(rows)
    ? rows
      .map((row) => ({
        ...row,
        score: Number(row.score) || 0,
        rank: Number(row.rank) || 0,
      }))
      .sort((a, b) => (a.rank || 999) - (b.rank || 999))
    : [];
}

function initialFor(name) {
  return ((name || "?").trim().charAt(0) || "?").toUpperCase();
}

function avatarFor(row) {
  const wrapper = document.createElement("span");
  wrapper.className = "ib-leaderboard__avatar";
  wrapper.setAttribute("aria-hidden", "true");
  if (row.head_url) {
    const image = document.createElement("img");
    image.src = row.head_url;
    image.alt = "";
    image.draggable = false;
    image.addEventListener("error", () => {
      wrapper.replaceChildren(initialFor(row.user_name));
    }, { once: true });
    wrapper.appendChild(image);
  } else {
    wrapper.textContent = initialFor(row.user_name);
  }
  return wrapper;
}

export class FractureLeaderboard {
  constructor({ modal, list, close, triggers }) {
    this.modal = modal;
    this.list = list;
    this.closeButton = close;
    this.triggers = triggers;
    this.rows = [];
    this.lastFocused = null;
    this.api = window.Aigram;
    this.meId = this.api?.telegramId ? String(this.api.telegramId) : "";

    for (const trigger of triggers) trigger.addEventListener("click", () => this.open());
    close.addEventListener("click", () => this.close());
    modal.addEventListener("click", (event) => {
      if (event.target === modal) this.close();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.hidden) this.close();
    });
  }

  isMe(row) {
    return Boolean(this.meId && String(row.user_id) === this.meId);
  }

  renderState(message) {
    this.list.replaceChildren();
    const state = document.createElement("div");
    state.className = "ib-leaderboard__state";
    state.textContent = message;
    this.list.appendChild(state);
  }

  renderDownload() {
    this.list.replaceChildren();
    const state = document.createElement("div");
    state.className = "ib-leaderboard__state ib-leaderboard__download";
    const code = document.createElement("b");
    code.textContent = "RANK / ALTERU";
    const copy = document.createElement("p");
    copy.textContent = t("leaderboardAlterU");
    const link = document.createElement("a");
    link.href = ALTERU_APP_URL;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = t("getAlterU");
    state.append(code, copy, link);
    this.list.appendChild(state);
  }

  renderRows() {
    if (!this.api?.canRank) {
      this.renderDownload();
      return;
    }
    if (!this.rows.length) {
      this.renderState(t("leaderboardEmpty"));
      return;
    }
    this.list.replaceChildren();
    for (const row of this.rows) {
      const self = this.isMe(row);
      const item = document.createElement(self ? "div" : "button");
      item.className = `ib-leaderboard__row${self ? " is-self" : ""}`;
      if (!self) {
        item.type = "button";
        item.addEventListener("click", () => {
          if (this.api?.isInAigram && row.user_id) this.api.openAigramProfile(row.user_id);
        });
        item.setAttribute("aria-label", `${t("openProfile")} ${row.user_name || "?"}`);
      }
      const rank = document.createElement("span");
      rank.className = "ib-leaderboard__rank";
      rank.textContent = `#${row.rank || "—"}`;
      item.appendChild(rank);

      if (self) {
        const you = document.createElement("span");
        you.className = "ib-leaderboard__you";
        you.textContent = t("you");
        item.appendChild(you);
      } else {
        item.appendChild(avatarFor(row));
        const name = document.createElement("span");
        name.className = "ib-leaderboard__name";
        name.textContent = row.user_name || "?";
        item.appendChild(name);
      }

      const score = document.createElement("b");
      score.className = "ib-leaderboard__score";
      score.textContent = String(row.score);
      item.appendChild(score);
      this.list.appendChild(item);
    }
  }

  async refresh() {
    if (!this.api?.canRank) return [];
    const response = await this.api.callAigramAPI(
      `/note/aigram/ai/game/rank/score/list/by/session_id?session_id=${encodeURIComponent(this.api.gameUuid)}`,
      "GET",
    );
    this.rows = rowsFromResponse(response);
    this.renderRows();
    return this.rows;
  }

  async open() {
    this.lastFocused = document.activeElement;
    this.modal.hidden = false;
    if (!this.api?.canRank) {
      this.renderDownload();
    } else {
      this.renderState(t("leaderboardLoading"));
      this.refresh().catch(() => this.renderState(t("leaderboardError")));
    }
    requestAnimationFrame(() => this.closeButton.focus({ preventScroll: true }));
  }

  close() {
    this.modal.hidden = true;
    this.lastFocused?.focus?.({ preventScroll: true });
  }

  async submit(score) {
    const finalScore = Math.max(0, Math.round(score));
    if (!this.api?.canRank || finalScore <= 0) return;
    try {
      await this.api.callAigramAPI("/note/aigram/ai/game/rank/score/save", "POST", {
        session_id: this.api.gameUuid,
        score: finalScore,
      });
    } catch {
      // Ranking is best-effort and never blocks the result or replay.
    }
  }
}
