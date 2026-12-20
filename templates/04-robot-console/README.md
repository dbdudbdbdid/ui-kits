# Robot Console

能力配置驱动的移动与操作机器人网页控制台。默认以本地 Mock 启动，使用已验收的 Radix / nova、Zinc、四套强调色和本地 Inter / JetBrains Mono。需要 Node.js ≥22.12。

```sh
npm install
npm run dev -- --port 5176
npm run typecheck
npm test
npm run build
```

打开 http://127.0.0.1:5176/ 。主题和色点分别使用 robot-console-pack-v1、robot-console-accent-v1，不依赖仓库根目录。启动前可在 index.html 和 mockAdapter.ts 同步更改默认 cobalt。组件源来自 01 的官方 shadcn CLI 文件，Select 和 Progress 来自 02。字体与组件许可见 public/licenses。

## 主题与直接操控

侧栏底部的图层按钮打开 Theme packs。悬停或键盘聚焦即可预览，移出会恢复，点击保存。下方色点独立切换 cobalt、signal、emerald、mono。默认使用 obsidian 和 cobalt。首屏从本地恢复 `data-theme-pack` 与 `data-accent`，无需外部主题资源。

| 主题 | 控制界面 | 模型和地图 |
| --- | --- | --- |
| Obsidian | 黑曜石底色、炭黑表面与悬浮磨砂胶囊 | 深钛灰金属、影棚反射、渐隐地面与暗色占用图 |
| Atelier | 暖灰底、白色控件、微凸按键与内凹分段槽 | 陶瓷外壳、拉丝金属套环与浅色工业图纸 |
| Instrument | 深石墨、锐角、等宽标题与角标 | 边缘线、双层刻度地板与扫描图。视角栏可开关工作空间参考弧 |

- **定位关节**　悬停 Joint 列表查看对应关节环，或指向三维机械臂自动选择目标和关节。点击可固定读数，点空白解除。角落显示角度、力矩和距最近软限位的余量。按住点动时禁止拾取切换到另一条臂。
- **精调**　拖动速度倍率、夹爪开度或目标力的标签或读数，每横移 4 像素调整一个单位。点击后输入整数并按 Enter，也可使用原有滑块。
- **命令菜单**　按 Ctrl / ⌘ + K 或点顶栏搜索按钮，输入关键词，用上下方向键和 Enter 执行。支持切换主题、工作区与 Mock 硬件、Home、Stow、Clear Fault、视角和 Auto-Orbit。精确匹配优先。动作针对当前臂，仍需符合使能与互锁条件。切换 Mock 硬件会清除当前仿真状态。
- **演示**　按 F 或点击顶栏全屏按钮进入，再按 F 或点左上角退出。浏览器限制全屏时会铺满当前页面。进入时停止手动驾驶和按住点动，不会取消已经启动的自动任务。右下保留 E-Stop。输入框和弹层内屏蔽演示快捷键，Esc 始终保留给急停。视角栏可以切换慢速环绕，选定固定视角会停止环绕。
- **机械反馈**　顶栏扬声器默认静音，每次打开页面需主动开启。Web Audio 只合成短促的滤波噪声，反馈主题确认、步进点动、仿真到站、限位预警和急停。无音频文件、无背景音乐，浏览器禁用音频时仍可使用控制台。

`src/styles/packs.css` 在原有 Zinc 和强调色变量之上按主题覆盖材质和排版。`studio.ts` 负责环境反射、地板和参考弧，`robot-model.ts` 负责外壳和关节材质，`stage.tsx` 根据同一主题更新地图。参考弧仅示意连杆尺度，不参与机械臂规划。

## 硬件与工作区

顶栏在 Mock 下可直接切换硬件。切换会停止当前仿真并重置示教、队列和历史，急停锁存仍然有效。主题偏好独立保存。

| 预设 | 工作区 | 末端 |
| --- | --- | --- |
| Mobile Dual-Arm（默认） | Base、Arms、Mission | 左 6 轴夹爪，右 6 轴力控工具 |
| Mobile Base Only | Base、Mission | 隐藏机械臂和腕部视图 |
| Fixed 6-DOF Arm | Arms、Mission（示教点回放） | 单夹爪，无地图和驾驶 |

在 `src/services/manipulation.ts` 的 `profiles` 增加预设即可扩展硬件。例如加入 `'Mobile Single-Arm': { base, arms: [left] }`。也可通过 `createMockAdapter(factory, { capabilities })` 注入自有配置。关节顺序对应反馈数组，`dof` 必须等于 `joints.length`，每项提供唯一 name、min、max、home，单位为度。非全向底盘设 holonomic 为 false，侧向速度归零。末端支持 gripper、force-tool 和 io。七轴增加一个 JointSpec 即可出现 J7。

### 3D 视口

- Arms 和有臂的 Mission 默认显示 3D Model。选择 Camera Feed 或右上角互换按钮即可把模型放入画中画。副视口支持折叠。移动机器人的 Base 和 Mission 可以通过 Navigation 与 3D Model 互切，保留地图编辑和巡检功能。
- 鼠标左键旋转，滚轮缩放，右键平移。聚焦模型后，方向键旋转，Shift + 方向键平移，+ / - 缩放，Home 恢复默认视角。左下角有 Iso、Front、Side、Top、Reset。轨迹按钮保存最近 240 个末端采样点，关闭时清空。
- 网格间距为 100 mm。红、绿、蓝三条轴分别表示工具局部 X、Y、Z，琥珀色箭头表示 Fz 的方向和相对大小。选中臂的外轮廓和关节环跟随强调色。关节距任一软限位不足总行程的 7% 或 2% 时，关节环分别切换为琥珀色或红色，并显示文字提示。
- 原生 Three.js、OrbitControls 及几何体均随应用打包，按需加载。无远程模型或纹理请求。没有 WebGL2 或运行中丢失上下文时，机械臂回退至二维关节图，纯底盘回退至地图。切换工作区可重新尝试初始化。

#### 配置和坐标

在 `src/services/manipulation.ts` 的预设中可设置以下三个字段。几何单位为 mm，角度为度。机器人坐标以车体投影中心为原点，+X 向前、+Y 向左、+Z 向上。面板中的 TCP 坐标相对于该臂的安装座，模型再叠加安装偏移和偏航。

```ts
mountOffset: [0, 280, 778],
mountYaw: 49,
linkLengths: [154, 422, 312, 108, 115, 82],
```

linkLengths 依次描述旋转座到肩、肩到肘、肘到腕一、腕一到腕二、腕二到腕三、腕三到法兰。默认模型的关节轴顺序为 Z、Y、Y、X、Y、X，J2、J3 的安装零偏分别为 −25°、+22°。六段长度最小值为 100、200、165、62、70、50，以容纳外壳。显式安装高度最低为移动底盘 500、固定臂 65。额外关节按 65 mm 同轴滚转段展示。真实设备轴序或零偏不同时，需要在适配器中转换关节反馈，或替换对应的运动学和模型描述。

### 机械臂联调

1. 打开 Arms，选中一侧，点击 Enable。速度倍率为该臂独立的 5%–100%。选择 Joint 或 Cartesian。Hold 按住正负键，松开、移出、失焦、页面隐藏或切换工作区即停止。键盘聚焦按钮后可按空格。Step 支持 0.1、1、5，位移单位为 mm，角度为度。Tool 使用当前工具朝向，Base 使用基座坐标。到达软限位时停止并禁用，Clear Fault 后需重新使能并向反方向运动。
2. 相机菜单可选头部、腕部和标记叠加。左臂调整夹爪开度，右臂设置 1–40 N 的目标力并切换力控。Teach 中 Record Pose 按臂保存，MoveJ 插补关节，MoveL 插补末端位姿，也可 Move Home 或删除点位。
3. Mission 上方的 Start 在双臂 Mock 中依次执行导航、驻车、标记对齐、双臂作业和收臂。该示例独占运动权限并在驻车后自动使能，完成后禁用。Pause 冻结当前步骤并停止力控，Resume 恢复，Cancel 中断。下方独立控制巡检队列。固定单臂可在 Mission 直接执行其示教点。
4. 底盘运动或导航时禁止点动。机械臂点动、示教回放和力控期间禁止驾驶与导航，切回 Base 也无法绕过互锁。Esc 同步锁存、清零并禁用全部臂，解除后不会重放命令。诊断支持按 BASE、ARMS、SAFETY 筛选，Telemetry 可从底盘曲线切换到所选臂的关节力矩和 Fz。

Mock 使用同一套关节轴和连杆长度计算末端位姿、点动逆解和三维显示。模型采用简化的球腕机构。运动时通过采样近似检查地面、机身和连杆间距，触及边界时保留上次姿态并停止该次仿真运动。相机、力矩、接触力和标记检测均为模拟数据。该近似检查不能保证任意姿态下没有干涉，实机运动规划、碰撞检测与保护必须由机器人侧独立实现。

## 本地试驾

- Manual 下拖动摇杆，或按住 W/S 前后、A/D 左右、Q/E 旋转。输入框与弹层屏蔽驾驶快捷键。松开方向键、松开指针、失去捕获、页面隐藏、窗口失焦会清零。连续驾驶每 100 ms 刷新一次，Mock 超过 450 ms 未收到新输入会停下。
- Pan 拖动地图，滚轮或加减按钮缩放。2D Pose 和 Nav Goal 从起点向目标朝向拖动，世界坐标单位为米，角度输入在协议中用弧度。Waypoint 点击添加，也可拖动设定方向。选择这三种工具后，可点工具栏的键盘图标输入 X、Y 和朝向角度，按 Enter 提交。障碍物和车身余量范围内落点无效，原因显示在底部日志。
- 预置三个巡检点。Mission 的 Start 自动进入 Nav，可暂停、恢复、取消和循环。虚线表示队列的顺序，实线表示当前段绕障路线。编辑队列前先取消运行中的任务。Idle 中断当前任务。
- 选择动作宏后调参数并执行。进度、取消、扫描转向和回充均为本地模拟。IMU 校准、站姿与清理代价地图展示命令生命周期及参数回执，不模拟底层传感器校准和机械结构。
- 相机中的货架、托盘、深度颜色及识别框均由 Canvas 模拟，未加载真实视频或推理模型。Telemetry 以线速度为第一通道，第二通道切换角速度或电流。
- Esc 或按下 E-Stop 立即锁定，清零速度并中断导航与动作。只有点击 Release E-Stop、确认后才允许解除。Mock 解除后停在 Idle。远程模式以网关的 latched=false 回执为准。切换目标前控制台会向旧远端发送停机请求。

**实机边界**　浏览器仅能同步锁住本地命令并尽快发送停机请求。网络传输、失联和控制器响应没有零延迟保证。实机应在控制器独立实施锁存、限速、通信超时归零和硬件急停，断开连接时停止任务，不能以网页代替安全回路。接入实机前先在隔离的仿真或离地测试环境核对方向、坐标系、制动与停机回执。

## 连接与服务边界

点击顶栏主机或侧栏设置，在 Mock、ROSBridge、Custom WS 之间切换。也可以在本目录创建 .env.local，修改后重启 Vite。

```ini
VITE_ROBOT_PROTOCOL=mock
VITE_ROS_URL=ws://localhost:9090
VITE_WS_URL=ws://localhost:8000/robot
```

VITE_ROBOT_PROTOCOL 支持 mock、rosbridge、ws。HTTPS 页面使用 wss 地址。VITE_ 变量对浏览器可见，不放密钥。远端服务负责鉴权与现场权限控制。

| 文件 | 角色 |
| --- | --- |
| src/services/contracts.ts | RobotAdapter、快照、命令、传输与领域类型 |
| src/services/adapter.ts | 稳定入口、环境变量、驾驶输入与归零 |
| src/services/kinematics.ts | 关节轴、安装零偏、仿真正逆解、限位提示和近似间距检查 |
| src/components/Robot3DViewport.tsx、robot-model.ts | WebGL 生命周期、相机与参数化几何装配 |
| src/services/mockAdapter.ts | 共享状态机与本地仿真、避障、日志、偏好、动作定义 |
| src/services/rosbridgeAdapter.ts | ROS 2 话题编解码、Service 与动作网关映射 |
| src/services/wsAdapter.ts | 原生 WebSocket 生命周期与 JSON 协议 |

保留 adapter、dispatch、input 导出。可只替换对应传输适配器，也可整体替换 RobotAdapter。getSnapshot 返回稳定快照，subscribe 返回清理函数，dispatch 接收 Command 与可选 AbortSignal。stop 和 zero 不因请求取消被忽略。命令发出后要中断任务，使用 cancel-action、mission Cancel、stop-nav 或 estop。设备回复经 receive 更新权威状态。

### 多臂网关约定

两个传输共用 `contracts.ts` 的 Command 和 RobotData。远端先返回 capabilities 和按相同顺序排列的完整 arms 快照。每臂用 id 识别，反馈 enabled、fault、speed、joints、tcp（XYZ mm，RPY 度）、torques（Nm）、force（N）、target、opening、active、jog、move 和 poses。未完成的移动保持 jog 或 move 非空，力控期间保持 active。sequence 返回步骤列表、当前索引、已用秒数和状态。日志可带 subsystem。相机选择由 ui.armView 发送，网关返回 video 和可选 secondaryVideo。

```json
{"type":"arm","id":"left","op":"enable"}
{"type":"arm","id":"left","op":"jog","value":{"space":"Joint","frame":"Base","axis":0,"sign":1,"step":0}}
{"type":"arm","id":"left","op":"stop"}
{"type":"arm","id":"right","op":"target","value":12}
{"type":"sequence","value":"Cancel"}
```

axis 从 0 开始，step 为 0 表示 Hold。网关必须在命令处理后按序回传 arms、sequence 或底盘 goal / action / mission 快照，拒绝时也返回当前状态及原因。客户端等待相应回执期间保留跨子系统互锁。真实网关应绑定会话和命令序号、校验状态新鲜度，独立实现点动超时、速度限制、软限位和互锁。estop 必须同时停掉导航、双臂、力控和任务，不能只发送零速。

### ROSBridge

在目标 ROS 2 环境中启动适配该发行版的 rosbridge_suite WebSocket 服务，例如 `ros2 launch rosbridge_server rosbridge_websocket_launch.xml`。选择 ROSBridge 与实际地址，按设备配置校对以下映射。参考 [rosbridge 协议](https://github.com/RobotWebTools/rosbridge_suite/blob/ros2/ROSBRIDGE_PROTOCOL.md)。

| 方向 | 名称 | 类型和处理 |
| --- | --- | --- |
| 订阅 | /map | nav_msgs/msg/OccupancyGrid，米/格，行优先，-1 未知，0 空闲，≥50 占用 |
| 订阅 | /odom | nav_msgs/msg/Odometry，提取平面位置和四元数航向 |
| 订阅 | /scan | sensor_msgs/msg/LaserScan，过滤量程后转换为世界坐标 |
| 订阅 | /joint_states、/left/joint_states、/right/joint_states | sensor_msgs/msg/JointState，按 name 映射，弧度转度，effort 作为力矩。分臂命名空间缺少前缀时自动补 left_ 或 right_ |
| 发布 | /cmd_vel | geometry_msgs/msg/Twist，linear.x/y 为 m/s，angular.z 为 rad/s |
| 发布 | /goal_pose | geometry_msgs/msg/PoseStamped，frame_id=map |
| 发布 | /initialpose | geometry_msgs/msg/PoseWithCovarianceStamped，带平面协方差 |
| 调用 | /console/estop | **自定义网关** std_srvs/srv/SetBool，true 锁定，false 请求解除 |
| 发布 / 订阅 | /console/command、/console/state | **自定义网关** std_msgs/msg/String，data 内为命令或状态 JSON |

示例假设 odom 位姿已对齐 map，雷达位于底盘原点。存在 TF 偏移时在网关完成时间同步和 map ← odom、base ← laser 坐标变换。依据实际 QoS、话题重映射、底盘类型和速度消息版本调整适配器。仅发布 /goal_pose 不保证导航栈已接收或取消目标。

将 /console/command 中的 arm.id 路由至对应命名空间。网关可将 Joint / Cartesian 点动映射到 MoveIt Servo 的 delta_joint_cmds / delta_twist_cmds，在网关完成单位与参考系转换。MoveJ 与 Home 可走 MoveGroup，stow 对接设备端经校验的收臂姿态，MoveL 经笛卡尔路径规划及校验后执行。stop 应撤销当前轨迹和 Servo，夹爪与力控使用设备专用接口。以上映射需在机器人侧实现，单独订阅 joint_states 不提供使能、末端力或急停回执。

网关需把 mode、mission、stop-nav、point/Waypoint、action、cancel-action、视频选路等映射到现场 Action 或 Service。例如导航可映射到 Nav2 NavigateToPose / FollowWaypoints，保存 goal ID 并在取消和急停时撤销。用 /console/state 回传 mode、mission、goal、path、action、telemetry、视频、latched。设备锁存优先于任何速度、导航和动作命令。若缺少这些自定义端点，仅标准话题部分可用。Online 表示 WebSocket 已连接，不代表控制器就绪。

### Custom WS

使用原生 RFC 6455 JSON WebSocket，例如 FastAPI 的 websocket 路由。Flask-SocketIO 需要原生 WebSocket 桥或替换传输层为匹配的 Socket.IO 客户端。连接时发送 subscribe，后续每帧一个 Command，服务端发送 type=state 的增量快照。嵌套结构必须按 contracts.ts 提供完整字段，地图 data 在 JSON 中为数字数组。video 为浏览器可显示的受信图片 URL 或 data URL。

```json
{"type":"subscribe","topics":["state","video","logs","capabilities","arms","sequence"]}
{"type":"mode","value":"Manual"}
{"type":"drive","value":{"x":0.2,"y":0,"z":0}}
{"type":"zero"}
{"type":"estop"}
{"type":"state","data":{"latched":true,"mode":"Idle","log":"Drive stopped"}}
{"type":"release"}
{"type":"state","data":{"latched":false,"mode":"Idle"}}
```

### 新增动作

在 mockAdapter.ts 的 actions 数组添加唯一 id、name、parameter、value、min、max、unit、duration（秒）。例如 `{id:'lamp',name:'Work light',parameter:'Brightness',value:60,min:1,max:100,unit:'%',duration:1}`。面板自动生成入口和参数控件。需要模拟副作用时在 tick 完成分支按 id 实现。网关收到 action 时按 id 校验参数，回传 ActionExecution，取消时中止对应任务并回传 Cancelled。无需修改组件。
