# UI 模板库设计规范：shadcn/ui 原生路线

## 当前范围

Step 1 仅重构 templates/01-control-console。用户验收后才进入 02-tool-workbench 与 03-data-dashboard；04 尚未安排。每个模板独立安装运行，不依赖父目录 workspace。

## 组件与视觉来源

采用官方 shadcn/ui CLI 生成的 Radix + nova + neutral 主题，不再维护手写的基础控件、SVG 折线图或自创配色变量体系。来源为 https://ui.shadcn.com/docs/installation/vite 、https://ui.shadcn.com/examples/playground 和 https://ui.shadcn.com/blocks/dashboard 。Step 1 参考官方布局组合，没有引入第三方模板的登录、鉴权或示例业务。

components.json 保存官方生成配置；src/components/ui/ 保存 CLI 原始组件，不覆盖其焦点、圆角、阴影或内部状态实现。仅有两个无障碍语义补丁：Slider Thumb 转发可访问名称，以及 ScrollArea Viewport 可聚焦并转发名称。无视觉或内部交互重写，均记录于 docs/shadcn-source.json。组件内部焦点、拖拽、弹层生命周期属于原生交互。基础原语的官方微阴影及焦点效果按本次明确技术路线保留，不额外手绘材质。

## 主题与字体

packages/tokens/tokens.css 是 CLI 生成的标准 neutral 主题的镜像，包含官方 background / foreground / card / primary / muted / border / ring / chart / sidebar 变量和 radius 规则。禁止重新引入 surface-*、well-* 等旧自定义 Token。通过原有 tokens:sync 同步至模板本地，保持 degit 可独立运行。01 的 index.css 只组合官方 Tailwind、shadcn、主题及字体。

默认深色，以 html.dark 控制；亮色仍使用官方 neutral 色阶。监测视口两种主题下均使用标准 neutral-950 深色容器，Recharts 使用官方 chart-1 / chart-2 色彩与线型区分通道，不增加品牌强调色。危险操作采用官方 destructive 语义。

Inter 400/500/600 与 JetBrains Mono 400/500 从本地 @fontsource 打包。业务数值、状态、时间戳、日志和代码使用 data-font（JetBrains Mono + tabular-nums）。标签与操作使用 Inter。

## 页面组合

- 官方 Sidebar：折叠图标栏、导航、主题切换、命令入口；手机由官方 Sheet 处理。
- 顶栏：目标会话状态、只读遥测、单个高对比启停按钮与快捷键。
- 官方 Resizable：垂直分隔监测区/事件终端，水平分隔监测区/参数面板，允许鼠标和键盘调整。
- 主视口：官方 Tabs 切换波形、轨迹和遥测；官方 ChartContainer + Recharts 绘制双通道实时数据。四项 Card 各自带真实历史 Sparkline。
- 参数：官方 Slider / Input / Tabs / Switch；Apply 走 Adapter 确认，危险操作由 AlertDialog 二次确认。
- 终端：官方 Tabs / Input / ScrollArea / Tooltip；筛选、关键词、自动滚动暂停、复制、确认清空与折叠。
- 手机参数面板：官方 Sheet；命令搜索：官方 CommandDialog。

不加入装饰 Emoji、营销占位文字、额外渐变、霓虹或手写装饰 SVG。布局与密度使用 Tailwind 标准类；保留官方原语的默认交互。

## 业务边界与验收

contracts.ts 定义领域模型、波形帧、展示状态与动作；adapter.ts 提供 Mock、订阅、参数草稿、查询筛选、按钮命令、状态转移、剪贴板与主题持久化。UI 只发布动作与显示快照，不内联假业务数据或调用后端。原生组件内部状态与纯显示格式化不属于业务内核。

交付需构建、严格 TypeScript、Adapter 行为测试，以及桌面/手机/深浅色/焦点/错误恢复验证。审查与来源保存在 docs/reviews/01-control-console.md 与 docs/shadcn-source.json。
