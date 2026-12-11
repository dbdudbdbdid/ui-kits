# Control Console — native shadcn/ui

Vite + React + TypeScript + Tailwind CSS，官方 shadcn/ui（Radix / nova，模板本地 zinc 配色）与 Recharts。字体 Inter / JetBrains Mono 本地打包。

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

## 强调色预设

左侧栏底部主题按钮旁的色点打开四套预设：Cobalt（默认）、Signal、Emerald、Monochrome。悬停或键盘聚焦实时预览，点击或 Enter 保存；离开/关闭后恢复已保存配色。主题与强调色分别持久化，存储不可用时仍可在当前会话切换。

`src/styles/accents.css` 通过 `html[data-accent]` 覆盖标准 shadcn zinc 变量与图表、日志语义色，不改基础组件。`src/styles/tokens.css` 保留共享官方主题副本；独立提取本目录无需同步根目录。新增品牌时同时修改 `AccentPreset`、Adapter 的 `accentPresets`、`accents.css` 和 `index.html` 首屏允许列表。偏好加载、预览与保存动作由 Adapter 统一处理；首屏脚本仅提前恢复主题，避免闪色。

## 后端接入

只替换 src/services/adapter.ts，继续导出符合 ConsoleAdapter 的 adapter。contracts.ts 与界面无需修改。

- getSnapshot 返回稳定的不可变快照；数据变化时生成新对象并通知 subscribe，最后一个订阅取消时释放 WebSocket/定时器。
- dispatch 接收 ConsoleAction；参数草稿、失败消息、日志筛选及所有按钮命令在 Adapter 内处理。
- connect/start/stop/apply/reset/emergencyStop 替换为真实 HTTP/WebSocket 命令，传递 AbortSignal；先验证设备确认，再更新权威状态。失败保留原参数和草稿，抛出可恢复 Error。
- telemetry.frames 提供两个通道及温度/计数历史，UI 使用 Recharts 显示，不能在图表组件生成业务数据。
- 鉴权、DTO 校验、重试、地址拼接、持久化都留在 Adapter；客户端环境变量不能放秘密。

默认模拟器不连接显示的 IP。急停锁定必须 reset 才能解除，断连重连不能绕过；它不是硬件安全联锁。剪贴板需 localhost/HTTPS 权限。

快捷键：Space 在非控件焦点下启停；Ctrl/⌘+Enter 应用参数；Ctrl/⌘+J 切换终端；Ctrl/⌘+K 搜索动作；Ctrl/⌘+B 为官方 Sidebar 开关。确认框打开时不执行全局命令。
