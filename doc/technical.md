# INKBREAK / 墨裂技术文档

## 1. 技术栈

- 原生 JavaScript ES modules、CSS 与 Vite 6，构建 `base:'./'`。
- 单个 Canvas 2D 绘制权威砖墙、球、挡板、程序纸纤维、毛细波、真实轨迹尾迹和对象池粒子。
- `requestAnimationFrame` 驱动，玩法使用 `1/120s` 固定步长；DOM 只更新 HUD、教学与结果。
- Pointer Events + pointer capture 统一触屏与鼠标；键盘提供方向键/A/D 与 Space/Enter。
- Web Audio 实时合成音效；无音频、字体、图片纹理、shader、模型或第三方运行时代码。
- 本纵向切片尚未接平台身份、UUID、排行榜、通知、正式海报或远程仓库。

## 2. 目录结构

- `index.html`：移动 viewport、iOS 长按防护、远程 guest shell 与应用入口。
- `src/main.js`：DOM 壳层、Pointer/Keyboard 生命周期、HUD、结果、事件反馈和 RAF。
- `src/engine.js`：权威固定步长物理、控角、砖态、FLOW、BLEED、计时、生命和计分。
- `src/renderer.js`：Canvas 纸张/墨迹绘制、碰撞事件波、对象池粒子、真实球迹与性能分档。
- `src/audio.js`：用户手势后解锁的 Web Audio 事件音。
- `src/i18n.js`：zh/en 与 `game_locale` 调试覆盖。
- `src/style.css`：纸面视觉系统、HUD、教学、结果、两档移动布局和 reduced-motion。
- `scripts/verify-engine.mjs`：湿度传播、二击破砖、控角、FLOW/BLEED、失球、计时与帧率一致性。
- `_qa/ui/`：首轮问题与 390×844 / 320×568 platform-layout、结果、BLEED、external-guest 证据。
- `public/alteru.svg`：项目规定的单色 AlterU mark，SHA-1
  `f4f1d04b29bd2a14493adf66ff3304eab30ba11c`。

## 3. 核心模块

### 状态与主循环

`InkbreakEngine` 管理 `ready / playing / serve / won / failed / time`。第一次发球才开始
60 秒计时；serve 继续计时，页面隐藏时主入口不推进引擎。浏览器 delta 最大取 `50ms`，
再累积为 `1/120s` 固定步长，使 30/60fps 的球位置与碰撞数量一致。

### 权威碰撞

球、挡板和砖块只在 `engine.js` 用圆/AABB 与固定尺寸计算。挡板接触点映射到最大
`±68°`，反弹提速 2.5% 并封顶 410px/s。砖碰撞先做位置分离，再设置 `35ms`
brick cooldown，防止直径与砖缝相近时同一接触在相邻砖间重复计数。Canvas 波、墨边、
纸纤维、尾迹和粒子从不回写物理。

### 吸墨、FLOW 与 BLEED

干砖直接命中后自身与正交邻格变湿；湿砖再命中才破。连续 2 秒内破砖把 FLOW 升至
×4，3 次只打湿未破砖、超时或失球会重置。每次破砖增加 34 压力；满 100 后激活
BLEED，并在接下来 3 次挡板回球期间允许球直接穿碎干砖而不反转方向。失球终止 BLEED
并扣 35 压力。所有状态确定性更新，不使用视觉像素、随机概率或粒子位置判定。

### 渲染与性能

Renderer 用固定 hash 生成纸纤维与砖内吸墨形状；湿墨形状裁切在砖内，只有碰撞粒子
能越过砖边。普通球尾 6–10 个真实历史点，BLEED 20–26 点。标准档 DPR≤1.5、
粒子≤260；≤340px、短屏或 reduced-motion 档 DPR≤1.15、粒子≤150。粒子数组复用
事件预算，不创建逐帧 DOM 节点。

### 输入、音频与多语言

画布坐标按 `getBoundingClientRect()` 映射回 `360×520`；第二指针在主指针释放前忽略。
键盘以 260px/s 移动挡板。AudioContext 仅在首次输入后创建，`?mute=1` 静默；失败为
非阻塞。`game_locale` 的 `zh/en` 覆盖优先于浏览器语言。最高分暂存在独立 key
`inkbreak_best`；平台排行榜接入前不做远程写入。

## 4. 扩展点

- 调局长、球速、挡板宽度、角度、砖墙和接触锁：`src/engine.js` 顶部常量及对应方法。
- 调吸墨邻接、FLOW 窗口、BLEED 压力/层数和计分：`wetCluster()`、`breakBrick()`、
  `resolvePaddle()`。
- 调纸纹、湿墨、粒子、尾迹、DPR 与对象池：`src/renderer.js`。
- 调布局、颜色、排版、结果与窄屏规则：`src/style.css`，并同步 `doc/visual.md`。
- 调音色与音量：`src/audio.js`；调双语文案：`src/i18n.js`。
- 接平台：新增独立 UUID 后加入身份 bridge 与排行榜模块，在即时结果显示后异步提交，
  不阻塞重开；跨用户行必须显示头像+名字并支持资料跳转。
- 发布：补 Aigram transit 正式海报、`public/poster.png`、games 汇总海报、独立仓库、
  workflow 与 `games/games.json` 条目。
