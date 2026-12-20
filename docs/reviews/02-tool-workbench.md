# 02 · Tool Workbench 三主题验收

以 01 的已验收提交 `ef310c6` 为视觉基准。以下截图来自独立构建，视口为 1920 × 1080。为了直接比较开关与记录上限，截图中展开了 Advanced options。首次加载沿用折叠状态。

[Liquid Glass](assets/02-liquid-glass.png) · [Editorial](assets/02-editorial.png) · [Swiss](assets/02-swiss.png) · [axe 与布局记录](assets/02-themes.json) · [交互与对比度抽检](assets/02-interactions.json)

## 复用与适配

- 直接提取 01 的主题角色、顶栏、侧栏、分段背板、模块光学层和水晶按键。两个模板的 `silver-studio.svg` 校验值一致。Liquid Glass 背景模糊为 18px，烟熏层的三个色标为 28%、36%、26%。Editorial 使用本地 Source Serif 4 和 12px 间距，Swiss 使用 6px 间距、3px 倒角和等宽大写标签。
- 复用 01 的 Slider、Toggle、ToggleGroup 和 Motion 切换逻辑。02 的 Record limit 滑块和数值输入共享配置。玻璃主题把数字框放入 42px 胶囊右端，其余主题并排显示滑块、数值输入。数据使用 JetBrains Mono 与等宽数字，单行读数使用单位行高，保留多行代码所需的行距。无翻滚数字组件。
- `tool-workbench-theme-pack-v1` 与 01 隔离。Adapter 管理选择、存储、错误字段以及任务状态，切换主题保留输入、执行进度、输出选项和历史。
- 根目录 DESIGN.md 的旧版 Zinc 与四色说明未随本轮修改。02 的本地 README 和样式记录了当前行为，模板可独立复制。

## 审查与修正

- `src/styles/workbench.css:51` · 将左栏的滚动区域限制在表单字段内，执行按钮始终可达。1080p 默认数据在高级设置展开和收起时均无多余滚动条。
- `src/styles/workbench.css:219` · 初稿结果网格没有占满可用高度，四条默认记录现在均分可用空间。长批次和窄屏改由记录区内部滚动。
- `src/styles/workbench.css:363` · 初稿银光处的编号和手机底栏对比度不足。提亮编号并为状态栏添加局部半透明衬底。针对 axe 无法自动判断的渐变背景，在 1920、1366、1024、390、320 五种宽度共抽检 370 个可见文字区域，最低 5.305∶1。取样仅覆盖测量位置和状态。
- `src/components/ui/select.tsx:68`、`src/App.tsx:277` · 处理模式展开时，最初扫描提示背景可聚焦、标题与地标丢失。给原语增加可选的 Portal 容器透传，让列表留在主内容区。保留主标题，暂时对背景操作区应用 inert。复测了 Esc 返回、方向键打开和选项切换。未禁用 axe 规则。
- `src/components/workbench/transitions.tsx:68` · 实测圆形波纹的起点与点击坐标一致。键盘切换、刷新持久化、减少动态效果和无 View Transitions API 的降级均通过。
- 校验错误由 Adapter 标明字段。记录上限错误会展开高级选项，聚焦对应输入。历史面板关闭后恢复触发按钮焦点。

## 验证

Windows、Node.js 24.21.0、npm 11.19.0、Vite 8.4.2、无头 Edge 159.0.4402.55、axe-core 4.14.1。

- TypeScript、生产构建、8 项 Adapter 测试与 02 的共享样式校验均通过。独立副本排除 node_modules、dist 和 .git，在仓库外执行 `npm install --prefer-offline --no-audit --no-fund` 和 `npm run build` 成功。npm 提示 esbuild 的安装脚本未列入允许清单，未更改安装策略。
- 用独立副本的生产包逐一检查三套主题，在 1920、390、320 三种宽度分别测试记录、JSON、日志、历史抽屉、模式列表和收起高级选项。54 个场景的 axe 违规数均为 0。未观察到横向溢出、脚本错误、失败请求或外部资源请求。
- 浏览器回归覆盖可拖拽分栏、记录上限拖动与箭头键、Ctrl + Enter、取消、脱敏、复制、导出、错误恢复、历史焦点和长字段。另在 768 与 1024 宽度针对长字段检查布局。
- 使用 frontend-design、Impeccable 本地指引及 web-design-guidelines 复核。Impeccable 命令引擎在当前会话不可用，采用本地规则、独立截图复核与 Playwright 实测。未验证其他浏览器内核、实体手机或读屏软件。

---

# 02 Tool Workbench 验收记录（历史版本）

日期：2026-12-11。范围：独立 Vite 模板、Adapter、官方原语组合、主题及截图；01 已于本轮开始提交，未进入 04。

## 目标与来源

继承已验收的 01：Radix / nova 原生 shadcn/ui、Zinc、Inter 与 JetBrains Mono 本地字体、四套 data-accent 预设和语义色。复用官方原语源文件，Select/Progress 通过 shadcn CLI 实装，来源与 SHA-256 见 docs/shadcn-source.json。裁去未被页面使用的原语，没有根目录包运行依赖。

布局是可拖拽 Resizable 输入/输出双栏；窄屏上下排列并允许分别滚动。结构化事件处理为明确的本地 Mock：校验、规范化和脱敏真正处理输入数据，异步进度、日志、取消与历史都来自 Adapter。所有类型与稳定接口位于 contracts.ts，数据、验证、历史、偏好、复制与下载副作用位于 adapter.ts。

## 审查与修复

- App.tsx：官方 Textarea 默认随内容增高，挤出主按钮；固定编辑区域高度，保留内部滚动和手动调节，桌面首屏主动作完整可见。
- App.tsx：取消按钮复用提交按钮 DOM 时，取消后的重渲染使浏览器默认动作再次提交表单；取消点击明确 preventDefault，浏览器回归验证不再创建第二次运行。
- App.tsx：输入失败显示具体修复说明并聚焦对应字段；运行中锁定配置，保留独立取消路径，失败与取消不覆盖历史。
- output.tsx：记录状态同时使用图标、文字和语义色，JSON 格式化等宽显示；日志时间灰色，INFO/WARN/ERROR 继承已验收的语义徽章。
- 固定主动作层级，复制、导出、历史与高级选项均使用中性官方按钮；所有图标入口具名，历史使用官方 Sheet，Select 为 Radix，未显示浏览器原生 select。
- 参照 frontend-design、Impeccable craft-floor/polish、web-design-guidelines 固定版本规则完成代码与截图审查；未捏造引擎评分。

## 验证

- npm run build、npm run typecheck 通过；5 项 Adapter 测试通过：规范化/重复 ID、无效输入与重试、取消及 AbortSignal、脱敏与并发保护、记录限制与预设预览隔离。
- .qa/standalone-02 仅复制模板、不复制 node_modules，独立 npm ci 与 build 通过。后续 UI 修复也在该副本重新 build 通过。
- Playwright + 本机 Edge，1920×1080：四套预设 × 深浅主题，8 次独立 context 的 axe 均 0 项违规；页面宽度等于 scrollWidth。
- 鼠标选择模式、Ctrl+Enter 执行、JSON 脱敏、真实剪贴板复制、JSON 文件下载、输入失败聚焦、历史恢复与取消均通过。
- 悬停预览不写持久化、点击保存、刷新恢复通过；390px 手机 axe 为 0；390/320px 无横向溢出。
- 浏览器 pageerror、console warning/error 均为 0；已目视检查桌面与窄屏截图。

截图：assets/02-dark.png、02-light.png、02-mobile.png、02-logs.png。机器结果：assets/02-results.json。

## 限制

Impeccable context 引擎因未安装且默认缓存目录不可写而未运行，按技能规定直接读取现有上下文与参考规范完成精修。未运行 detector、真实屏幕阅读器、Safari/Firefox 或真实后端。历史是会话内 Mock，不声称持久任务服务。未发布或推送。
