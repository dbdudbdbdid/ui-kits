# UI Template Library

[ui-kits](https://github.com/dbdudbdbdid/ui-kits) 提供四套可独立提取的工具模板。每套都使用 Vite、React、TypeScript、Tailwind CSS 和原生 shadcn/ui（Radix / nova），内置 Zinc 深浅主题、四套强调色和本地 Inter / JetBrains Mono。图表使用 Recharts，数据看板的表格使用 TanStack Table v8。

## 选择模板

| 模板 | 定位与可用交互 | 接入说明 |
| --- | --- | --- |
| [01-control-console](templates/01-control-console) | 精密设备/任务控制台：实时双通道图表、参数下发、启停/急停、连接恢复、可折叠日志终端 | [README](templates/01-control-console/README.md) |
| [02-tool-workbench](templates/02-tool-workbench) | 双栏任务工具：JSON 输入、校验/规范化/脱敏、进度与取消、结构化/JSON/日志结果、历史恢复、复制/导出 | [README](templates/02-tool-workbench/README.md) |
| [03-data-dashboard](templates/03-data-dashboard) | 数据监控与管理：4 项 KPI/Sparkline、时间范围趋势、搜索/筛选/排序/分页、多选重试、CSV、详情编辑 Sheet | [README](templates/03-data-dashboard/README.md) |
| [04-robot-console](templates/04-robot-console) | 复合机器人控制台，支持移动底盘、固定单臂与移动双臂，集成 2D 导航、Three.js 实时 3D 视口、点动示教、协同任务和遥测诊断 | [README](templates/04-robot-console/README.md) |

### 01 · Control Console

![01 Control Console 深色预览](docs/reviews/assets/01-shadcn-dark.png)

[亮色预览](docs/reviews/assets/01-shadcn-light.png) · [配色选择器](docs/reviews/assets/01-accent-picker.png) · [审查记录](docs/reviews/01-control-console.md)

### 02 · Tool Workbench

![02 Tool Workbench 深色预览](docs/reviews/assets/02-dark.png)

[亮色预览](docs/reviews/assets/02-light.png) · [运行日志](docs/reviews/assets/02-logs.png) · [审查记录](docs/reviews/02-tool-workbench.md)

### 03 · Data Dashboard

![03 Data Dashboard 深色预览](docs/reviews/assets/03-dark.png)

[亮色预览](docs/reviews/assets/03-light.png) · [详情编辑](docs/reviews/assets/03-details.png) · [审查记录](docs/reviews/03-data-dashboard.md)

### 04 · Robot Console

默认以移动双臂 Mock 启动，无需连接设备。顶栏可切换为纯底盘或固定六轴臂，工作区随硬件配置变化。在 **Base** 中驾驶和规划航点，在 **Arms** 中点动、示教并查看夹爪与末端力，在 **Mission** 中运行巡检或双臂协同任务。

![04 Robot Console 移动双臂 3D 模型、相机画中画、力控工具与实时遥测](docs/reviews/assets/04-arms-3d.png)

Three.js 根据安装位置和连杆长度在本地生成模型，可与相机画面互换。无需下载 URDF、STL 或外部纹理。WebGL2 不可用时自动切换到二维视图。

[导航地图](docs/reviews/assets/04-dark.png) · [协同任务与航点](docs/reviews/assets/04-mission.png) · [亮色预览](docs/reviews/assets/04-light.png) · [审查记录](docs/reviews/04-robot-console.md)

单独拉取 04 到新目录即可使用内置仿真。

```sh
npx degit dbdudbdbdid/ui-kits/templates/04-robot-console ./frontend
```

## 一行拉取到业务项目

04 的命令见[机器人控制台预览](#04--robot-console)。拉取其他模板时，将下方命令中的 `02-tool-workbench` 换成所需目录名，例如 `01-control-console` 或 `03-data-dashboard`。

```sh
npx degit dbdudbdbdid/ui-kits/templates/02-tool-workbench ./frontend
```

Node.js ≥22.12，随后：

```sh
cd frontend
npm install
npm run dev
```

每个模板都有自己的 package.json、锁文件、字体、组件、样式和业务 Adapter，不依赖根目录 workspace、packages 或安装路径。直接 npm run build 会同时进行严格 TypeScript 检查与生产构建。

## 接入真实 HTTP / WebSocket

1. 保持 `src/services/contracts.ts` 的领域接口不变。01–03 可直接替换 `src/services/adapter.ts`，04 可单独替换对应的传输适配器。
2. 保留同名 adapter 导出、稳定的 getSnapshot()、subscribe() 清理函数和 dispatch()。在 Adapter 内处理 API 地址、鉴权、DTO 转换、验证、查询与持久化。
3. 把异步命令换成真实请求/订阅，传递 AbortSignal，成功确认后更新快照；失败保留可恢复的参数或草稿。具体命令见各模板 README。

### 04 机器人接入

默认使用 `mockAdapter.ts` 本地仿真。点击顶栏主机名即可选择 ROSBridge 或 Custom WS 并填写地址。要更改启动时的连接方式，可在模板的 `.env.local` 配置以下变量，然后重启 Vite。

| 模式 | 启动配置 | 适配器与接入点 |
| --- | --- | --- |
| Mock | `VITE_ROBOT_PROTOCOL=mock` | `mockAdapter.ts` 提供底盘、机械臂与协同任务仿真，`manipulation.ts` 定义硬件预设 |
| ROSBridge | `VITE_ROBOT_PROTOCOL=rosbridge`，`VITE_ROS_URL=ws://localhost:9090` | `rosbridgeAdapter.ts` 映射地图、里程计、激光、速度、位姿和双臂关节状态，动作与急停需对接机器人端网关 |
| Custom WS | `VITE_ROBOT_PROTOCOL=ws`，`VITE_WS_URL=ws://localhost:8000/robot` | `wsAdapter.ts` 收发 JSON 命令与状态，网关按 `RobotCapabilities` 返回硬件配置及对应的机械臂反馈 |

保留 `contracts.ts` 的 `RobotAdapter` 契约与 `adapter.ts` 的统一导出。接实机前，按[机器人接入指南](templates/04-robot-console/README.md)核对坐标系、急停服务、动作取消和状态回执。网页急停可立即锁定本地命令，实机仍需控制器独立处理失联停车和硬件急停。

## 修改默认强调色

四套预设：cobalt（默认）、signal、emerald、mono。左下角色点支持悬停/键盘聚焦预览、点击/Enter 保存，主题与强调色分别持久化。

在单独提取的模板内，修改两处：

1. 将 `src/services/adapter.ts` 中的默认预设 `cobalt` 改为目标值（01 为 `storedAccent`，04 的回退值位于 `src/services/mockAdapter.ts`）。
2. index.html 中首屏 data-accent 和无效存储值回退的 cobalt，改成同一预设；保留四项允许列表。

已有偏好会覆盖默认值，验证时清除该模板的 accent key 或使用新浏览器会话：

| 模板 | 强调色偏好 key |
| --- | --- |
| 01 | field-console-accent-v1 |
| 02 | tool-workbench-accent-v1 |
| 03 | data-dashboard-accent-v1 |
| 04 | robot-console-accent-v1 |

品牌色值、Zinc 与语义颜色位于模板内 src/styles/accents.css。库内维护时编辑 packages/tokens/accents.css 后运行 npm run tokens:sync；tokens.css 保存官方主题变量框架。同步生成的样式随模板提交，提取后不再需要同步脚本。

## 本仓库预览与验证

先分别在模板目录执行一次 npm install。根目录没有 workspace 安装依赖。

```sh
npm run dev:01
npm run dev:02
npm run dev:03
npm --prefix templates/04-robot-console run dev -- --port 5176
```

在不同终端启动，01–04 分别使用 5173、5174、5175、5176 端口。

```sh
npm run tokens:sync
npm run tokens:check
npm run build
npm run typecheck
npm test
```

根目录的 build、typecheck 和 test 依次检查 01–03。04 可在仓库根目录单独验证。

```sh
npm --prefix templates/04-robot-console run build
npm --prefix templates/04-robot-console run typecheck
npm --prefix templates/04-robot-console test
```

各模板的独立构建、Adapter 测试、axe 检查和浏览器交互结果见 [docs/reviews](docs/reviews/)。

## 结构与来源

```text
packages/tokens/                官方主题框架 + 已验收 Zinc / accent / 语义色源
scripts/sync-tokens.mjs         同步、检查模板内独立样式副本
templates/01-control-console/
templates/02-tool-workbench/
templates/03-data-dashboard/
templates/04-robot-console/
templates/04-project-showcase/  尚未实现的目录骨架
docs/reviews/                   审查、截图与机器结果
docs/shadcn-source.json         原语来源、CLI 命令与校验值
docs/skills.md                  本地技能安装说明，不分发技能副本
DESIGN.md                       全仓已锁定视觉体系
AGENTS.md                       工程、Adapter 和阶段约定
```

shadcn/ui 基础组件保留原生焦点、圆角和微阴影。03 仅参考[官方 dashboard-01](https://ui.shadcn.com/blocks/dashboard) 与 [shadcn-admin](https://github.com/satnaing/shadcn-admin) 的布局，没有复制其登录/鉴权/计费业务。字体与官方组件许可保存在各模板 public/licenses/。

项目源码的开源许可证由所有者决定，当前未代选；第三方许可不受根项目许可覆盖。源码在 GitHub 公开维护，模板可通过上面的 degit 命令独立提取。
