# FRACTURE FIELD / 裂场技术文档

## 1. 技术栈

- 原生 JavaScript ES modules、CSS 与 Vite 6，构建 `base:'./'`。
- Canvas 2D 绘制权威砖墙、裂纹网络、球、挡板、真实轨迹与事件粒子；DOM 只承载精简 HUD、提示和结果。
- `requestAnimationFrame` 驱动，玩法使用 `1/120s` 固定步长；视觉不回写碰撞。
- Pointer Events + pointer capture 统一触屏与鼠标；键盘支持方向键/A/D、Space/Enter。
- Web Audio 实时合成；无外部字体、纹理、shader、模型、音频或第三方运行时代码。
- 永久平台 UUID 为 `85713592-c655-492c-916d-de49f53eaa16`；原生 bridge 接入 AlterU API、实时排行榜和跨用户资料跳转。

## 2. 目录结构

- `index.html`：移动 viewport、iOS 长按防护、guest shell 与应用入口。
- `src/main.js`：DOM 壳、Pointer/Keyboard 生命周期、HUD、阶段/PRISM 反馈、结果和 RAF。
- `src/engine.js`：固定步长物理、多球、三态砖、连通网络遍历、三阶段成长、PRISM、计时和计分。
- `src/renderer.js`：Canvas SIGNAL CUT 版面、左侧信息轨、持久裂纹、实色断片、真实黑/红球迹和性能分档。
- `src/audio.js`：用户手势后解锁的事件合成音。
- `src/i18n.js`：zh/en 与 `game_locale` 调试覆盖。
- `src/aigram-bridge.js`：原生 JS 版平台 bridge，处理 API envelope、UUID、平台状态和资料跳转。
- `src/leaderboard.js`：成绩提交、前 50 名读取、跨用户头像/资料入口及平台外降级。
- `src/style.css`：黑/米白/警戒红视觉系统、HUD、提示、切面结果页、窄屏和 reduced-motion。
- `scripts/verify-engine.mjs`：裂纹播种、网络连锁、控角、PRISM、多球失球、阶段、计时与帧率一致性。
- `scripts/qa-capture.mjs`：生成两个目标尺寸的 platform-layout 和 external-guest 证据。
- `_qa/ui/v2-*`：新版 ready、network、PRISM、result、narrow 和外部访问截图。

## 3. 核心模块

### 状态与主循环

`InkbreakEngine` 管理 `ready / playing / serve / won / failed / time`。发球后 60 秒计时，
serve 期间继续；页面隐藏时入口不推进。浏览器 delta 封顶 `50ms`，再累积为 `1/120s`
固定步长，使 30/60fps 的位置与碰撞数量一致。

入口在 DOM 完成布局后读取 `.ib-field` 的真实宽高，将其映射为宽 `360`、高
`520–700` 的逻辑场地。砖阵保持固定，挡板与失球线锚定逻辑场地底部，因此高屏增加的
空间成为真实球路而不是页面留白；Canvas 位图与 CSS 容器保持同一宽高比，不拉伸球。
球速同步乘以 `fieldHeight / 520`，因此高屏增加路程但不会降低击砖往返频率。

### 权威碰撞与多球

每个球独立保存位置、速度、brick/paddle cooldown。挡板接触点映射到 `±68°`，每次回球
提速 `2.2%` 并封顶 `420px/s`。圆/AABB 碰撞、位置分离与 `35ms` 接触锁全部位于
`engine.js`；裂纹绘制、轨迹、碎片和震动不参与判定。PRISM 中单球落出只删除该球，
全部球落出才扣生命。

### 裂纹网络与成长

`intact` 命中把目标和阶段规定的 `1–3` 个正交邻砖变为 `cracked`。命中 cracked 后，
从直接节点执行确定性 BFS，按阶段上限击碎 `4 / 6 / 8` 个连通节点。击碎数达到
`12 / 28` 时进入 RESONANCE / CRITICAL，并提高播种与传播能力。4 连锁（CRITICAL
为 3）把 PRISM 设为 charged；下一次挡板命中根据接触角生成 `±18°` 的第二球并计时
8 秒。所有成长均来自砖状态，不读取 Canvas 像素。

### 渲染与性能

Renderer 把逻辑场地绘制为 SIGNAL CUT 版面：`48px` 左侧米灰信息轨、`5px` 红色内缘、米白工作面、
纯黑 intact 砖、警戒红 cracked 砖和米白折线。事件粒子只有完全不透明的楔片、短条
与硬边射线；生命周期通过缩短/缩小/删除结束，`drawParticles()` 与 `drawRays()` 不设置
`globalAlpha`。标准档 DPR≤1.5、粒子/射线总数≤260、每球轨迹≤14；≤340px、短屏或
reduced-motion 档 DPR≤1.15、粒子≤130、轨迹≤7。PRISM 使用不透明黑/红分段双轨。

### 输入、音频与多语言

画布坐标按 `getBoundingClientRect()` 映射回 `360×520`；第二指针在主指针释放前忽略。
键盘以 `280px/s` 移动挡板。AudioContext 仅在首次输入后创建，`?mute=1` 静默且失败
非阻塞。`game_locale` 的 zh/en 覆盖优先于浏览器语言。本地最高分 key 为
`fracture_field_best`。入口 meta 与 `games/games.json` 共同保存永久 UUID。

### 排行榜与平台边界

首次进入结果页时，`leaderboard.submit()` 通过
`/note/aigram/ai/game/rank/score/save` 异步提交整数分数；失败不会阻塞本地结算。
打开排行后从 `/note/aigram/ai/game/rank/score/list/by/session_id` 获取真实行并按 rank
排序。跨用户行显示 `head_url + user_name`，头像失败回退首字母，点击通过
`AW.PROFILE.OPEN` 打开资料；当前用户行仅显示 `YOU / 你`。没有有效平台 bridge 时不发
API、不伪造用户，只显示 AlterU 入口。

## 4. 扩展点

- 调局长、球速、挡板、角度和砖墙：`src/engine.js` 顶部常量与 `createBricks()`。
- 调阶段阈值、裂邻数量、传播上限、PRISM 阈值/时长：`TIER_CONFIG`、`breakNetwork()`、
  `releasePrism()`。
- 调切面构图、裂纹、实色碎片、轨迹、DPR 与预算：`src/renderer.js`。
- 调布局、颜色、排版、结果和窄屏：`src/style.css`，并同步 `doc/visual.md`。
- 调事件声音：`src/audio.js`；调双语：`src/i18n.js`。
- 调平台 envelope 或资料跳转：`src/aigram-bridge.js`；调榜单行、空/错/访客状态：
  `src/leaderboard.js` 与 `src/style.css`。
- 调 UUID 时禁止直接更新现有值；仅新游戏通过项目 UUID 脚本生成。
- 发布入口、海报和 Games 列表分别由 `.github/workflows/deploy.yml`、
  `public/poster.png` 和 `/Users/yin/code/games/games/games.json` 维护。
