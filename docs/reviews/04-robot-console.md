# 04 Robot Console · 参数化 3D 视口验收

2026-12-13 · Windows、Node 24.21.0、Vite 8.4.2、Edge、Playwright 和 axe-core。验收范围为 04 模板的本地仿真与独立生产构建。

![双臂与力控视口](assets/04-arms-3d.png)

## 3D 视口和操作

- `Robot3DViewport.tsx` 使用 Three.js 0.187.0 的 WebGLRenderer、正交相机和 OrbitControls。三维模块按需加载，分别打包为 three-core 和 Robot3DViewport。模板内含 Three.js MIT 许可。无 Fiber、Drei、URDF、STL 或外部纹理。
- `robot-model.ts` 依据能力装配底盘、立柱、传感器、安装座、嵌套关节和对应工具。轨迹保留 240 个末端采样，关节环接近限位时切换琥珀色或红色并配合文字提示。帧循环直接读取 Adapter 快照，仅在相机、几何、轨迹或配色变化时重绘。卸载取消动画、事件和尺寸观察，释放几何、材质、阴影、控制器与渲染器。
- `kinematics.ts` 统一连杆、轴序、安装零偏、工具尺寸和仿真正逆解。TCP 为臂座局部坐标，模型叠加安装偏移和偏航。移动双臂、固定六轴臂和纯底盘均可查看 3D。Arms 及有臂的 Mission 默认打开 3D，移动底盘的地图与航点编辑仍可用。
- 执行了 frontend-design 及 Impeccable 本地 craft floor 的截图复核，按 web-design-guidelines 检查键盘、焦点和溢出。Impeccable 独立引擎本会话不可用，未执行 detector。

## 问题与修正

| 位置 | 问题与修正 | 复验 |
| --- | --- | --- |
| 默认机位 | 侧向视角遮住后方机械臂，重新设置双臂安装偏航、取景与视角 | 桌面图可辨认两套腕部、力控盘与夹爪 |
| 窄屏画中画 | 320px 下相机挡住夹爪，改为分配额外视口高度并下移模型中心 | 320px、390px 无横向溢出 |
| 模拟运动 | 简化机身包围盒在 J1 约 148° 过早拦截，拆分检测头、颈、立柱与雷达边界 | 复测连续点动在 169.68° 停止，未突破 170° 软限位。固定臂向下点动在触地前停止 |
| 三维依赖 | 首次三维分块大于 500 kB，拆出 Three.js 核心模块 | 构建无分块告警。3D 两个分块 gzip 约 51 kB 和 95 kB |

## 验证结果

| 检查 | 结果 |
| --- | --- |
| TypeScript、生产构建、共享样式 | npm run typecheck、npm run build、tokens:check 均通过 |
| 自动测试 | 20/20 项通过。保留全部 14 项 Adapter 回归，新增几何校验、预设装配、运动链与 TCP、夹爪和力矢量及限位、资源释放、地面间距 6 项 |
| 独立副本 | 仓库外临时目录排除 node_modules 与 dist。npm install 后生产构建通过，产物文件名一致。npm 提示 esbuild 安装脚本未授权，未放宽策略。独立生产预览成功显示模型，首次加载及切入 Arms 没有外部请求和页面错误 |
| 主题与尺寸 | 1920×1080 和 390×844 各覆盖两种主题 × 四套强调色的 Arms、Mission，cobalt 追加相机主视口、地图、固定臂与纯底盘。320×844 深色 cobalt 另测 6 个视图，共 54 次，axe 0 违规，未检测到横向溢出或浏览器报错 |
| 桌面右栏 | 340px 宽，诊断展开时内容高度与可用高度均为 778px，无额外滚动 |
| 浏览器交互 | 比对画布验证四个机位、Reset、左右键拖动、滚轮、键盘旋转平移与缩放、点动、轨迹、夹爪、臂切换与接触力。通过主副画面互换、折叠、反复卸载与重入检查 |
| WebGL 降级 | 启动时禁用 WebGL、运行中通过 WEBGL_lose_context 丢失上下文，均回退至 2D。重入新工作区后可重新建立上下文。3 次降级 axe 0 违规，未记录页面或控制台错误 |

[主题检查结果](assets/04-3d-results.json) · [交互与回退结果](assets/04-3d-flow.json) · [参数和接入说明](../../templates/04-robot-console/README.md)

验证范围为本地仿真，未接入实机、外部相机、ROS 2、MoveIt 或远端网关。几何采样仅用于减少模拟穿插，不能保证任意自定义配置或全部运动路径无干涉。未经物理触屏、读屏软件和其他浏览器验证。

---

## 历史记录 · 升级 3D 之前的复合机器人验收

2026-12-13 · Windows / Edge 无头浏览器 / Playwright / axe-core。范围为 04-robot-console 和审查材料。本轮没有提交或推送。

[双臂控制截图](assets/04-arms.png) · [协同任务截图](assets/04-mission.png) · [硬件配置及网关接入](../../templates/04-robot-console/README.md)

## 本轮变更和复核

- `services/manipulation.ts` 集中硬件能力、使能、软限位、互锁、教学模型及仿真步进。`mockAdapter.ts` 持有唯一运行状态，按能力选择工作区，并在输入、任务和远端回执之间实施互锁。原先的夹爪动作移到对应机械臂的末端区，底盘宏不再提供独立夹爪旁路。
- `App.tsx`、`arms.tsx` 和 `arm-stage.tsx` 复用库内原语、双主题和色点选择器。三套 Mock 预设可直接切换。移动单臂和七轴通过配置扩展。固定臂的 Mission 提供示教点回放，移动双臂的 Mission 提供五步协同流程和独立巡检队列。
- 按 frontend-design、Impeccable 本地 craft floor 与 web-design-guidelines 对截图、键盘、焦点和溢出做人工复核，辅以浏览器自动检查。Impeccable 独立引擎本会话不可用，未执行 detector。
- 首轮发现双臂区域缺少二级标题、Record Pose 悬停对比度 3.96:1、力控开关触控区域右溢 11px。已调整标题级别、主按钮 hover 与开关留白。首包超过 500 kB 后将地图、操作臂模块和遥测按需加载，入口 JS 降至 485.47 kB。
- 远端命令与反馈间存在空窗。已在 Adapter 增加跨子系统等待状态，收到相应反馈后重新判断运动权限。测试用替身传输模拟回执延迟和锁存期间的旧数据。

## 本轮验证

| 项目 | 结果 |
| --- | --- |
| npm run typecheck、npm test、npm run build | TypeScript 零错误，14/14 测试通过，Vite 8.4.2 生产构建通过 |
| 仓库外独立副本 | 排除 node_modules、dist 和本地环境配置，npm install 安装 375 个包并构建成功。npm 提示 esbuild 安装脚本未授权，未放宽策略，产物文件名与模板一致 |
| 设计源 | tokens:check 验证 tokens.css、accents.css 一致，未修改官方原语 |
| Adapter | 原有 7 项回归，新增能力裁剪与 J7、软限位与故障恢复、双向互锁、双臂急停与解除、协同流程、示教与工具坐标、远端反馈共 7 项 |
| 浏览器操作 | 按住 J1 后松开、移出、窗口 blur、键盘松键和 Esc 停止。解除后仍需使能。腕部切换、标记、简图、画中画、力控下驾驶禁用、协同暂停与恢复、来源筛选、预设切换通过 |
| 主题与视口 | 1920×1080 和 390×844 的 Arms、Mission 各覆盖深浅 × 4 色，cobalt 加测 Base、Cartesian、Teach，320×844 加测深色 cobalt，共 49 次。固定臂、纯底盘各两个工作区在桌面和 320px 另测 8 次。axe 0 违规，无横向溢出，未记录浏览器错误 |
| 右栏 | 桌面宽 340px，诊断抽屉展开时右侧可用高度与内容高度均为 778px。长队列和示教列表保留局部滚动，窄屏为上下布局 |

[主题与尺寸结果](assets/04-composite-results.json) · [硬件切换结果](assets/04-composite-flow.json)

## 验证边界

仅验证本地二维仿真和替身传输。画面、位姿、力矩和接触力用于交互演示。未连接实机、ROS 2、MoveIt、真实相机或自定义网关，未验证实机时延、碰撞检测、物理触控和读屏器。页面同步锁住本地命令，网络及执行机构有延迟，网关与控制器必须独立实施互锁、超时、限位、急停及确认。未增加 3D 或 URDF。

---

## 历史记录 · 升级前的移动底盘验收

2026-12-13 · Windows / Edge 无头浏览器 / Playwright + axe-core。仅新增 04-robot-console 和本次审查材料，保留原 04-project-showcase 骨架。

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

[深色](assets/04-dark.png) · [亮色](assets/04-light.png) · [相机主视口](assets/04-camera.png) · [390px 深色](assets/04-390-dark.png) · [390px 亮色](assets/04-390-light.png) · [320px](assets/04-320-dark.png)
