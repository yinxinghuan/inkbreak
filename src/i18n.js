function detectLocale() {
  const override = localStorage.getItem("game_locale");
  if (override === "zh" || override === "en") return override;
  return navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en";
}

const copy = {
  en: {
    eyebrow: "CAPILLARY BREAKOUT",
    time: "SEC",
    lives: "BALL",
    broken: "BROKEN",
    score: "SCORE",
    drag: "Drag the press. Tap to release.",
    dragSub: "Ink dry paper once. Break it on the return.",
    serve: "Tap to press again.",
    wet: "INKED",
    break: "BREAK",
    bleed: "BLEED",
    flow: "FLOW",
    won: "THE SHEET GAVE WAY",
    failed: "THE BEAD FELL",
    timeOver: "THE SHEET IS SEALED",
    replay: "PRESS AGAIN",
    best: "BEST",
    resultBroken: "BROKEN",
    maxFlow: "MAX FLOW",
    bleeds: "BLEEDS",
  },
  zh: {
    eyebrow: "毛细打砖",
    time: "秒",
    lives: "球",
    broken: "击碎",
    score: "分数",
    drag: "拖动压条，轻点发球",
    dragSub: "先让纸砖吸墨，再回到湿区击碎",
    serve: "轻点继续",
    wet: "浸透",
    break: "裂",
    bleed: "渗流",
    flow: "连流",
    won: "纸面已贯穿",
    failed: "墨珠落空",
    timeOver: "纸面已封存",
    replay: "再次渗透",
    best: "最佳",
    resultBroken: "击碎",
    maxFlow: "最高连流",
    bleeds: "渗流次数",
  },
};

export const locale = detectLocale();
export const t = (key) => copy[locale][key] || copy.en[key] || key;
