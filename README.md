# UI Template Library

三套可独立提取的专业工具模板：Vite + React + TypeScript + Tailwind CSS，原生 shadcn/ui（Radix / nova）、Recharts，数据表使用 TanStack Table v8。Zinc 基底、深浅主题、四套强调色、语义配色与本地 Inter / JetBrains Mono 统一沿用已验收的 01。

01 已验收；02、03 已完成并分别提交，等待最终肉眼验收。未推送 GitHub；04 暂未安排。

## 选择模板

| 模板 | 定位与可用交互 | 接入说明 |
| --- | --- | --- |
| [01-control-console](templates/01-control-console) | 精密设备/任务控制台：实时双通道图表、参数下发、启停/急停、连接恢复、可折叠日志终端 | [README](templates/01-control-console/README.md) |
| [02-tool-workbench](templates/02-tool-workbench) | 双栏任务工具：JSON 输入、校验/规范化/脱敏、进度与取消、结构化/JSON/日志结果、历史恢复、复制/导出 | [README](templates/02-tool-workbench/README.md) |
| [03-data-dashboard](templates/03-data-dashboard) | 数据监控与管理：4 项 KPI/Sparkline、时间范围趋势、搜索/筛选/排序/分页、多选重试、CSV、详情编辑 Sheet | [README](templates/03-data-dashboard/README.md) |

### 01 · Control Console

![01 Control Console 深色预览](docs/reviews/assets/01-shadcn-dark.png)

[亮色预览](docs/reviews/assets/01-shadcn-light.png) · [配色选择器](docs/reviews/assets/01-accent-picker.png) · [审查记录](docs/reviews/01-control-console.md)

### 02 · Tool Workbench

![02 Tool Workbench 深色预览](docs/reviews/assets/02-dark.png)

[亮色预览](docs/reviews/assets/02-light.png) · [运行日志](docs/reviews/assets/02-logs.png) · [审查记录](docs/reviews/02-tool-workbench.md)

### 03 · Data Dashboard

![03 Data Dashboard 深色预览](docs/reviews/assets/03-dark.png)

[亮色预览](docs/reviews/assets/03-light.png) · [详情编辑](docs/reviews/assets/03-details.png) · [审查记录](docs/reviews/03-data-dashboard.md)

## 一行拉取到业务项目

将 YOUR_GITHUB_USERNAME/YOUR_REPOSITORY 替换为发布后的仓库地址，目录名可选择表格中的任一模板。当前尚未绑定 remote，因此这里保留明确占位符。

```sh
npx degit YOUR_GITHUB_USERNAME/YOUR_REPOSITORY/templates/02-tool-workbench ./frontend
```

Node.js ≥22.12，随后：

```sh
cd frontend
npm install
npm run dev
```

每个模板都有自己的 package.json、锁文件、字体、组件、样式和业务 Adapter，不依赖根目录 workspace、packages 或安装路径。直接 npm run build 会同时进行严格 TypeScript 检查与生产构建。

## 接入真实 HTTP / WebSocket

1. 保持 src/services/contracts.ts 的领域接口不变，只替换 src/services/adapter.ts 的实现。
2. 保留同名 adapter 导出、稳定的 getSnapshot()、subscribe() 清理函数和 dispatch()。在 Adapter 内处理 API 地址、鉴权、DTO 转换、验证、查询与持久化。
3. 把异步命令换成真实请求/订阅，传递 AbortSignal，成功确认后更新快照；失败保留可恢复的参数或草稿。具体命令见各模板 README。

组件只展示快照并发布动作。Mock、筛选、排序、分页、导出和业务副作用都在 Adapter，真实后端无需侵入 UI。示例端点不会收到网络请求；Mock 不能替代设备安全联锁或生产任务服务。

## 修改默认强调色

四套预设：cobalt（默认）、signal、emerald、mono。左下角色点支持悬停/键盘聚焦预览、点击/Enter 保存，主题与强调色分别持久化。

在单独提取的模板内，修改两处：

1. src/services/adapter.ts 中初始 accent = "cobalt"（01 为 storedAccent），改为目标预设。
2. index.html 中首屏 data-accent 和无效存储值回退的 cobalt，改成同一预设；保留四项允许列表。

已有偏好会覆盖默认值，验证时清除该模板的 accent key 或使用新浏览器会话：

| 模板 | 强调色偏好 key |
| --- | --- |
| 01 | field-console-accent-v1 |
| 02 | tool-workbench-accent-v1 |
| 03 | data-dashboard-accent-v1 |

品牌色值、Zinc 与语义颜色位于模板内 src/styles/accents.css。库内维护时编辑 packages/tokens/accents.css 后运行 npm run tokens:sync；tokens.css 保存官方主题变量框架。同步生成的样式随模板提交，提取后不再需要同步脚本。

## 本仓库预览与验证

先分别在模板目录执行一次 npm install。根目录没有 workspace 安装依赖。

```sh
npm run dev:01
npm run dev:02
npm run dev:03
```

在不同终端启动，分别使用 localhost:5173、5174、5175。

```sh
npm run tokens:sync
npm run tokens:check
npm run build
npm run typecheck
npm test
```

build/typecheck/test 会依次检查 01–03。02 的 5 项、03 的 7 项 Adapter 测试、独立副本构建、多主题 axe 与浏览器交互结果记录在 docs/reviews/；浏览器核验环境为本机 Edge，未声称覆盖真实后端或所有浏览器。

## 结构与来源

```text
packages/tokens/                官方主题框架 + 已验收 Zinc / accent / 语义色源
scripts/sync-tokens.mjs         同步、检查模板内独立样式副本
templates/01-control-console/
templates/02-tool-workbench/
templates/03-data-dashboard/
templates/04-project-showcase/  尚未实现的目录骨架
docs/reviews/                   审查、截图与机器结果
docs/shadcn-source.json         原语来源、CLI 命令与校验值
docs/skills.md                  本地技能安装说明，不分发技能副本
DESIGN.md                       全仓已锁定视觉体系
AGENTS.md                       工程、Adapter 和阶段约定
```

shadcn/ui 基础组件保留原生焦点、圆角和微阴影。03 仅参考[官方 dashboard-01](https://ui.shadcn.com/blocks/dashboard) 与 [shadcn-admin](https://github.com/satnaing/shadcn-admin) 的布局，没有复制其登录/鉴权/计费业务。字体与官方组件许可保存在各模板 public/licenses/。

项目源码的开源许可证由所有者决定，当前未代选；第三方许可不受根项目许可覆盖。验收后再设置 GitHub remote 并推送。
