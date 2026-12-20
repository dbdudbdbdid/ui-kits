# Control Console — native shadcn/ui

Vite + React + TypeScript + Tailwind CSS，官方 shadcn/ui（Radix / nova，模板本地主题）与 Recharts。字体 Inter、Source Serif 4、JetBrains Mono 和 Motion 均由本地构建提供。

## 独立运行

```sh
npx degit dbdudbdbdid/ui-kits/templates/01-control-console ./frontend
```

拉取后进入 frontend 目录，再执行下面的安装和运行命令。

Node.js ≥22.12。将本目录 degit 到任意新项目后：

```sh
npm install
npm run dev
npm run build
npm run typecheck
npm test
```

没有 workspace、file: 或父目录运行依赖；主题文件已经保存在本模板内。生成组件配置为 components.json。

## 组件来源

官方 CLI 4.24.1：

```sh
npx shadcn@latest init --base radix --preset nova --template vite --yes
npx shadcn@latest add sidebar resizable tabs slider switch badge chart card input label separator tooltip sheet alert-dialog scroll-area toggle-group command collapsible table --yes
npx shadcn@latest add popover --yes
```

src/components/ui 是官方源组件；src/components/console 与 App.tsx 只负责组合。没有登录、鉴权和模板示例业务。原始来源与组件校验值记录在模板库 docs/shadcn-source.json。

## 主题与交互

顶栏选择主题，或按 Ctrl/⌘ + K 输入主题名并回车。三套主题共享同一份会话、草稿和日志。旧的深浅与四色偏好不影响本模板。

| 主题 | 版式与图表 |
| --- | --- |
| Liquid Glass（默认，偏好键 obsidian） | 银黑光弧、半透明烟熏玻璃模块、内嵌数值的胶囊滑块和琥珀主通道 |
| Editorial | 暖白纸面，12px 间距，Source Serif 4 标题，陶土色主曲线 |
| Swiss | 6px 装配缝和 3px 微倒角，铝灰面板、等宽标签与直线波形 |

- `src/services/contracts.ts` 定义 `ThemePack`。在 Adapter 调用 `dispatch({ type: "theme", value: "editorial" })` 可切换偏好。浏览器使用 `field-console-theme-pack-v1`，禁用存储时只在当前会话生效。
- `index.html` 负责首屏恢复，`src/styles/themes.css` 在共享样式副本之上覆盖 shadcn 角色。修改初始主题时同步调整首屏标签、脚本和 `adapter.ts` 默认值。
- `src/components/console/transitions.tsx` 统一处理过渡。点击以指针为圆心，键盘激活以按钮中心为圆心。系统要求减少动态效果或浏览器缺少 View Transitions 时直接切换。
- 拖动分隔线调整参数栏与终端。Ctrl/⌘ + J 收起或恢复终端。窄屏通过右上角按钮打开参数面板。

## Liquid Glass

第一套主题沿用 `obsidian` 存储键。导航、顶栏、信号监视器、四个指标卡、参数区和终端使用 `.crystal-module`。模块间距 10px，大模块圆角 18px，指标卡圆角 16px。深色玻璃的三段不透明度为 28%、36%、26%。18px 背景模糊只作用于模块背后的光带，前景沿用独立的 `.crystal-btn` 与胶囊滑块样式。

`src/index.css` 中的 `.smoked-stage` 使用随包内联的 `src/styles/silver-studio.svg`。三道弧面在 `#080A0F` 底色上延伸。修改 SVG 渐变的中心、尺度和色标即可调整光弧的位置、宽度和亮度。切到其他主题时卸载底幕。浏览器不支持背景模糊时使用深色衬底。

`src/components/CrystalSlider.tsx` 组合现有 shadcn Slider。Radix 提供指针捕获、方向键步进、Home / End 和读屏语义。整条 42px 高的胶囊均可拖动，44px 是最小值时的视觉宽度，刻度映射仍覆盖完整参数范围。数值与单位放在胶囊内。自动曝光开启时 Exposure 只读，关闭后可手动调节。Editorial 和 Swiss 保留独立数字输入框与拖动气泡。

## 控件反馈

- `src/styles/crystal.css` 中的 `.crystal` 仅用于主控制、主题底座、关键按键和拖动读数。灯芯随运行与未应用状态更新。
- `AnimatedNumber` 复用固定宽度的等宽数字位。Editorial 和 Swiss 支持精确数字输入与带单位的浮动读数。启用系统减少动态效果时取消翻滚、位移和波纹。
- 声音每次加载默认关闭。顶栏扬声器按钮在用户主动开启后才创建 Web Audio 上下文。`src/services/soundEngine.ts` 仅合成短促的滤波噪声，跨刻度反馈最短间隔 55ms。静音或最后一个订阅退出后释放音频资源。没有音频文件或外部音频请求。
- `ConsoleUI.sound` 表示本次会话的开关状态，`dispatch({ type: "sound", value: true })` 在用户手势中调用。滑块发出的草稿使用 `source: "slider"`，手输数值不触发刻度音。

## 后端接入

只替换 src/services/adapter.ts，继续导出符合 ConsoleAdapter 的 adapter。contracts.ts 与界面无需修改。

- getSnapshot 返回稳定的不可变快照；数据变化时生成新对象并通知 subscribe，最后一个订阅取消时释放 WebSocket/定时器。
- dispatch 接收 ConsoleAction；参数草稿、失败消息、日志筛选及所有按钮命令在 Adapter 内处理。
- connect/start/stop/apply/reset/emergencyStop 替换为真实 HTTP/WebSocket 命令，传递 AbortSignal；先验证设备确认，再更新权威状态。失败保留原参数和草稿，抛出可恢复 Error。
- telemetry.frames 提供两个通道及温度/计数历史，UI 使用 Recharts 显示，不能在图表组件生成业务数据。
- 鉴权、DTO 校验、重试、地址拼接、持久化都留在 Adapter；客户端环境变量不能放秘密。

默认模拟器不连接显示的 IP。急停锁定必须 reset 才能解除，断连重连不能绕过；它不是硬件安全联锁。剪贴板需 localhost/HTTPS 权限。

快捷键：Space 在非控件焦点下启停；Ctrl/⌘+Enter 应用参数；Ctrl/⌘+J 切换终端；Ctrl/⌘+K 搜索动作；Ctrl/⌘+B 为官方 Sidebar 开关。确认框打开时不执行全局命令。
