# 仓库协作约定

## 范围与阶段门禁

本文件适用于整个仓库。开始工作先读 DESIGN.md、README.md 与 docs/skills.md。

- Phase 1：目录、技能、设计规范。完成后汇报并暂停，等待用户明确确认。
- Phase 2：仅构建 templates/01-control-console。设计审查、精修、无障碍检查与构建完成后暂停验收。
- Phase 3：仅在用户验收 01 后，按 02-tool-workbench → 03-data-dashboard → 04-project-showcase 顺序构建。
- 不因下一阶段“顺手可做”而跨阶段。不主动发布、推送 GitHub 或选择项目开源许可证。

## 技术与结构

- 固定使用 Vite + React + TypeScript + Tailwind CSS + lucide-react。不要引入替代框架或另一套图标。
- 每个 templates/<name> 是可独立提取的应用。模板不依赖根目录 workspace 包；共享视觉源头放 packages/tokens/tokens.css，通过同步脚本生成模板内 src/styles/tokens.css 并提交。每个已实现模板单独 npm install && npm run dev 即可运行。
- Phase 2 初始化 strict TypeScript 与真实 dev/build 脚本、锁文件；禁止用空实现、跳过类型检查或忽略错误来让构建变绿。
- 优先模板内部组合，只有已被多个模板使用的稳定基础组件才提取到共享包。不预建大型组件框架。

## 不可违反的设计红线

1. 遵循 Linear / Vercel / 瑞士工业极简方向，靠网格、留白和 1px 细边框建立层级。
2. 严禁紫蓝渐变、发光霓虹、重阴影、玻璃拟态与卡片套卡片；本库也禁用装饰渐变、backdrop-filter 与 box-shadow。
3. 仅中性灰阶加 DESIGN.md 指定的一个绿色强调色。普通状态不得增加红黄蓝或 Tailwind 默认彩色类；用户已明确授权 Emergency stop 使用 DESIGN.md 的低饱和红色危险 Token，除此之外仍只允许灰阶加绿色。状态必须有明确文字与图标。
4. 所有业务数据值、状态、日期、时间戳、日志和代码必须使用 --font-mono 与 tabular-nums；不能只让数字看起来等宽。
5. 界面无装饰性 Emoji、Lorem ipsum、空洞营销文案、伪造客户背书或无作用的按钮。
6. 所有颜色、字体、间距、圆角、层级、动效取自 DESIGN.md / Token。新增 Token 必须有实际理由并同步更新两处。
7. 保留可见焦点；可用原生语义元素时不用可点击 div。图标按钮有名称，字段有 label，交互支持键盘。
8. 实现 loading / empty / error / pending / disabled 与窄屏布局；支持减少动效。不用一张漂亮截图代替可操作界面。

## Adapter 契约

- 每个模板必须有 src/services/adapter.ts，所有业务数据与操作从该文件导出，先用可交互 Mock 实现。
- src/services/contracts.ts 只定义稳定领域类型与接口；组件与 hooks 不能依赖后端 DTO、网络库或 Mock 实现细节。
- 查询、业务规则、筛选、校验、持久化、导出、订阅和其他业务副作用全部在 adapter.ts 内实现或封装。禁止组件内联业务数据、直接 fetch 或存取业务 localStorage。
- hooks 可以管理请求状态与取消，组件可以管理展开、焦点等展示状态；纯 UI 格式化可留在 UI。
- Promise 操作支持 AbortSignal，订阅返回取消函数，失败返回可显示且可恢复的错误；Mock 命令真实更新 Mock 状态。
- 接真实后端时只替换 adapter.ts，保持 contracts.ts 与组件调用方式不变。不得让 UI 承担鉴权、地址拼接或 DTO 转换。

## 技能与验证

- 技能入口在 .agents/skills/，版本与来源见 docs/skills-lock.json。先读取适用 SKILL.md；用户的约束优先于技能的默认审美建议。
- frontend-design 用于实现；Impeccable 用于 critique 与 polish；web-design-guidelines 用于无障碍与交互审查，检查前读取其随包 references/command.md。
- 技能若建议额外确认，先判断用户是否已授权；不得重复确认已明确的技术栈、审美与当前阶段范围。
- Phase 2 起必须运行 npm run build，并手动检查桌面/窄屏、键盘路径、焦点、主题、状态、长内容和控制台错误。适合时增加有意义的 adapter 行为测试。
- 审查记录写入 docs/reviews/<template>.md，列出目标、环境、问题位置、修改、复验结果及未解决项。未执行的检查明确写未执行。
- 每个阶段完成后报告实际文件、验证结果与限制，暂停等待用户确认。

## 当前 Step 1 技术路线补充

依据用户明确的 shadcn/ui 重构要求：01 使用官方 CLI 生成的 neutral 原语及 Recharts，保留其原生微阴影、圆角、焦点和弹层交互；不再使用旧手绘控件与自定义配色系统。共享 tokens.css 仅镜像官方标准主题。此具体实现约定适用于当前重构，其他业务解耦、独立运行和阶段确认规则继续生效。
