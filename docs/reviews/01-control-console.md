# 01 · Liquid Glass 银黑光弧

[桌面整页 1920 × 1080](assets/01-silver-glass.png) · [Parameters 特写](assets/01-silver-glass-controls.png) · [浏览器与 axe 记录](assets/01-silver-glass.json) · [对比度与控件记录](assets/01-silver-glass-contrast.json)

## 调整范围

- 原有低亮度斜光叠在近黑的页面上，模块内外缺少可对照的明暗边缘。`src/styles/silver-studio.svg` 使用三道曲面，在 `#080A0F` 上绘制银灰高光，主弧局部边缘带有 `#78583A` 古铜色。Vite 将 SVG 内联到 CSS，只有 Liquid Glass 挂载固定背景。模块间隙露出清晰的弧面边缘。
- `src/index.css` 的 9 个桌面模块使用 28%、36%、26% 三段烟熏底色，保留原有蒙版切边、10px 间距和 18px / 16px 圆角。实际构建的背景滤镜为 `blur(18px) saturate(1.65) brightness(1.05)`，只处理模块背后。无滤镜支持时沿用深色衬底。
- 第一轮采样时，Position X 在亮弧上只有 3.83∶1。提亮次级读数、轴标签和参考曲线，减弱终端左部反射。为区分波形与交叉的零轴，仅在 Liquid Glass 的图表区将主通道调至 `#FFAF25`、零轴调至 `#566278`。控件用色、形状和交互未改。

## 验证方法与范围

- Windows、Node.js 24.21.0、npm 11.19.0、Vite 8.4.2。类型检查、生产构建、10 项单元测试、共享样式校验通过。复制 01 到仓库外新目录，排除 node_modules、dist、.git 后运行 `npm install --prefer-offline --no-audit --no-fund` 和 `npm run build` 成功。npm 提示 esbuild 安装脚本未列入允许清单，未修改安装策略。
- 无头 Edge 159.0.4402.55 运行独立副本的生产包，axe-core 4.14.1 共扫描 33 个场景，违规、脚本错误、外部请求和失败请求均为 0。覆盖三主题的波形、轨迹、遥测、设置、运行动效、拖动、待机，以及 320px / 390px 主屏和参数抽屉。1080p 默认参数面板无滚动，窄屏无横向溢出。
- 透明渐变使部分文字节点无法由 axe 自动判定。额外在 1920、1366、1024、390、320 五种宽度下隐藏字形填充，逐像素比较合成底色与文字原色。419 个可见文字区域最低 4.72∶1。65 组按键、滑块与交互状态抽样最低 5.97∶1。三条滑块通过越界拖动、方向键、Home / End 和显示值一致性检查。
- 固定模拟时间，在保留面积填充、网格与零轴的背景上，沿双通道曲线与四张迷你图的路径比较描边色和背景色。18,775 个样点最低 3.34∶1。该结果反映所测帧的颜色对比度，不覆盖所有实时数据或抗锯齿边缘。
- 同一时间与视口对比修改前后 1080p 桌面图，Editorial 和 Swiss 的不同像素均为 0。Liquid Glass 13 组控件的颜色、形状、尺寸、阴影与滤镜等计算样式一致。
- 设计复核依据本地 Impeccable 与 web-design-guidelines 清单人工进行，未运行 Impeccable 命令引擎。未在其他浏览器内核、实体手机或读屏软件上复测。

---

# 01 · Smoked Liquid Glass 模块复核（历史版本）

[桌面整页 1920 × 1080](assets/01-smoked-glass.png) · [Parameters 特写](assets/01-smoked-glass-controls.png) · [浏览器实测](assets/01-smoked-glass.json) · [像素对比度与交互记录](assets/01-smoked-glass-contrast.json)

## 材质范围

- Liquid Glass 继续使用 `obsidian` 偏好键。左侧导航、顶栏、信号监视器、四个独立读数卡、参数和终端共 9 个模块使用 `.crystal-module`。模块间距为 10px，读数卡半径为 16px，其余模块为 18px。
- 页面底色为 `#050609`。三道 CSS 斜光的峰值不透明度为 16%、14%、16%，不接收指针事件。进入主题时用 4.4 秒完成一次轻微位移。开启减少动态效果时光带保持静止。
- 根据第二轮透明度反馈，深色渐层三个色标的不透明度从 58%、68%、62% 调到 48%、58%、52%。保留顶部反射、24px 背景模糊、145% 饱和度和指定的三层阴影。渐变遮罩和两处窄反光勾勒边缘，页面没有全屏白色雾层。曲线、文字和控件本身没有加模糊滤镜。
- 初次独立构建后发现压缩器只保留了带前缀的属性，Edge 面板的实际背景模糊值为 none。调整声明顺序后检查构建 CSS，并逐个检查生产页面的计算样式。

## 验证

- Windows，Node.js 24.21.0、npm 11.19.0、Vite 8.4.2。类型检查、生产构建、10 项单元测试和 01 的共享样式检查通过。在仓库外临时目录独立复制源码，排除 node_modules、dist 和 .git，执行 `npm install --prefer-offline --no-audit --no-fund` 与 `npm run build` 成功。npm 有 esbuild 安装脚本策略提示，没有更改全局配置。
- 固定模拟时间、字体和视口，比较修改前后的 Edge 截图。Editorial 和 Swiss 在 1920 × 1080 的像素差均为零。Liquid Glass 的按钮、分段指示、开关、滑块等 13 组控件的样式及尺寸属性一致。透过控件看到的下层材质随模块更新。
- 在 1920、1366、1024、390、320 五种宽度下，对渐层后方的实际合成颜色进行文字对比度抽查。暂时隐藏文字填充，检查文字区域每个背景像素与原文字颜色的对比度，最低 5.477∶1。65 组内部控件与滑块样本最低 6.087∶1。此项用于补充 axe 对透明背景不能自动判断的节点。
- 在无头 Edge 159.0.4402.55 中加载独立构建，axe-core 4.14.1 扫描 33 个场景，违规 0，浏览器错误、失败请求及外部请求均为 0。覆盖三主题的波形、轨迹、遥测、连接设置、运行动效、拖动、待机和 320px / 390px 主视图、参数抽屉。1080p 默认参数区无滚动，窄屏无横向溢出。
- 未进行其他浏览器内核、实体移动设备或读屏软件实测。下方各节和对应截图保留原有迭代记录。

---

# 01 · Liquid Glass 控件专项验收（历史版本）

本轮修改限定在第一套主题，保留 `obsidian` 本地偏好键。Editorial 和 Swiss 继续使用原有的细滑块、数值输入和拖动气泡。

[1920 × 1080 桌面图](assets/01-liquid-glass.png) · [Parameters 面板特写](assets/01-liquid-glass-controls.png) · [axe 与布局记录](assets/01-liquid-glass.json) · [拖拽、按键与对比度采样](assets/01-liquid-glass-contrast.json)

## 调整与复核

- 已移除全屏光影舞台和玻璃面板样式。页面、面板和指标卡分别使用不透明的 `#0E1015`、`#151820` 和 `#1A1E28`。在浏览器中核验顶栏、图表、右侧面板、日志与 KPI 的计算样式，均无 backdrop-filter。
- `src/index.css` 的 `.crystal-btn` 作用于主操作、危险操作、日志工具及 Motion 活动指示。采用纵向透光渐层、135° 蒙版切边和上下内反光，分段底槽保持深色。琥珀色标明运行和应用，红色标明紧急停止。
- `src/components/CrystalSlider.tsx` 使用现有 shadcn Slider。Radix 在按下时执行 setPointerCapture，并负责释放、范围和键盘语义。三项实测高度均为 42px。将剩余宽度按数值比例分配到 44px 的最小填充上，避免低值拖动时视觉停滞。标签和读数区域局部降低透镜亮度，边缘渐隐。
- 实测拖出轨道、最小与最大值、整轨点击、方向键及 Home / End，校验 aria-valuemin、aria-valuemax、aria-valuenow 与显示数字。自动曝光开启时无法操作 Exposure，关闭后可调整。提交参数、切换启停均有实际状态反馈。

## 质量门禁

- Windows，Node 24.21.0、npm 11.19.0、Vite 8.4.2。TypeScript、生产构建、10 项单测与模板共享样式检查通过。独立复制源码至仓库外临时目录，排除 node_modules、dist 和 .git，运行 `npm install --prefer-offline --no-audit --no-fund` 及 `npm run build` 成功。npm 给出 esbuild 安装脚本策略提示，未修改全局配置。
- Playwright 在 Edge 159.0.4402.55 加载独立生产副本。axe-core 4.14.1 默认规则共 33 个场景，违规、浏览器错误、外部网络请求、失败请求均为 0。三主题各检查 1920 × 1080 的波形、轨迹、遥测、设置、开启数字动效、拖动和待机，以及 320 × 844 与 390 × 844 的主视图和参数抽屉。桌面参数区无额外滚动，窄屏无横向溢出。
- axe 对透明渐层存在未能自动判断的节点。另在实际渲染中仅隐藏文字填充，比较原文字颜色和字形范围下方合成背景的逐像素亮度。65 组样本包含按钮常态、悬停、按下、启停状态，以及滑块的禁用态、端点及不同透镜位置。最低文字对比度为 6.415∶1，超过 4.5∶1 目标。
- 固定模拟时间和采集数据，将 Editorial、Swiss 与第一套主题更名前的基准截图比对。除了顶栏选择器的首项名称和由此产生的选择器宽度变化，两个主题其余区域的像素差均为零。未在实体触屏、读屏软件和其他浏览器内核上实测。

---

# 01 控制台主题与交互复核（历史版本）

本轮精修仅覆盖 `templates/01-control-console`。由 `html[data-theme-pack]` 同步控制页面排版、shadcn 原语状态、图表和过渡。原有浅色开关和独立强调色入口已移除。共享样式副本及其他模板保持原样。深色主题的显示名为 Titanium，沿用 obsidian 偏好键和文件名，保留既有选择。

| 主题 | 1920 × 1080 渲染 | 结构 | 主视图文字最低实测 | 控件与曲线最低实测 | 坐标轴 | 水晶表面最低文字对比度 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Titanium | [桌面截图](assets/01-obsidian.png) | 8px 间距、10px 圆角、深枪灰与琥珀曲线 | 5.48∶1 | 4.40∶1 | 8.36∶1 | 6.63∶1 |
| Editorial | [桌面截图](assets/01-editorial.png) | 12px 间距、14px 圆角、衬线标题、独立读数卡和陶土曲线 | 4.76∶1 | 3.56∶1 | 5.76∶1 | 11.19∶1 |
| Swiss | [桌面截图](assets/01-swiss.png) | 6px 装配缝、3px 微倒角、铝灰仪表和橙色折线 | 5.40∶1 | 3.07∶1 | 6.07∶1 | 15.61∶1 |

## 验证范围

- Windows，Node.js 24.21.0、npm 11.19.0、Vite 8.4.2、React 19.3.1、Motion 15.0.3、Source Serif 4 5.3.2。字体及新增依赖许可随模板保存。
- `npm run typecheck`、`npm run build`、`npm test` 通过，10 项单测涵盖主题保存、不可用存储、草稿与筛选保留、失败重试、断连、急停复位、取消、日志、声音反馈、延迟授权期间静音和音频不可用时的回退。仓库 `npm run tokens:check -- 01-control-console` 通过。
- 独立复制模板源码至仓库外的空目录，排除 node_modules、dist 和 .git。执行 `npm install --prefer-offline --no-audit --no-fund` 与 `npm run build` 成功。npm 提示 esbuild 安装脚本未列入 allowScripts，未修改全局配置。最终 Vite 构建按 React 运行时分包，最大 JS 文件约 393 kB。
- 用 Playwright 在无头 Edge 159.0.4402.55 加载独立构建，axe-core 4.14.1 默认规则共 33 轮，违规 0，浏览器错误、失败请求及外部请求均为 0。每个主题检查 1920 × 1080 的波形、轨迹、遥测、设置，以及 320 × 844 和 390 × 844 的主视图及参数抽屉。另在启用动效的桌面下逐主题检查数字滚轮、滑块气泡和待机状态。无水平溢出，桌面参数区的 scrollHeight 与 clientHeight 相等。[完整结果](assets/01-theme-packs.json)
- axe 有无法自动判定的对比度节点。另以浏览器实际颜色和透明度叠加读数检查各主题桌面主视图的 97 个可见文本样本，以及坐标刻度、主按钮、开关、推子、数字框、焦点色和双通道曲线。文字按 4.5∶1、控件与曲线按 3∶1 复核。表中最低值限于抽查范围。[对比度与操作记录](assets/01-interaction-contrast.json)
- 开启动效复核指针圆心与最远角半径、刷新恢复、启停、分段导航、日志筛选、指针和方向键调整滑块、应用草稿、取消危险操作、命令面板与 Ctrl+J 高度恢复。测试通过浏览器模拟减少动态效果、移除 View Transitions API，均能直接切换。另复核 768、1024、1366 宽度的顶栏边界。
- 按 frontend-design、Impeccable 的本地 craft floor 与 web-design-guidelines 清单手动审查。Impeccable 引擎不可用，未运行自动 detector。未做其他浏览器内核、实体移动设备或读屏软件实测。

## 本轮精修与复测

- `src/styles/crystal.css` 将高光、折射线、透明底和按压反馈限制在主题底座、启停、参数应用、拖动读数及 Swiss 激活键帽。保留 Editorial 的纸面、衬线标题、卡片与陶土曲线。Swiss 增加装配缝、微倒角、接触阴影和嵌入式图表区域。
- 在 Edge 中临时将目标文字的填充设为透明，保留实际的背景、模糊和高光。对每段文字覆盖范围内的合成背景逐像素计算与原文字的对比度。共 42 组，涵盖三主题下启停键、参数应用键、选中与未选中的主题键的常态、悬停及按压，另含 Swiss 分段选中键和三主题的拖动气泡。最低为 6.626∶1。上述表格的文字和控件样本基于浏览器颜色读数，水晶表面一列基于像素采样。
- `AnimatedNumber.tsx` 为每个字符保留两行，显示值与辅助文本分离。检查了运行时 KPI 占位宽度稳定、拖动读数与数值框一致、松开淡出和按键微调。首轮拖动气泡遮住左侧标签，现按拇指位置避让标签，并增加拇指与气泡的间隔。
- `src/services/soundEngine.ts` 仅在启用后创建 Web Audio 上下文，使用独立的短噪声脉冲。实测初次加载与刷新均静音，按键、主题和跨刻度分别触发约 32、140、14 ms 的反馈，关闭后不再触发。没有主观试听扬声器音量和音色。开发模式模拟减少动态效果时 Motion 输出一条预期提示，独立生产页面没有控制台警告。
- 原开发服务曾缓存新增样式前的旧 CSS。重启后预览与独立构建均检查到实际按键 14px 模糊层。截图来自独立生产副本。

## 上轮发现和修改

1. 启停键的可见文字与辅助名称不一致。移除重复的 aria-label，由按钮内文本及快捷键提供名称，保留 aria-keyshortcuts。
2. 窄屏的 Swiss 主题按钮超出顶栏，日志可见区过小。约束第二行高度，增加移动端默认日志高度并让参数面板独立滑出。
3. 浅灰底上的安全橙标记仅 2.73∶1。顶栏复用纯净面板底色，选中标记达到 3.07∶1。Recharts 刻度类名与原样式不匹配，修正后 Obsidian 刻度由 3.29∶1 提高到 6.27∶1。
4. 主题偏好独立保存于 `field-console-theme-pack-v1`。首屏恢复、快捷命令及顶栏使用同一白名单，旧偏好不会覆盖默认主题。抽屉沿用可拖拽分隔器，收起保留内容与筛选，再次展开恢复原高度。

---

# 01：Zinc 底色与强调色预设验收（2026-12-11）

本节记录历史版本。范围仅 01 的颜色、预设入口和相关文档；保留已验收的官方 shadcn/ui 布局与原语。共享 packages/tokens 和 02–04 本轮未改动；01 的 src/styles/accents.css 在共享官方主题副本之后叠加标准 zinc 与用户明确授权的品牌/语义颜色。

## 实现与复用

- html[data-accent] 提供 cobalt（默认）、signal、emerald、mono；深浅模式分别使用用户指定的精确色值。主色限于顶栏主控制、活动导航图标、Slider 填充、Switch 选中、焦点与主数据曲线。其他操作继续中性配色。
- 官方 CLI 新增 Popover 原语，源文件未修改，来源校验见 docs/shadcn-source.json。侧栏底部色点打开四个具名按钮；悬停/聚焦预览，点击/Enter 保存，关闭或离开恢复已提交选择。自动聚焦当前选项，避免打开菜单就预览第一项。
- contracts.ts 定义 AccentPreset/AccentOption 与动作；adapter.ts 统一提供选项、预览快照、提交与 localStorage 持久化。非法存储值回退 cobalt，禁用存储仍可在会话内使用。index.html 首屏提前恢复偏好，避免闪色。
- Recharts 主曲线随预设切换，面积渐变只用于数据区域（0.18 → 0）；参考通道为 cyan，emerald 下使用 amber，mono 下为灰色。四项指标分别使用主色、cyan、amber、emerald。
- Tooltip 保留官方颜色点，修正时间标题从实际帧 time 读取，避免把 Channel A 文本转数字产生 NaN。
- 连接在线/重连/断开分别为翡翠/琥珀/红；日志 INFO/WARN/ERROR 使用紧凑半透明蓝/黄/红徽章，时间戳保持灰色。急停为淡红底与红边；亮色文字调深到 #B91C1C，修复原浅红底上的 4.48:1 对比度不足。
- 模板 README 补充预设使用、扩展位置及 Adapter 接入约定。

## 复验结果

- npm run build 与 npm run typecheck 均通过，无 TypeScript 错误、无大包警告；7 项 Adapter 行为测试通过，新增预览不污染已提交偏好、提交清除预览的测试。
- Playwright + 本机 Edge，1920×1080，四套预设 × 深浅主题的 CSS 主色与曲线颜色核对通过，八种组合 axe 均 0 项违规；菜单打开态刷新后独立审查也为 0。
- 悬停预览不写存储、离开恢复、保存后刷新恢复、非法值默认回退、键盘 Enter 选择、Escape 关闭通过。390px 手机 Sidebar 内也可切换预设；桌面与手机无水平溢出。
- 实际执行 Mock 断开/重连，核对三种状态点颜色；模拟参数下发失败，确认 ERROR 徽章文字与半透明背景正确。
- 浏览器 pageerror 与 console warning/error 均为 0。已目视检查深浅色桌面与色点菜单截图。
- 沿用 frontend-design 与 web-design-guidelines 本地指引进行实现/复核。本轮未运行 Impeccable detector、屏幕阅读器、Safari/Firefox 或真实设备后端；未进入 Step 2。

截图：assets/01-shadcn-dark.png、assets/01-shadcn-light.png、assets/01-accent-picker.png。机器记录：assets/01-accent-results.json、assets/01-accent-semantics.json。下方为旧轮次历史。

---

# Step 1：原生 shadcn/ui 重构验收（2026-12-11）

本节是当前交付；下方旧设计记录仅作历史，不代表本轮实现。

## 来源与范围

通过官方 shadcn CLI 4.24.1 实际执行 init 与 add，选择 Radix / nova / neutral。组件、安装命令、源文件校验值及补丁记录见 docs/shadcn-source.json。布局组合参考官方 Playground 与 dashboard-01，没有声称套用了 satnaing/shadcn-admin（那属于尚未开始的 Step 2）。官方 MIT 许可随模板 public/licenses 分发。

旧的手写按钮/滑块/开关/确认框、SVG 波形和整套 app.css 已删除。当前为官方 Sidebar、Resizable、Tabs、ToggleGroup、Slider、Switch、Badge、Sheet、AlertDialog、ScrollArea、Command 与 Table 的组合；监测和四项 Sparkline 均为 ChartContainer + Recharts。所有 Mock 帧、参数草稿、日志、命令和页面动作都在 Adapter。

## 发现、修复与精修

- 用官方组件替换旧材质与自定义 Token；共享 tokens.css 只镜像 CLI 标准主题，不再维护旧 surface/well/工业橙系统。
- 修正 SidebarInset 已提供 main 而内部再次 main 的语义嵌套。
- 图表 Tabs 关联真实 TabsContent；参数与日志条件属于选择器，改用官方 ToggleGroup，避免无对应面板的 Tabs。
- 官方 Slider Root 的标签不会自动命名 Thumb，添加语义转发；ScrollArea Viewport 增加焦点和名称。仅这两个原语有最小无障碍补丁，没有改视觉或交互实现。
- CommandDialog 内正确组合 Command 根节点，避免 cmdk 缺少订阅上下文的运行错误；标题位于 main 内，消除游离语义内容。
- 手机参数 Sheet 使用足宽布局，Escape 关闭并明确恢复入口焦点。
- 调整提示文字对比度；参数组收紧间距；日志在 ScrollArea 内保留底部空间。
- 使用 React.lazy 拆分图表和命令面板；构建三份 JS 主块约 494 / 381 / 20 kB，无大包警告。

## 验证结果

- npm run build、npm run typecheck：通过；6 项 Adapter 行为测试通过，包含命令忙碌状态释放、参数失败草稿保留、重试和急停锁定。
- 新目录 .qa/shadcn-standalone 仅复制模板（不含父目录包），npm ci 与 build 通过。
- Playwright + 本机 Edge：深浅主题 axe 均 0 项违规；手机 axe 0 项；pageerror 与 console warning 均 0。
- 1920px、390px、320px 下 scrollWidth 等于视口宽度，无横向溢出。
- 启停、应用至 rev.2、急停确认与重置、波形/轨迹切换、日志 WARN+关键词过滤、复制、终端折叠、Ctrl+K 命令搜索、Sheet 与焦点恢复均通过。
- 页面实际包含 5 个 Recharts 图表及 3 个官方 Slider。
- 未执行屏幕阅读器软件、Safari/Firefox 或真实后端/硬件测试。没有发布或推送，没有进入 Step 2。

截图：assets/01-shadcn-dark.png、assets/01-shadcn-light.png、assets/01-shadcn-mobile.png。原始机器结果：assets/01-shadcn-results.json。root 已目视检查双主题桌面截图。

本轮按用户明确的新技术路线与本地 frontend-design / web-design-guidelines 指引完成组合、精修与检查。Impeccable 引擎此前不可用；没有声称运行或通过新的引擎 detector，也没有捏造新的 critique 分数。

---

# 01 Control Console 审查与精修

目标：`templates/01-control-console/src/App.tsx` 及其组件、样式、服务。范围仅为 Phase 2，02–04 未实现。

## 第二轮：按用户六项反馈深度精修

当前截图已覆盖为本轮最终 1920×1080 版本。此前章节保留为第一轮历史记录；当前结果以本节及 assets/01-refinement-results.json 为准。本轮使用 frontend-design 与 Impeccable polish 指引，没有另行启动 critique 或虚构新评分。context 启动仍因默认缓存权限失败，沿用本地规范降级流程。

| 用户反馈 | 实现 |
| --- | --- |
| 字体与密度 | 本地 @fontsource/inter 400/500/600 与 @fontsource/jetbrains-mono 400/500；正文 13px、标签 11–12px、等宽数据 12px、按钮 28–32px；构建输出包含 WOFF2/WOFF 和 OFL 许可 |
| 灰阶分层 | 新 surface-chrome Token；亮色 F3F4F6 / FAFAFA / FFFFFF；默认深色 0D0E11 / 13151A / 1B1E25；连接状态改为点+文字 |
| 控件 | 全局 6px 滚动条、透明轨道与 hover 滑块；终端 S/M/L 语义按钮；数字框隐藏浏览器箭头，slider/checkbox 自定义外观 |
| 层级与布局 | 仅顶部采集操作为实心强调色，Apply 为高对比中性按钮并移除外链图标；急停独立危险 Token；设置页紧凑双栏 |
| 提示 | 移入底部状态栏，单行省略且保留完整 title/live 消息，不覆盖日志 |
| 快捷键 | Space 启停、Ctrl/⌘+Enter 应用、Ctrl/⌘+J 展开终端，真实处理并展示 kbd；输入与确认框保留原生键盘语义 |

最终验证：

- 1920×1080 下参数面板 clientHeight 与 scrollHeight 均为 788px，所有控件完整可见，无需滚动；页面宽度等于 scrollWidth。
- 实际 body 为 Inter，数据为 JetBrains Mono，document.fonts.check 均通过，外链请求数为 0。
- 实心 primary 按钮数量为 1，Apply 高度为 32px，原生 select 数量为 0。
- Space、Ctrl+Enter、Ctrl+J 及 S/M/L 切换均通过浏览器操作验证。
- 浅色、深色、320px 窄屏 axe 均为 0 项违规；320px 无横向溢出；pageerror 为 0。
- 根目录 build、独立 typecheck 与 5 项 Adapter 行为测试通过；Token 副本一致。
- 目视检查了最终深浅桌面及设置截图；坐标文字根据 ResizeObserver 补偿 SVG 缩放，避免大屏粗大、小屏过小。

本轮未对真实屏幕阅读器、Safari/Firefox 或实际硬件做验证。原有本机预览服务被复用，未停止用户已经启动的服务。未提交或推送改动，未进入 Phase 3。

## 方法与执行限制

按本地 Impeccable 4.13.1 的 critique / polish playbook 执行；独立 Assessment A 评估设计与任务路径，Assessment B 收集检测与浏览器证据。A 未读取 B 的检测结果。首次审查通过真实 Edge 浏览器观察并操作；续作期间原浏览器工具撤回，后续浏览器验证使用本地 Playwright。

Impeccable context 首次执行因默认缓存目录权限失败，已按技能 fallback 直接读取 DESIGN.md、PRODUCT.md、craft-floor、operate、critique 和 polish。首次 detector 在可写缓存下因沙箱 DNS 失败。引擎可用性与后续浏览器检测结果在下方记录；未成功的检测不会标为通过。

## Critique

A 的初轮源码与交互结构评分为 33/40，属于 Good。此分数是精修前结果，不是全部修复后的重评分。

| 启发式 | 初轮分数 / 4 | 判断 |
| --- | --- | --- |
| 系统状态可见 | 3 | 连接、采集、修订和日志一致；抽屉内还需成功播报 |
| 真实任务语言 | 4 | 参数、单位、通道、急停与恢复关系清楚 |
| 用户控制与退出 | 4 | 保留草稿、取消、折叠、Escape 与返回路径 |
| 一致性与标准 | 4 | 统一 Token、图标与原生控件 |
| 错误预防 | 4 | 范围校验、确认、失败保留旧配置 |
| 识别优于记忆 | 3 | 任务分组清楚，需面向操作的帮助 |
| 灵活性与效率 | 3 | 日志筛选、预设高度与数字/滑块输入 |
| 简洁与视觉层级 | 3 | 分区明确；画布/侧栏高度需真实尺寸复验 |
| 错误恢复 | 3 | 确认框还需就地展示失败 |
| 帮助与文档 | 2 | 需要直接解释恢复、自动曝光与日志暂停 |

认知负荷低到中。主舞台、参数与事件围绕同一个会话，避免跨屏记忆。界面专业性来自坐标、测量单位、状态和可追溯命令，不依赖装饰性卡片。主要风险是低高度窗口中的可见空间，以及 modal 内反馈是否可感知。

## Polish：发现与修改

| ID | 级别 | 位置 | 修改与复验方式 |
| --- | --- | --- | --- |
| F1 | P2 | App.tsx 导航 | Monitor 同时恢复 grid，避免从 overview 返回后图标不匹配；源码检查 |
| F2 | P2 | app.css coarse 媒体查询 | 为分段按钮、日志级别和工具按钮补足 44px 命中区；源码及尺寸检查 |
| F3 | P2 | ControlPanel.tsx apply-status | 增加 polite 状态播报，使抽屉内同步成功可感知 |
| F4 | P2 | ConfirmDialog.tsx | 失败信息在顶层 dialog 内以 alert 展示；打开新操作清除过期反馈 |
| F5 | P3 | App.tsx 页脚 | 用本地 Console guide 替换通用 WebSocket 链接，解释参数、急停恢复、日志和键盘 |
| F6 | P2 | app.css tooltip | 终端 Tooltip 右对齐，修正原先隐藏 Tooltip 撑出页面的横向溢出 |
| F7 | P2 | app.css viewport | 画布按剩余高度收缩，保持坐标、角标和测量栏的关系；参数操作区 sticky |
| F8 | P1 | adapter.ts connect / stop | 急停锁定跨断连与重连保留；普通 stop 不解除锁定，只有 reset 恢复；行为测试通过 |
| F9 | P2 | App.tsx clear action | 清空日志增加二次确认；取消保留历史 |
| F10 | P2 | ControlPanel.tsx | 参数下发失败就地显示，避免 drawer 的 inert 使全局提示不可感知 |
| F11 | P3 | app.css 字号 | 终端、页脚辅助文字统一至 text-xs，不再使用 11px 正文 |
| F12 | P2 | app.css Tailwind source | 限定扫描模板 src，避免父目录或验证副本影响独立构建产物 |

Persona 路径：工程操作员能在参数、命令反馈与日志之间追踪一次操作；键盘用户可操作原生按钮、滑块、输入、开关及 dialog；错误路径保留草稿和服务端权威值，提供重试。

Questions skipped: 用户已明确授权本阶段 critique、polish 与问题修复，无需重复确认修复范围。

## 构建与独立运行

- 根目录 `npm run build`：通过，包含 Token 一致性检查、TypeScript 与生产构建。
- `npm run typecheck`：通过。
- `npm test`：5 项全部通过，覆盖断连恢复、非法参数与失败重试、急停锁定、取消请求、日志筛选与清空。
- 将模板复制至 `.qa/standalone-check`，未带根目录包；`npm ci` 与 `npm run build` 通过。模板 manifest 无 workspace 或 file 依赖。
- 未提交 Phase 2，未推送 GitHub。Phase 1 提交为 `5edbf84`。

## 浏览器与无障碍复验

使用本机 Edge headless + Playwright + axe-core 完成最终脚本，原始机器结果保留在 assets/01-browser-results.json：

| 检查 | 实测结果 |
| --- | --- |
| 1440×1000 | scrollWidth 1440，无页面横向/纵向溢出 |
| 1280×800 | scrollWidth 1280，无页面横向/纵向溢出 |
| 320×800 | scrollWidth 320，纵向自然滚动至 1173px，无横向溢出 |
| axe 浅色 / 深色 / 窄屏 | 0 / 0 / 0 项违规；不能代替人工读屏验收 |
| 浏览器异常 | pageerror 为 0 |
| 非法参数 | 聚焦 frequency-number，未提交非法数值 |
| 参数下发 | 修订号更新为 2 |
| 危险操作 | 确认初始焦点在 Cancel；急停后 Start 禁用并显示 Reset required |
| 日志 | WARN+clock 筛选命中；复制读取 786 个字符；确认清空后 0 条 |
| 抽屉 Escape | 关闭并恢复焦点至 Controls；再次打开草稿仍为 45 |

截图已归档：assets/01-desktop.png、01-dark.png、01-mobile.png、01-drawer.png。root 目视检查了桌面、深色、窄屏与抽屉。坐标刻度从初轮缩放后过小改为补偿 SVG 字号，窄屏减少刻度密度。

web-design-guidelines：已按随包 references/command.md 检查；重点修复清空确认、modal 内反馈、焦点恢复、触控尺寸、Tooltip 溢出、表单标签与错误关联。原生表单与对话框负责键盘行为；减少动效、深色 color-scheme、长内容换行与滚动区域均有实现。

本轮未进行真实设备、真实 HTTP/WebSocket、屏幕阅读器软件或 Safari/Firefox 验证；应用为可交互 Mock。200% 缩放未单独执行，已验证较窄的 320px 布局。没有未解决的已确认 P0/P1。

## 执行记录与限制

Impeccable 确定性 detector：已真实调用沙箱及升级权限版本。沙箱 DNS 失败，升级权限官方下载以 curl exit 56 / Connection was reset 失败，未得到扫描结果。因此 critique / polish 采用本地技能 playbook、独立源码审查、真实截图及 Playwright/axe 证据，不能称为 Impeccable detector 通过。未注入浏览器 overlay、未启动 live-server；未生成引擎 critique-storage 快照，审查历史保存在本文件。无忽略规则。验证浏览器已关闭。
