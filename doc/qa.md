# SIGNAL CUT 纵向切片视觉 QA

## Context

- 构建：FRACTURE FIELD 本地 Vite 纵向切片。
- 目标：将用户选中的 `A · SIGNAL CUT` 应用到真实游戏，并增加完全不透明的粒子。
- 视口：390×844、320×568；platform-layout 为主，另保留 external-guest。

## Executive assessment

- 决定：新版纵向切片通过，可交给用户触屏复验。
- 最强质量：左侧黑轨、红色切面、黑/红砖和实色断片构成不读标题也能识别的画面。
- 最大风险：连锁时新增粒子密度较高，真人需要确认是否影响双球追踪。
- P0：0；P1：0；P2：0。

## Scorecard

| Category | Score | Evidence | 后续 |
|---|---:|---|---|
| Hierarchy | 4 | 黑球与红色 cracked 节点优先，信息轨稳定但不遮挡 | 真人确认连锁峰值 |
| Coherence | 5 | 黑/米白/红、切角、旋转排版贯穿场地、HUD、结果 | 排行榜延续同一语言 |
| Readability | 4 | intact/cracked/broken 分别为黑块、红块+白折线、空位 | 真机强光复验 |
| Game feel | 4 | 单裂短条、连锁楔片、阶段硬切、黑红双轨形成清楚阶梯 | 真机音画同步 |
| Asset quality | 5 | 纯程序实色构成，无透明圆点、烟雾、柔光或外部拼贴 | 正式海报待制作 |
| Responsive UX | 4 | 390 与 320 完整，结果按钮 ≥44px | 榜单后终验 |
| Polish | 4 | 结果页、提示、HUD 与游戏场使用同一编辑语言 | 发布前长时性能 |

平均 `4.3`，无低于 3 的类别。

## Particle opacity gate

- `src/renderer.js` 的粒子与射线没有 `globalAlpha`、rgba 颜色、shadowBlur 或透明度淡出。
- 粒子颜色仅为 `#11110F / #E23B2F / #E9E1D2`。
- 生命周期末段通过 `ctx.scale()` 缩小，随后从数组删除；全程实色。
- 普通 crack `8–12` 个；连锁每节点 `5–8` 个；标准总上限 `260`、窄屏/reduced `130`。
- 粒子方向基于事件 `nx/ny`，视觉不回写权威碰撞。

## Foundation audit

- 功能 Emoji：无；重开使用自绘直线 SVG。
- 触控：Canvas 覆盖完整场地；重开 `194×48px`，短屏 `≥44px`。
- 状态：裂纹有红块+米白折线；破碎为空位；阶段和 PRISM 有文字，不只靠颜色。
- Focus/Input：Canvas 与按钮有 focus-visible；Pointer 统一输入；无 hover-only。
- 320×568 无横向溢出、遮挡或不可达控件。
- external guest 只作可用性检查，没有反向改变 platform-layout。

## Iteration evidence

- 方向比较：`directions.html` 中 A/B/C 同局面对比。
- SIGNAL CUT 实装：
  - `v3-signal-platform-layout-ready-390x844.png`
  - `v3-signal-platform-layout-network-390x844.png`
  - `v3-signal-platform-layout-particles-390x844.png`
  - `v3-signal-platform-layout-prism-390x844.png`
  - `v3-signal-platform-layout-result-390x844.png`
  - `v3-signal-platform-layout-ready-320x568.png`
  - `v3-signal-platform-layout-prism-320x568.png`
  - `v3-signal-external-guest-ready-390x844.png`

## Final recommendation

用户应重点确认：

1. 红色裂纹网络是否自然引导下一次瞄准；
2. 实色断片是否足够有冲击，但不遮挡球；
3. PRISM 黑红双轨在真实速度下是否清楚；
4. 是否需要把普通 crack 粒子从 8 个进一步提升到 10–12 个。

确认后再接 UUID、平台身份、排行榜、正式海报和发布。
