# 02 Tool Workbench 验收记录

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
