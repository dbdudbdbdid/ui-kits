# 04 Robot Console 本地验收

2026-12-13 · Windows / Edge 无头浏览器 / Playwright + axe-core。仅新增 04-robot-console 和本次审查材料。保留原 04-project-showcase 骨架，未提交或推送。

## 验收范围

使用 01 的 Vite、严格 TypeScript、Tailwind、Radix / nova、Zinc 和四组预设。独立偏好使用 robot-console 前缀。20 个官方原语与已有模板文件逐字节核对一致，来源与规范化哈希见 [04-sources.json](assets/04-sources.json)。Select 和 Progress 来自 02，其余来自 01。复用 01 官方原语的标签补丁与本地字体、许可。

地图与相机采取 HiDPI Canvas。占用图以米为单位，导航使用扩张障碍栅格上的四邻域搜索、视线简化和分段跟踪。队列虚线仅表示访问顺序，实线表示当前规划路径。遥控使用矢量摇杆和键盘，曲线使用 Recharts。右侧桌面宽 340px，窄屏为上下布局，顶栏与急停保持可见。

## 检查与修复

- src/services/mockAdapter.ts 修正第三个预设航点落在货架内的问题。单测完整跑通三个航点、暂停、恢复、循环与取消。回充沿路径驶向充电位，急停会中断动作和充电。
- src/App.tsx 修复诊断 Tab 带空格的 ARIA 引用、连接按钮名称与可见文字不一致的问题。急停按钮按下即锁定，解除使用单独渲染的按钮和 AlertDialog，避免同一次点击触发解除。
- src/components/stage.tsx 修正视口交换后的检测框文字对齐、窄屏画中画遮挡和工具条间距。2D Pose、Nav Goal、Waypoint 支持拖拽或输入数值与 Enter。浏览器验证点击障碍物不追加、自由区域落点成功、键盘提交 90° 航向。
- src/services/adapter.ts 将摇杆与键盘归零放到同一入口，处理按键释放、焦点转移、失焦与指针捕获结束。急停优先于文本输入与弹层快捷键。日志过滤在 Adapter 中执行。
- 按 frontend-design、Impeccable craft-floor / polish 和 web-design-guidelines 随包规范进行代码、实图和操作核验。Impeccable 独立引擎此前未能启动，本次未运行 detector 或自动评分。

## 复验结果

| 检查 | 实测结果 |
| --- | --- |
| 模板 npm run build、npm run typecheck、共享主题副本检查 | 通过 |
| npm test | 7/7 通过，含同步急停与锁存、显式解除、输入归零与超时、避障到达与朝向、巡检状态、宏参数进度与取消、模拟远端确认和过期回调 |
| 仓库外临时目录 | 排除 node_modules 和 dist 后复制，npm install 与 npm run build 成功，最终源码重建产物文件名与模板相同 |
| 1920×1080、390×844 | 两种明暗 × 四套预设各 8 组，axe 均为 0，页面无横向溢出。桌面 Control 可见区域与内容同为 721px |
| 320×844 | 默认深色 cobalt 补测，axe 0，页面无横向溢出 |
| 交互页面 | Mission 运行态、数值坐标弹层、Telemetry 电流视图的 axe 均为 0。浏览器记录未发现 pageerror 或控制台错误 |
| Edge 操作 | WASD 代表键 W、Q、松键、窗口 blur 事件、鼠标摇杆拖放、文本框屏蔽和 Esc、按钮急停、二次确认解除、宏取消、巡检、地图拖拽、相机切换与互换、日志复制、抽屉折叠、强调色预览与刷新恢复通过 |

[主题与尺寸检查](assets/04-results.json) · [交互检查](assets/04-interaction.json) · [接入说明](../../templates/04-robot-console/README.md)

## 验证边界

当前验收针对本地仿真。未连接真实 ROS 2、机器人、自定义服务、相机或推理模型，未测试物理触屏、读屏软件和其他浏览器。远端锁存与回执使用替身传输测试。WebSocket 联通不代表机器人可控。ROSBridge 的急停服务、动作网关、状态和 TF 对齐需要按设备实现。网页可同步清零本地命令，实际停车时间由网络、控制器与保护回路决定。

## 截图

[深色](assets/04-dark.png) · [亮色](assets/04-light.png) · [运行中巡检](assets/04-mission.png) · [相机主视口](assets/04-camera.png) · [390px 深色](assets/04-390-dark.png) · [390px 亮色](assets/04-390-light.png) · [320px](assets/04-320-dark.png)
