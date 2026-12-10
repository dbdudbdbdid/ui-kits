# UI 模板库设计规范

## 1. 方向与使用者

面向需要接入业务功能的开发者，以及长时间使用工具界面的专业用户。借鉴 Linear 的操作密度、Vercel 的清晰层级与瑞士工业设计的网格纪律；不复制品牌标识或装饰。

01 控制台、02 工作台、03 数据看板以完成任务为目标；04 项目展示以作品与事实为中心。共同特征是左对齐、清晰基线、真实数据、克制的视觉层级。

默认浅色。仅用中性灰阶与一个深绿色强调色；深色使用同一绿色色系。强调色用于主操作、选中项和焦点，不用于铺满大面积背景。成功、警告、失败通过明确文字与不同 Lucide 图标区分，不增加状态色。图表使用灰阶、线型、形状、直接标签；最多一组数据使用强调色。

## 2. CSS Variables / Tokens

唯一可执行来源是 `packages/tokens/tokens.css`，该文件完整定义以下 Token；修改取值必须同时维护本规范。根目录运行 `npm run tokens:sync`，将源文件逐字节同步到各模板 `src/styles/tokens.css` 并纳入 Git。模板只导入本地副本，不依赖根目录包；禁止手动修改副本。`npm run tokens:check` 检查漂移。

| 类别 | Token 与取值 |
| --- | --- |
| 灰阶 | `--gray-0` #ffffff；50 #fafafa；100 #f5f5f5；200 #e5e5e5；300 #d4d4d4；400 #a3a3a3；500 #737373；600 #525252；700 #404040；800 #262626；900 #171717；950 #0a0a0a（后续编号均使用 `--gray-` 前缀） |
| 背景 | `--surface-canvas` gray-50；`--surface-panel` gray-0；`--surface-subtle` / `--surface-hover` gray-100；`--surface-active` gray-200 |
| 文字 | `--text-primary` gray-900；`--text-secondary` gray-700；`--text-muted` gray-600；`--text-disabled` gray-400 |
| 边框 | `--border-subtle` gray-200；`--border-strong` gray-300；`--border-control` gray-500；`--border-width` 1px |
| 强调 | `--accent` #1f634b；`--accent-hover` #174d3a；`--accent-active` #123f30；`--accent-soft` #edf5f0；`--accent-text` #1f634b；`--text-on-accent` #ffffff |
| 焦点与遮罩 | `--focus-ring` accent；`--focus-width` 2px；`--focus-offset` 2px；`--overlay-scrim` rgb(0 0 0 / 36%) |
| 正文字体 | `--font-sans`: "Segoe UI Variable", "Segoe UI", "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif |
| 数据字体 | `--font-mono`: "SFMono-Regular", Consolas, "Liberation Mono", "Noto Sans Mono CJK SC", monospace |
| 字号 | `--text-xs` .75rem；sm .8125rem；base .875rem；md 1rem；lg 1.25rem；xl 1.5rem；display 2rem（均使用 `--text-` 前缀） |
| 行高 | `--leading-tight` 1.25；`--leading-normal` 1.5；`--leading-relaxed` 1.65 |
| 字重与字距 | `--weight-normal` 400；`--weight-medium` 500；`--weight-semibold` 600；`--tracking-normal` 0；`--tracking-heading` -.02em |
| 间距 | `--space-0` 0；1 .25rem；2 .5rem；3 .75rem；4 1rem；5 1.25rem；6 1.5rem；8 2rem；10 2.5rem；12 3rem；16 4rem（均使用 `--space-` 前缀） |
| 圆角 | `--radius-none` 0；`--radius-sm` .25rem；`--radius-md` .375rem；`--radius-lg` .5rem；`--radius-full` 9999px，仅用于圆点或头像 |
| 阴影 | `--shadow-none` none；所有层级通过边框、表面与留白表达 |
| 图标 | `--icon-sm` 1rem；`--icon-md` 1.25rem；`--icon-stroke` 1.5；仅使用 Lucide |
| 控件 | `--control-sm` 2rem；`--control-md` 2.25rem；`--touch-target` 2.75rem；`--row-height` 2.75rem |
| 布局 | `--layout-rail` 4rem；`--layout-inspector` 20rem；`--layout-header` 3.5rem；`--layout-terminal` 13rem；`--layout-terminal-collapsed` 2.25rem；`--layout-content-max` 90rem；`--layout-prose-max` 68ch |
| 层级 | `--z-base` 0；`--z-sticky` 10；`--z-popover` 20；`--z-overlay` 30；`--z-dialog` 40；`--z-toast` 50 |
| 动效 | `--duration-fast` 120ms；`--duration-normal` 180ms；`--ease-standard` cubic-bezier(.2, 0, 0, 1)；减少动效偏好下两个时长均为 0ms |

深色由根元素 `data-theme="dark"` 显式启用。覆盖值如下，其他 Token 继承：

| Token | 深色值 |
| --- | --- |
| canvas / panel / subtle / hover / active（`--surface-`） | gray-950 / gray-900 / gray-800 / gray-800 / gray-700 |
| primary / secondary / muted / disabled（`--text-`） | gray-100 / gray-200 / gray-300 / gray-600 |
| subtle / strong / control（`--border-`） | gray-800 / gray-700 / gray-500 |
| `--accent` / `--accent-hover` / `--accent-active` | #8ac5a8 / #a0d1b9 / #b6ddca |
| `--accent-soft` / `--accent-text` / `--text-on-accent` | #16291f / #8ac5a8 / #0a0a0a |
| `--overlay-scrim` | rgb(0 0 0 / 60%) |

浅色 `color-scheme: light`，深色 `color-scheme: dark`。焦点色通过 `var(--accent)` 自动跟随主题。主题应用于根元素，浏览器 theme-color 同步 canvas。

Tailwind 在模板初始化时映射语义 Token，例如背景使用 `var(--surface-panel)`、文字使用 `var(--text-primary)`。不得直接使用 Tailwind 默认彩色调色板。断点不能从普通 CSS Variables 读取，固定为：窄屏 <768px，中屏 768–1199px，宽屏 ≥1200px。

## 3. 排版与网格

正文默认 base / normal，表单标签 sm / medium，区域标题 md / semibold，页面标题 xl / semibold。xs 仅用于辅助元信息，不能承载主要操作或正文。中文正文行高 relaxed，禁止无意义的全大写标签和字距拉伸。

所有业务数据值（数字、标识符、枚举、表格值）、状态值、日期、时间戳、日志与代码，必须同时应用 `font-family: var(--font-mono)` 和 `font-variant-numeric: tabular-nums`。导航、字段标签、说明文本使用 sans。中文数据需要等宽时，应在交付模板中自托管具备中文覆盖的等宽字体与许可证；系统回退不保证中文字形等宽。

4px 基础步长；控件内距 8–12px，分组间距 16–24px，主视口内距宽屏 32px、窄屏 16px。数据列右对齐，文字列左对齐；单位与数值保持连续。长文本容器使用 min-width: 0 与换行或省略，并提供可访问的完整内容。

## 4. 标杆模板布局

01：左侧 64px 导航窄栏；中央主视口 `minmax(0, 1fr)`；右侧 320px 控制面板；底部终端横跨中央与右侧，展开 208px、收起 36px。使用 grid 与分割线，不使用浮动卡片拼接布局。

中屏右侧面板改为按需打开的抽屉；窄屏导航改紧凑顶部导航，控制面板改全宽抽屉，日志保留显式展开入口。抽屉支持 Escape、焦点约束与关闭后焦点恢复。320px 宽度与 200% 缩放下无页面横向溢出；表格与日志可在各自有标签的区域内滚动。高度不足时主区和终端独立滚动，不能遮挡操作。

02 优先编辑区与执行结果的分屏关系；03 优先表格、趋势与对比；04 优先项目内容与可验证信息。复用 Token，不强制复用 01 的页面骨架。

## 5. 组件、状态与交互

- 主按钮使用 accent，每个任务区域最多一个；次按钮为中性边框，轻操作为文字按钮。控件圆角 sm，弹层 md，大型对话框最多 lg。禁止胶囊式按钮泛滥。
- 所有控件提供 default、hover、active、focus-visible、disabled；异步操作另有 pending、success、error。错误写出原因与恢复动作；Mock 必须实际更新数据，不用成功提示冒充操作。
- 结构分隔用 subtle；没有其他可识别边界的输入框、复选框等用 control，必要时加文字或图标。浅边框不可作为唯一控件边界。
- 焦点用实线 outline，不用发光阴影；不得移除焦点指示。细分割线是 1px，焦点线允许 2px。
- 图标按钮有可访问名称，提示可通过 hover 与 focus 触发；装饰图标 aria-hidden。使用原生 button、a、input、table；表单必须有可见 label。
- 日志开关使用 aria-expanded / aria-controls；日志区域可聚焦、复制、暂停自动跟随。批量日志不要逐条 aria-live 播报。
- 异步结果通过简短 aria-live polite 提示；错误关联字段，提交失败聚焦首个错误。破坏性操作提供确认或撤销，执行期间禁止重复请求。
- 键盘可完成所有操作。触屏命中区至少 44×44px；桌面紧凑操作至少 32px。可分享的筛选、分页、标签页写入 URL；临时 hover、焦点不写入 URL。
- loading、empty、error、无结果、长文本和离线恢复均需明确呈现。空态写对象、原因和下一步；禁止 Lorem ipsum、装饰性 Emoji 和空洞营销文案。
- 只对必要的 opacity / transform / color / background-color / border-color 做明确过渡，禁止 transition: all。布局折叠直接切换，不对 height 做动画。无自动播放装饰动效。

## 6. 业务接入边界

每个模板的 `src/services/adapter.ts` 是唯一业务 I/O 边界，包含 Mock 数据、延迟与失败模拟、查询、命令、订阅、持久化、下载/导出和 DTO 映射。外部数据先在此验证、归一化，避免后端字段渗透进组件。

`src/services/contracts.ts` 定义稳定的领域类型与接口；组件只依赖领域模型，hooks 负责 loading/error/取消与刷新编排。替换后端时只改 adapter.ts，不修改 UI 或稳定接口。仅为任务演示所需的领域模型，避免预先制造通用后端框架。

查询与命令采用 Promise，支持 AbortSignal；长连接订阅返回清理函数。业务筛选、校验与派生数据在 adapter 内实现；纯展示格式化可以保留在 UI。组件可管理弹窗开关、焦点等临时 UI 状态，但不得内联业务 Mock、直接 fetch、访问业务 localStorage 或实现业务副作用。

## 7. 验收标准与禁用项

严禁紫蓝渐变、发光霓虹、重阴影、玻璃拟态与卡片套卡片。本库进一步统一禁用装饰渐变、backdrop-filter 和 box-shadow；对话框仅用实体表面、边框与中性遮罩建立层级。

正文对比度至少 4.5:1，大字及必要控件边界/焦点至少 3:1；disabled 不承载必要信息。Token 组合仍需在实际渲染中检查，不能用单独色值代替界面对比度验证。窄屏、宽屏、键盘、深浅主题、减少动效与空/错/加载状态均进入验收。

Phase 2 交付前按 frontend-design 实现，使用 Impeccable critique → polish 精修，再用 web-design-guidelines 检查无障碍和交互；记录发现与修复并通过 npm run build。Phase 1 仅建立规范与目录，不宣称已经通过 UI 审查或构建。
