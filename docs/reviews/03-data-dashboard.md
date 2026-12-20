# 03 · Data Dashboard 三主题验收

仅以 01 Control Console 为视觉基准。以下截图来自独立副本的生产构建，视口为 1920 × 1080，默认展示 30 天趋势和每页 8 条投递记录。

[Liquid Glass](assets/03-liquid-glass.png) · [Editorial](assets/03-editorial.png) · [Swiss](assets/03-swiss.png) · [布局和 axe 结果](assets/03-themes.json) · [交互与对比度抽检](assets/03-interactions.json)

## 主题与数据

- 从 01 复用主题切换、导航、玻璃切边、模块、按键与分段指示器。两个模板的 `silver-studio.svg` 一致。Liquid Glass 保留 18px 背景模糊和 10px 间距，KPI、图表和表格内层透明。Editorial 使用本地 Source Serif 4、暖白卡片、12px 间距与宽松行距。Swiss 使用 6px 装配缝、3px 倒角、等宽大写表头与安全橙选中态。
- `contracts.ts` 与 `adapter.ts` 保持查询、排序、跨页选择、聚合、重试、草稿与导出的业务边界。主题偏好独立存入 `data-dashboard-theme-pack-v1`。Liquid Glass 沿用 01 的内部键 `obsidian`。读数采用本地 JetBrains Mono 和等宽数字，无滚轮动画。
- 保留原始 Mock 数据。默认 30 天窗口中的活跃路由数一直为 17，所以该迷你图为水平线。切到 90 天可看到路由数量变化。

## 审查与修正

- `src/components/dashboard/transitions.tsx:24` 和 `:68` · 分段选择复用 Motion 共享指示器。记录到的圆形转场与点击坐标均为 (979, 38)。键盘切换、刷新持久化、减少动效、无 View Transitions API 时的直接切换均通过。切换保留筛选和草稿。
- `src/components/dashboard/charts.tsx:43` 和 `:65` · 浅色主题让主线与网格交界处留出细窄纸色间隔，避免网格影响曲线辨识，提示框仍只含两个数据系列。逐条检查 Recharts 路径，Swiss 的 4 条迷你趋势和 2 条主曲线均为直线插值，其余两套为平滑曲线。
- `src/components/dashboard/deliveries.tsx:311` 和 `src/styles/dashboard.css:704` · 修复窄屏复选框与端点重叠，以及 Swiss 在 980px 显示长端点时的溢出。表格可用宽度不超过 950px 时按字段换行，保留排序、选择与分页。另在 320 至 1440px 的 11 种视口宽度复测超长端点。
- `src/App.tsx` · 独立截图复核发现 320px 下会话说明截断。缩短窄屏提示，并在三套主题检查页脚实际文本宽度。
- `src/components/dashboard/details.tsx:41` 和 `:64` · 复测端点校验失败后的字段焦点、保留未保存编辑、保存、Esc 关闭和行焦点恢复。浏览器回归还覆盖双轴提示、时间范围、状态与关键词组合筛选、空态恢复、数字排序、8/16/32 条分页、跨页勾选、批量重试与 CSV 内容。

## 验证结果和边界

Windows，Node.js 24.21.0，npm 11.19.0，Vite 8.4.2，无头 Edge 159.0.4402.55，axe-core 4.14.1。

- TypeScript、生产构建、8 项单元测试与 03 共享样式校验全部通过。复制到仓库外的空目录，排除 node_modules、dist、.git 和 .env.local 后运行 `npm install --prefer-offline --no-audit --no-fund` 和 `npm run build` 成功。npm 提示 esbuild 安装脚本未列入允许清单，未修改安装策略。
- 在独立生产包上检查三套主题、1920 × 1080、390 × 844、320 × 844 三种尺寸及总览、筛选多选、详情、放弃修改确认、空态五个场景。45 次 axe 扫描均为 0 违规，未禁用规则。未出现横向溢出、外部资源请求、失败请求或脚本错误。桌面三套主题均完整显示 8 条记录与分页，无额外纵向滚动。
- axe 无法自动判定所有透明叠层的对比度。额外在 1920、1366、1024、390 和 320px 下采样 Liquid Glass 的 564 处可见文字，最低 4.501∶1。三套主题共采样 40,631 个曲线位置，最低 3.073∶1。数据仅代表测试视口和测量位置。
- 按 frontend-design、Impeccable 本地指引和 web-design-guidelines 复核。Impeccable 命令引擎在当前会话不可用，采用本地规则、独立截图审查与浏览器验证。未覆盖其他浏览器内核、实体手机或读屏软件。

---

# 03 Data Dashboard 验收记录（历史版本）

日期：2026-12-11。范围为 03 独立模板；01 已验收，02 已单独提交。没有登录、鉴权、计费或 04 页面。

## 设计与工程

沿用 01 的 Radix / nova、Zinc、四套强调色和语义色、本地 Inter / JetBrains Mono。布局参考官方 dashboard-01 与 shadcn-admin 的 KPI → 趋势 → 记录工作流，没有复制其业务实现。官方原语复用 01，Checkbox/DropdownMenu 通过 CLI 安装后只保留实际使用的组件，来源与校验见 docs/shadcn-source.json。

Recharts 绘制真实 Mock 历史 KPI Sparkline、带 0.18→0 面积填充的投递量，以及带独立右轴的失败量；7/30/90 天切换同时更新历史聚合与环比。TanStack Table 8.21.3 受控排序、分页及选择；manualFiltering/manualSorting/manualPagination 使数据查询与校验完全留在 Adapter，便于替换服务端分页。

数据契约不依赖 TanStack 或网络 DTO。adapter.ts 提供 86 条本地投递记录、历史序列、筛选/排序/分页、跨页选择、批量重试、草稿验证、保存、CSV 序列化/公式转义/下载与偏好存储。异步操作支持 AbortSignal，取消不提交，finally 清理 pending。Mock 只更新会话内数据。

## 审查与修复

- deliveries.tsx：可访问名称必须包含可见端点文字，修复 label-content-name-mismatch；端点、记录 ID、状态、延迟、时间均等宽。行同时支持鼠标、Enter/Space，并保留独立具名按钮和 Checkbox。
- adapter.ts：TanStack 翻页回传 pageIndex 与相同 pageSize，原逻辑每次重设页码；改为仅真正改变 pageSize 才返回第一页，并补充 Adapter 回归断言。
- details.tsx：受控 Sheet 没有原生 Trigger，关闭后默认焦点未回到表格；按稳定领域 ID 恢复至原行，若行已不在当前页则恢复搜索入口。浏览器验证通过。
- details.tsx：未保存草稿关闭时使用 AlertDialog 保护；提交失败保留权威记录及草稿，显示字段级错误；保存期间锁定重复动作。
- charts.tsx：Sparkline 使用实际数据域，成功率微幅变化能读出；固定左右轴含义、单位与颜色，避免误读失败量。
- 表格采用紧凑行高和内部横向滚动，窄屏不把整个页面撑宽；空筛选提供 Reset filters；批量动作显示选择数，禁用无可重试项。
- 依 frontend-design、Impeccable craft-floor/polish 与 web-design-guidelines 固定版本完成代码/截图复核。用户既定视觉优先，没有另建配色体系。

## 验证结果

- npm run build 与 npm run typecheck 通过，无类型错误或大包警告。
- 7 项 Adapter 测试通过：组合查询/页码边界、排序/跨页选择、批量重试、失败草稿/保存/丢弃保护、AbortSignal、时间范围聚合/CSV 转义、预设预览隔离。
- .qa/standalone-03 仅复制模板、不含 node_modules，npm ci 与 build 通过；最终 UI 修复也在副本重新 build 通过，无父目录运行依赖。
- 本机 Edge + Playwright，1920×1080：深浅 × 四套强调色的 8 个独立 context，axe 均 0 项违规；详情 Sheet 打开态及 390px 手机也为 0。
- 已验证时间范围、关键词/状态组合、列排序、翻页与每页条数、当前页多选、批量重试与真实 CSV 下载、行键盘打开、详情保存、关闭焦点恢复、未保存确认、空状态与刷新。
- 预设悬停不写存储、点击保存及刷新恢复通过。1920/390/320px 均无页面横向溢出。
- pageerror 与 console warning/error 均为 0。已目视检查双主题桌面和详情截图。

截图：assets/03-dark.png、03-light.png、03-mobile.png、03-details.png。机器记录：assets/03-results.json。

## 限制与来源

Impeccable 引擎因未安装和默认缓存不可写未运行；按技能降级要求读取项目上下文及 craft/polish 规范，没有声称 detector 或评分通过。未执行真实屏幕阅读器、Safari/Firefox 或真实后端测试。未发布或推送。

- https://ui.shadcn.com/blocks/dashboard
- https://github.com/satnaing/shadcn-admin
- https://tanstack.com/table/v8/docs/guide/pagination
