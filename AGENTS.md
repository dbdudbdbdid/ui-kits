# 仓库协作约定

## 范围与验收

本文件适用于整个仓库。开始工作先读 DESIGN.md、README.md、docs/skills.md。

- 01-control-console 已验收，其 Zinc + 四套强调色 + 语义配色与原生 shadcn/ui 交互是全仓标杆。
- 当前 Step 2 为 02-tool-workbench 与 03-data-dashboard，按该顺序完成、验证、各自提交并汇报。两者最终由用户肉眼验收后再推送。
- 04-project-showcase 未获本轮实现授权，不因为已有基础就顺手扩展。
- 不主动发布、推送 GitHub 或代选项目开源许可证；发布前保留明确用户验收门禁。

## 技术与自包含

- 固定 Vite + React + strict TypeScript + Tailwind CSS + lucide-react。
- 全部基础控件使用官方 shadcn/ui Radix / nova；保留官方圆角、微阴影、焦点与弹层行为。图表用 Recharts；03 表格用 TanStack Table v8。禁止另造 Slider、Switch、Select、Sheet、Resizable 或粗糙 SVG 折线图；不得显示原生 select 替代官方 Select。
- 每个 templates/<name> 是可独立提取的应用，包含自己的 package.json、锁文件、字体、样式和组件。禁止依赖根 workspace 包、file: 或父目录运行时路径。
- 共享源码为 packages/tokens/tokens.css 与 accents.css，经 npm run tokens:sync 生成已实现模板的 src/styles/ 副本并提交；npm run tokens:check 阻止漂移。独立提取后无需同步脚本。
- 新模板优先复用已验收的官方原语；需要新增时使用官方 CLI，保留来源/许可与校验记录。删除未使用的示例业务和原语，不预建大型框架。
- 必须真实 dev/build/typecheck/test；不得通过 any、忽略类型、空实现或跳过检查让构建变绿。

## 已锁定设计

1. 严格遵循 DESIGN.md 的 Zinc、Inter/JetBrains Mono、cobalt/signal/emerald/mono 与语义色。默认 dark + cobalt，每个模板同位置的四点选择器可预览/保存，偏好相互隔离。
2. 只在主动作、活动导航、Slider/Switch、焦点和数据图用品牌色，不大面积铺色。仅数据面积图允许 0.18→0 渐变。禁止额外装饰渐变、霓虹、玻璃卡片、重阴影或手绘材质；允许官方原语默认微阴影和遮罩。
3. 状态固定 emerald / amber / red，日志固定柔和 INFO 蓝、WARN 琥珀、ERROR 珊瑚红，不能随品牌预设改变语义。状态、趋势必须有明确文字/单位，不能仅靠颜色。
4. 所有业务值、状态、日期、时间戳、日志与代码使用等宽 data-font 和 tabular-nums；字体本地打包，禁止依赖外链 CDN 回退。
5. 页面无装饰 Emoji、Lorem ipsum、空洞营销文案、伪造背书或无作用按钮。业务数据与趋势必须来自 Adapter。
6. 颜色、字体及语义角色进入统一源并同步，间距/圆角用 Tailwind/shadcn 标准值，不建立 surface-* / well-* 等平行变量体系。
7. 语义元素优先；图标按钮具名、字段有 label、可见焦点、完整键盘路径及关闭后焦点恢复。危险/丢弃操作需确认或明确撤销路径。
8. 实现 loading/empty/error/pending/disabled、窄屏、减少动效、长内容与可恢复失败，不用一张截图替代真实交互。

## Adapter 契约

- contracts.ts 仅领域类型与稳定接口，不依赖后端 DTO、网络库或表格库。
- adapter.ts 导出唯一业务边界：Mock 数据、查询筛选/排序/分页、验证、草稿、业务命令、持久化、导出、订阅和其他业务副作用。
- 组件/hooks 不内联业务假数据，不直接 fetch 或读写业务 localStorage。组件可管理纯显示焦点/展开等状态，纯 UI 格式化可留在 UI；首屏 index.html 允许提前恢复主题偏好以免闪色。
- TanStack 采用受控 manual 模式，查询与页结果在 Adapter。切真实 HTTP/WebSocket 后只替换 adapter.ts，保持接口与组件调用不变。
- Promise 操作支持 AbortSignal，订阅返回清理函数。失败保留可显示且可恢复的错误与草稿，不提交半成品；Mock 命令真实更新本地权威状态。
- UI 不负责鉴权、地址拼接、DTO 转换或服务端重试策略。

## 技能、验证与提交

- 先读适用的本地 SKILL.md。frontend-design 用于实现，Impeccable 用于审查/精修，web-design-guidelines 检查前读取其 references/command.md。
- 用户已确定技术路线、视觉、布局和当前范围，不重复请求确认。引擎不可用时按技能降级，并在报告中明确实际执行情况。
- 每个模板独立运行 build、typecheck、Adapter 测试、独立副本安装/构建、四套预设 × 深浅模式 axe，并检查桌面/窄屏、键盘、焦点、状态、长内容及浏览器错误。
- 审查写入 docs/reviews/<template>.md，包含环境、问题位置、修改、复验与未执行项；桌面截图和机器结果存 assets/。
- 每完成一个模板单独提交；阶段结束报告实际文件、验证结果与限制，暂停等待用户验收。
- 本地技能 .agents/skills/ 保留使用但不纳入 Git；来源及安装方法见 docs/skills.md 与 skills-lock.json。
