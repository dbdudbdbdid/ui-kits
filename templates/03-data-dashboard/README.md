# Data Dashboard

事件投递监控与管理看板。Vite + React + strict TypeScript + Tailwind CSS；原生 shadcn/ui Radix / nova + Zinc，Recharts 与 TanStack Table **8.21.3**。沿用 01 的四套强调色、语义色及本地 Inter / JetBrains Mono。

## 独立运行

```sh
npx degit dbdudbdbdid/ui-kits/templates/03-data-dashboard ./frontend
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

没有 workspace、父目录或 file: 依赖。左下角色点支持悬停预览、点击保存；默认 Cobalt。独立使用 `data-dashboard-shadcn-v1` 与 `data-dashboard-accent-v1` 偏好键。

## 功能

四项 KPI 与真实历史 Sparkline，7/30/90 天趋势、图表 Tooltip、关键词与状态组合筛选、排序、分页、跨页多选、批量重试和 CSV 导出。点击任意记录或聚焦行按 Enter 打开详情 Sheet；编辑端点、Owner、状态及备注，关闭未保存草稿时二次确认。

示例为本地事件投递数据，不连接显示的端点。批量重试真实更新选中失败/待处理记录的状态、尝试次数与延迟；历史 KPI 是对应时间窗口的独立聚合，不假装与演示重试实时联动。刷新读取同一会话 Mock。所有业务修改仅在当前会话保留。

## 接入真实后端

只替换 `src/services/adapter.ts`，继续导出符合 `DashboardAdapter` 的 `adapter`；`contracts.ts` 与 UI 调用方式不变。

- `getSnapshot` 返回稳定不可变快照，`subscribe` 返回取消函数；连接关闭后释放订阅。
- TanStack 表格使用 `manualFiltering/manualSorting/manualPagination`，查询状态与页数据均来自 Adapter。将 `Query` 转为 HTTP 参数、解析 DTO、处理鉴权/错误，返回 `rows`、`matching`、`pageCount` 等快照字段即可，组件无需改分页逻辑。
- `refresh/save/retry` 传递 `AbortSignal`，保留 pending、校验、错误恢复与请求确认后提交。选择与草稿只使用稳定领域 ID。
- `range/trend/metrics` 可替换为聚合 API；保留指标含义、环比方向和单位。
- CSV 筛选、选择、序列化、公式转义和下载均由 Adapter 处理。真实大批量导出可直接返回服务端文件。
- 默认强调色同时修改 Adapter 初始 `accent = "cobalt"`、`index.html` 首屏 `data-accent` 与无效偏好回退值；已保存偏好优先。颜色配置见 `src/styles/accents.css`。

布局参考官方 [dashboard-01](https://ui.shadcn.com/blocks/dashboard) 与 [shadcn-admin](https://github.com/satnaing/shadcn-admin)。没有复制其示例业务、登录、鉴权或计费页；基础原语来自 shadcn 官方 CLI，来源与 SHA-256 见模板库 docs/shadcn-source.json。所用第三方许可随 `public/licenses/` 保留，模板源码许可证由仓库所有者决定。
