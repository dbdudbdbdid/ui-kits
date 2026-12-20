# Tool Workbench

双栏事件批处理工作台。Vite + React + strict TypeScript + Tailwind CSS，官方 shadcn/ui Radix / nova，复用 01 的三套完整主题。Inter、Source Serif 4 和 JetBrains Mono 均本地打包。

## 独立运行

```sh
npx degit dbdudbdbdid/ui-kits/templates/02-tool-workbench ./frontend
```

拉取后进入 frontend 目录，再执行下面的安装和运行命令。

Node.js ≥22.12，单独提取本目录后：

```sh
npm install
npm run dev
npm run build
npm run typecheck
npm test
```

没有 workspace、父目录、file: 依赖。Ctrl/⌘ + Enter 执行任务。高级选项中的记录上限支持拖动、方向键和直接输入，范围为 1–1000。历史抽屉可以恢复已完成的任务。

## 主题

- **Liquid Glass** 默认启用，沿用 01 的 `obsidian` 内部名称。银黑 SVG、玻璃切边、按钮和 42px 胶囊滑块随模板打包。
- **Editorial** 使用石膏底色、白色面板、Source Serif 4 标题和陶土色控件。
- **Swiss** 使用 6px 装配缝、3px 倒角、等宽大写标签和安全橙指示线。

顶栏可用鼠标或键盘选择主题。支持 View Transitions 时，点击位置是转场圆心。开启减少动态效果或缺少此 API 时直接切换。Motion 的共享背板只用于主题、导航和结果标签，读数不滚动。

偏好使用 `tool-workbench-theme-pack-v1`，不读取 01 的偏好或旧的深浅、强调色设置。存储不可用时，偏好只在当前页面生效。

## Mock 行为

处理 JSON 事件数组；校验模式保留原值，规范化模式整理大小写/空格，脱敏模式移除邮箱。重复 ID、缺失字段和无效邮箱产生逐行警告；非法 JSON、空数组和超过限制的输入阻止执行。异步阶段产生真实进度与日志，可取消，不提交半成品；完成后可恢复本会话历史、复制或下载 JSON。

## 接入后端

只替换 `src/services/adapter.ts`，导出符合 `WorkbenchAdapter` 的 `adapter`，保持 `contracts.ts` 和组件不变。

- `getSnapshot` 提供稳定不可变快照；`subscribe` 返回清理函数。
- `dispatch` 处理配置、主题持久化、历史、执行、复制与导出；UI 不调用 fetch、业务 localStorage 或生成假数据。
- `run(signal)` 可替换为 HTTP 提交 + WebSocket/SSE 进度订阅，保留取消、忙碌保护、失败恢复与最终结果确认。网络 DTO、鉴权和地址转换都在 Adapter 内。
- 历史默认为会话内数据，真实持久化可在 Adapter 内增加；不要把密钥放进 Vite 客户端环境变量。
- 通过 `errorField` 将错误关联到 `name`、`input` 或 `limit`，无对应字段时设为 `null`。`recordLimit` 提供范围和步长，`modes` 提供处理方式。
- 修改默认主题时同步更新 `adapter.ts` 的初始 `theme` 和 `index.html` 的首屏属性、主题色及保存值回退逻辑。

Slider、Toggle、ToggleGroup 直接复用 01 的官方 CLI 源组件。Select、Progress 使用 `npx shadcn@latest add select progress --yes` 安装。SelectContent 将可选的 `container` 传给 Radix Portal，确保选项列表留在主内容区，打开时背景控件不可聚焦。许可保存在 `public/licenses/`，来源与校验见模板库 `docs/shadcn-source.json`。剪贴板需 localhost/HTTPS 权限。
