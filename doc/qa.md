# FRACTURE FIELD v1 发布视觉 QA

## Context

- 构建：FRACTURE FIELD v1 Vite 发布版。
- 目标：锁定 `A · SIGNAL CUT`、完全不透明的事件粒子，并验证真实排行榜界面与发布资产。
- 视口：390×844、320×568；platform-layout 为主，另保留 external-guest。

## Executive assessment

- 决定：v1 发布构图通过，可上线供用户触屏复验。
- 最强质量：左侧黑轨、红色切面、黑/红砖和实色断片构成不读标题也能识别的画面。
- 最大风险：连锁峰值下的双球追踪仍需真实设备和长期局复验。
- P0：0；P1：0；P2：0。

## Scorecard

| Category | Score | Evidence | 后续 |
|---|---:|---|---|
| Hierarchy | 4 | 黑球与红色 cracked 节点优先，信息轨稳定但不遮挡 | 真人确认连锁峰值 |
| Coherence | 5 | 黑/米白/红、切角、旋转排版贯穿场地、HUD、结果和排行榜 | 无 |
| Readability | 4 | intact/cracked/broken 分别为黑块、红块+白折线、空位 | 真机强光复验 |
| Game feel | 4 | 单裂短条、连锁楔片、阶段硬切、黑红双轨形成清楚阶梯 | 真机音画同步 |
| Asset quality | 5 | 游戏内纯程序实色构成；Aigram 正式海报在 1024 和 160 均可读 | 无 |
| Responsive UX | 5 | 390 与 320 的游戏、结果和排行榜完整；操作目标 ≥44px | 真机复验 |
| Polish | 5 | 结果、提示、HUD、榜单与海报共享 SIGNAL CUT 语言 | 无 |

平均 `4.7`，无低于 3 的类别。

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
- 榜单滚动行使用 `click`；跨用户显示头像或首字母 + 省略用户名，当前用户显示 `YOU / 你`。
- 平台外榜单只显示 AlterU 入口，不伪造玩家和分数。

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
  - `v4-release-platform-layout-leaderboard-390x844.png`
  - `v4-release-platform-layout-leaderboard-320x568.png`

## Release gates

- `npm run verify`：通过。
- `npm run build`：通过；`base:'./'`，构建无根绝对资源路径。
- `dist/THIRD_PARTY_NOTICES.txt`：存在且非空。
- UUID：`verify-game-uuid.py --game inkbreak` 通过。
- 海报：Aigram transit 生成；真实 PNG `1024×1024`，`160×160` 缩略图可辨识。
- 待线上复验：GitHub Pages bundle、海报 URL 与 games 清单部署。

## v1.1 full-height correction

用户实测指出两个 P1：

1. 首屏黑球与左侧黑色装饰轨共享形状权重，装饰可能被误判为玩法对象；
2. 固定 `360×520` 场地在 `390×844` 高屏下只按宽度缩放，底部留下约
   `180–200px` 无功能黑区。

修复后：

- 左轨改为米灰底、黑色索引文字和 `5px` 红色内缘；黑色只保留给球、挡板与未裂砖。
- Canvas 宽保持 `360`，逻辑高度由真实可用区域映射到 `520–700`；砖阵保持不变，
  挡板、发球点与失球线锚定底部，新增高度成为真实球路。
- 首屏操作提示上移到挡板上方，黑球、红色预测线和挡板同时可见。
- `390×844` 与 `320×568` 均由场地填满顶栏和底栏之间的空间，无页面底部空洞，
  球保持圆形、画布不做非等比拉伸。

复验证据：

- `v5-full-height-platform-layout-ready-390x844.png`
- `v5-full-height-platform-layout-network-390x844.png`
- `v5-full-height-platform-layout-prism-390x844.png`
- `v5-full-height-platform-layout-result-390x844.png`
- `v5-full-height-platform-layout-ready-320x568.png`
- `v5-full-height-platform-layout-prism-320x568.png`
- `v5-full-height-platform-layout-leaderboard-390x844.png`
- `v5-full-height-platform-layout-leaderboard-320x568.png`
- `v5-full-height-external-guest-ready-390x844.png`

结果：P0 `0`、P1 `0`；Hierarchy `5`、Coherence `5`、Readability `5`、
Responsive UX `5`。球速随逻辑高度同比缩放，保持原来的往返节奏和 60 秒局长；
仍需线上真人确认高屏速度体感。
