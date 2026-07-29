# INKBREAK 纵向切片视觉 QA

## Context

- 构建：本地 Vite 纵向切片。
- 目标：验证吸墨规则、BLEED 高反馈、结果和窄屏构图；不构成排行榜或发布验收。
- 文档：`doc/requirements.md`、`doc/visual.md`、`doc/interface.md`、`doc/feedback.md`。
- 视口：390×844、320×568；platform-layout 为主，另保留 external-guest。

## Executive assessment

- 决定：纵向切片通过，可交给用户真人试玩。
- 最强质量：深靛吸墨、纸砖纹理、球迹和 BLEED 穿碎都直接解释权威规则，不是装饰层。
- 最大风险：当前 BLEED 由三次破砖触发，真人可能觉得过频或过慢，需要试玩调整压力值。
- P0：0；P1：0；P2：1，已修复。

## Scorecard

| Category | Score | Evidence | 后续 |
|---|---:|---|---|
| Hierarchy | 4 | 球/湿区/挡板优先，HUD 安静 | 真人确认球速 |
| Coherence | 4 | 纸、印刷线、深靛墨、炭黑控件统一 | 保持正式榜单同一语言 |
| Readability | 4 | 三态同时用明度、纹理与缺失表达 | 英文长文案复验 |
| Game feel | 4 | 同帧挡板、毛细波、破裂、BLEED 层级明确 | 真机音频/震动 |
| Asset quality | 4 | 程序纸纹与墨边无外部拼贴 | 正式海报待制作 |
| Responsive UX | 4 | 两档无溢出，320 保留教学与完整场地 | 后续榜单滚动 |
| Polish | 4 | 结果、focus、reduced-motion、external guest 已定义 | 排行榜后再终验 |

平均 `4.0`，无低于 3 的类别。

## Finding

- Severity：P2。
- 位置：首轮 390×844 吸墨状态。
- 观察：湿砖的有机填充圆未裁切，连续命中后在砖外形成青色泡泡串。
- 影响：材质从“纸内吸墨”漂移成廉价水滴装饰，接近此前被用户否定的效果。
- 修复：湿墨形状先建立砖内 clip，并把边缘青从 `#0D7180` 降为 `#2D6570`；碰撞粒子
  仍可在真实事件中越界。
- 复验：`recheck-platform-layout-wet-390x844.png` 中湿区保持在纸砖内，毛细波与粒子只
  由撞击点产生。

## Foundation audit

- 功能 Emoji：无。
- 图标：结果重开使用自绘单色 SVG；AlterU 使用规定 mark。
- 触控目标：重开 `184×48px`；Canvas 覆盖完整场地。
- 状态表达：dry/wet/broken 不依赖颜色；倒计时同时用数字、边框和音频。
- Focus/Input：Canvas 与重开有 focus-visible；无 hover-only；Pointer 统一输入。
- 响应式：390 与 320 无横向溢出；短屏隐藏 eyebrow/mark，不隐藏核心教学。

## Iteration evidence

- 首轮：
  - `first-platform-layout-wet-390x844.png`
- 修复后：
  - `recheck-platform-layout-ready-390x844.png`
  - `recheck-platform-layout-wet-390x844.png`
  - `recheck-platform-layout-bleed-390x844.png`
  - `recheck-platform-layout-result-390x844.png`
  - `recheck-platform-layout-ready-320x568.png`
  - `recheck-platform-layout-play-320x568.png`
  - `recheck-external-guest-ready-390x844.png`

## Final recommendation

先由用户在触屏上连续试玩，重点判断：

1. 挡板跟手是否足够直接；
2. “先湿后碎”是否在三次撞击内自然理解；
3. BLEED 触发频率与三次回球长度是否形成追分高潮；
4. 60 秒是否过长。

确认玩法后再接独立 UUID、平台身份、排行榜、正式海报和发布；不应在真人手感确认前上线。
