function detectLocale() {
  const override = localStorage.getItem("game_locale");
  if (override === "zh" || override === "en") return override;
  return navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en";
}

const copy = {
  en: {
    title: "FRACTURE FIELD",
    drag: "DRAG TO RELEASE",
    dragSub: "Strike a crack again to collapse its network.",
    serve: "TAP TO CONTINUE",
    trace: "TRACE THE CRACK",
    chain: "CHAIN",
    prismReady: "PRISM READY",
    prism: "PRISM",
    etch: "ETCH",
    resonance: "RESONANCE",
    critical: "CRITICAL",
    score: "SCORE",
    broken: "FRACTURED",
    won: "FIELD COLLAPSED",
    failed: "SIGNAL LOST",
    timeOver: "FIELD SEALED",
    replay: "BREAK AGAIN",
    best: "BEST",
    maxChain: "MAX CHAIN",
    prisms: "PRISMS",
    finalTier: "PHASE",
  },
  zh: {
    title: "FRACTURE FIELD",
    drag: "拖动并发球",
    dragSub: "再次击中裂纹节点，令整个网络崩解",
    serve: "轻点继续",
    trace: "沿裂纹追击",
    chain: "连锁",
    prismReady: "棱镜就绪",
    prism: "棱镜",
    etch: "刻痕",
    resonance: "共振",
    critical: "临界",
    score: "分数",
    broken: "断裂",
    won: "场域已崩解",
    failed: "信号中断",
    timeOver: "场域已封存",
    replay: "再次断裂",
    best: "最佳",
    maxChain: "最大连锁",
    prisms: "棱镜次数",
    finalTier: "阶段",
  },
};

export const locale = detectLocale();
export const t = (key) => copy[locale][key] || copy.en[key] || key;
