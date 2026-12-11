# 全仓设计规范：已验收的 shadcn/ui Zinc 体系

## 当前范围

01-control-console 已经用户验收，视觉与交互体系锁定为全仓标杆。02-tool-workbench、03-data-dashboard 已实现并分别提交，等待最终肉眼验收。04-project-showcase 仍仅为目录骨架。未经用户进一步指令不扩展 04、不发布、不推送、不选择根项目许可证。

## 组件与视觉来源

Vite + React + strict TypeScript + Tailwind CSS + lucide-react；shadcn/ui 使用官方 Radix / nova 原语，保留默认圆角、微阴影、焦点和键盘行为，不手写替代 Slider、Switch、Select、Sheet、Resizable 或折线图。图表统一 Recharts；03 数据表使用 TanStack Table v8 的受控模式。

01 原语最初由官方 CLI 生成，02/03 复用同源文件并由 CLI 补足缺失组件。components.json 保存 Radix / nova / zinc 配置。来源、命令、SHA-256 与最小语义补丁见 docs/shadcn-source.json；仅 Slider Thumb 标签转发和 ScrollArea Viewport 名称/焦点补丁，不重写原语内部交互。

参考官方 Playground、dashboard-01 与 shadcn-admin 的工具布局；03 只参考后者布局，不复制登录、鉴权、计费及示例业务。没有装饰 Emoji、营销占位文案、霓虹、玻璃卡片、重阴影或手绘材质。仅数据图允许克制的面积渐变（0.18 → 0）；官方 Dialog/Sheet 遮罩与微阴影按原生组件保留。

## 样式源与自包含

- packages/tokens/tokens.css：官方生成的标准主题变量框架、字体映射与圆角规则。
- packages/tokens/accents.css：已验收 Zinc 基底、四套 data-accent、图表及状态语义色的统一源。
- npm run tokens:sync：把两个源文件复制到已实现模板的 src/styles/；npm run tokens:check 检查字节一致性。未实现目录只保留 tokens.css 骨架。
- 每个模板提交本地样式副本；index.css 只组合 Tailwind、官方 shadcn、主题与必要通用样式。degit 后不依赖 packages、workspace 或父目录脚本。

不要增加 surface-*、well-* 等平行变量体系。新增颜色必须进入统一源，说明其实际语义并同步至模板。

## Zinc 核心变量

完整值以两个 CSS 源文件为准，沿用 shadcn 标准变量名，不重新定义框架间距或控件形状。

| 角色 | Light | Dark |
| --- | --- | --- |
| background / foreground | #FFFFFF / #09090B | #09090B / #FAFAFA |
| card、popover / 对应 foreground | #FFFFFF / #09090B | #18181B / #FAFAFA |
| secondary、muted、accent | #F4F4F5 | #27272A |
| secondary、accent foreground | #18181B | #FAFAFA |
| muted-foreground | #6B6B75 | #A1A1AA |
| border | #E4E4E7 | white 10% |
| input | #E4E4E7 | white 15% |
| sidebar / sidebar-foreground | #FAFAFA / #09090B | #18181B / #FAFAFA |
| sidebar-accent / foreground | #F4F4F5 / #18181B | #27272A / #FAFAFA |

radius 与 ring 宽度沿用官方 nova；布局使用 Tailwind 标准间距。细边框与留白建立层级，控件保留原生轻微立体层次。焦点始终可见，ring 跟随所选品牌色。

## 四套强调色

html.dark 控制主题，html[data-accent] 控制品牌预设；默认 dark + cobalt。四套选择器位于侧栏底部主题按钮旁，四个具名色点支持悬停/聚焦预览、点击/Enter 保存、离开/关闭还原。当前选中项使用 aria-pressed，Escape 关闭后恢复入口焦点。

| data-accent | Light primary | Dark primary | 文本 |
| --- | --- | --- | --- |
| cobalt | #2563EB | #3B82F6 | Light 白；Dark 深炭黑 |
| signal | #EA580C | #F97316 | 深炭黑 |
| emerald | #059669 | #10B981 | 深炭黑 |
| mono | #18181B | #E4E4E7 | 对应高对比黑/白 |

强调色限于当前上下文的主动作、活动导航图标、Slider 填充、Switch 激活、焦点及主数据曲线。其他工具按钮保持中性。同一操作上下文保留一个最高优先级主动作；Sheet 保存可作为独立受保护上下文。

偏好由各 Adapter 读取/保存，模板使用独立 storage key；index.html 只提前恢复首屏主题，防止闪色。非法值回退默认，存储不可用时会话内仍能切换。mono 只移除品牌彩色，状态语义与指标意义继续保留。

## 图表与语义色

- 主通道跟随 primary，参考通道 cyan #06B6D4；emerald 参考使用 amber #F59E0B；mono 主视口使用可读灰色。Tooltip 颜色点与数据序列一致。
- 指标语义：位置/主量跟随 primary；辅助量 cyan；温度/延迟 amber；采样/成功率 emerald。深浅模式使用源文件中的适配值。
- 状态点：在线/成功 emerald，重连/等待 amber，断开/失败 red；始终同时显示可读状态文字。
- INFO 低饱和蓝、WARN 琥珀、ERROR 珊瑚红，使用紧凑半透明底徽章；时间戳弱化灰。semantic-positive / warning / negative 用于结果、环比与投递状态。
- Emergency stop 保留淡红底/红边/暗红文字，默认亮色文字 #B91C1C，深色对应低饱和浅红。危险操作带确认或明确恢复路径。
- KPI 环比按实际含义判断好坏，延迟下降为正向；图区和数据指标均显示真实 Mock 历史，不用装饰折线。

## 排版与交互

Inter 400/500/600、JetBrains Mono 400/500 由 @fontsource 本地打包，不依赖字体 CDN。正文 13px，辅助 10–12px；官方控件紧凑尺寸约 28–32px。标题只用于结构，不做营销大字。业务值、状态、时间、日志、代码使用 data-font（JetBrains Mono + tabular-nums）；纯 UI 格式化采用 Intl。

01：侧栏 + 紧凑状态栏 + 深色实时监测视口/4 项 Sparkline + 参数面板 + 可折叠终端。
02：侧栏 + 状态栏 + Resizable 输入/输出双栏，JSON/结构化/日志 Tabs，历史 Sheet；桌面主执行始终容易找到，窄屏上下布局。
03：侧栏 + 状态栏 + KPI + 交互趋势 + 高密度表格，详情编辑 Sheet；表格允许局部横向滚动，不能撑宽页面。

图标按钮具名，字段有标签；优先语义元素。保留键盘路径、返回焦点、减少动效、禁用/忙碌/错误/空状态和长内容处理。使用官方 ScrollArea 或透明轨道细滚动条，状态与日志不靠颜色单独表达。

## Adapter 与验收

contracts.ts 只定义领域接口；adapter.ts 集中数据、业务规则、查询、草稿、命令、持久化、订阅及导出。组件只显示快照和发布动作。TanStack 状态受控并使用 manual 模式，未来服务端分页只更换 Adapter。异步操作支持 AbortSignal，订阅返回清理函数，失败不能丢失可恢复草稿或提交半成品。

每个模板都需 build、strict 类型检查、Adapter 测试、独立副本 npm ci/build、深浅 × 四套配色 axe、桌面/窄屏/键盘/状态检查与实际截图。审查记录在 docs/reviews/，未执行项明确披露；Impeccable 引擎不可用时按其规则降级，不虚构 detector 结果。
