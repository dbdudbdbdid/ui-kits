# 03 Data Dashboard 验收记录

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
