# Tool Workbench

双栏事件批处理工作台。Vite + React + strict TypeScript + Tailwind CSS，官方 shadcn/ui Radix / nova，沿用 01 的 Zinc 与四套强调色。Inter、JetBrains Mono 均本地打包。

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

没有 workspace、父目录、file: 依赖。按 Ctrl/⌘+Enter 执行任务；左下角色点支持悬停预览、点击保存。默认 Cobalt；偏好分别使用 `tool-workbench-shadcn-v1` 与 `tool-workbench-accent-v1` 存储。

## Mock 行为

处理 JSON 事件数组；校验模式保留原值，规范化模式整理大小写/空格，脱敏模式移除邮箱。重复 ID、缺失字段和无效邮箱产生逐行警告；非法 JSON、空数组和超过限制的输入阻止执行。异步阶段产生真实进度与日志，可取消，不提交半成品；完成后可恢复本会话历史、复制或下载 JSON。

## 接入后端

只替换 `src/services/adapter.ts`，导出符合 `WorkbenchAdapter` 的 `adapter`，保持 `contracts.ts` 和组件不变。

- `getSnapshot` 提供稳定不可变快照；`subscribe` 返回清理函数。
- `dispatch` 处理配置、预览/持久化、历史、执行、复制与导出；UI 不调用 fetch、业务 localStorage 或生成假数据。
- `run(signal)` 可替换为 HTTP 提交 + WebSocket/SSE 进度订阅，保留取消、忙碌保护、失败恢复与最终结果确认。网络 DTO、鉴权和地址转换都在 Adapter 内。
- 历史默认为会话内数据，真实持久化可在 Adapter 内增加；不要把密钥放进 Vite 客户端环境变量。
- 修改默认强调色：同步修改 Adapter 中 `accent = "cobalt"` 和 `index.html` 的首屏 `data-accent`/无效值回退。已有用户偏好优先，可清除对应 accent key 验证默认值。颜色值见 `src/styles/accents.css`。

官方原语直接复用 01 的 CLI 源组件；Select、Progress 使用 `npx shadcn@latest add select progress --yes` 安装。许可保存在 `public/licenses/`，来源与校验见模板库 `docs/shadcn-source.json`。剪贴板需 localhost/HTTPS 权限。
