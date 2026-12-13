# Robot Console

独立的移动机器人网页控制台。默认以本地 Mock 启动，使用已验收的 Radix / nova、Zinc、四套强调色和本地 Inter / JetBrains Mono。需要 Node.js ≥22.12。

```sh
npm install
npm run dev -- --port 5176
npm run typecheck
npm test
npm run build
```

打开 http://127.0.0.1:5176/ 。主题和色点分别使用 robot-console-shadcn-v1、robot-console-accent-v1，不依赖仓库根目录。启动前可在 index.html 和 mockAdapter.ts 同步更改默认 cobalt。组件源来自 01 的官方 shadcn CLI 文件，Select 和 Progress 来自 02。字体与组件许可见 public/licenses。

## 本地试驾

- Manual 下拖动摇杆，或按住 W/S 前后、A/D 左右、Q/E 旋转。输入框与弹层屏蔽驾驶快捷键。松开方向键、松开指针、失去捕获、页面隐藏、窗口失焦会清零。连续驾驶每 100 ms 刷新一次，Mock 超过 450 ms 未收到新输入会停下。
- Pan 拖动地图，滚轮或加减按钮缩放。2D Pose 和 Nav Goal 从起点向目标朝向拖动，世界坐标单位为米，角度输入在协议中用弧度。Waypoint 点击添加，也可拖动设定方向。选择这三种工具后，可点工具栏的键盘图标输入 X、Y 和朝向角度，按 Enter 提交。障碍物和车身余量范围内落点无效，原因显示在底部日志。
- 预置三个巡检点。Mission 的 Start 自动进入 Nav，可暂停、恢复、取消和循环。虚线表示队列的顺序，实线表示当前段绕障路线。编辑队列前先取消运行中的任务。Idle 中断当前任务。
- 选择动作宏后调参数并执行。进度、取消、扫描转向、回充和夹爪状态均为本地模拟。IMU 校准、站姿与清理代价地图展示命令生命周期及参数回执，不模拟底层传感器校准和机械结构。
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
| src/services/mockAdapter.ts | 共享状态机与本地仿真、避障、日志、偏好、动作定义 |
| src/services/rosbridgeAdapter.ts | ROS 2 话题编解码、Service 与动作网关映射 |
| src/services/wsAdapter.ts | 原生 WebSocket 生命周期与 JSON 协议 |

保留 adapter、dispatch、input 导出。可只替换对应传输适配器，也可整体替换 RobotAdapter。getSnapshot 返回稳定快照，subscribe 返回清理函数，dispatch 接收 Command 与可选 AbortSignal。stop 和 zero 不因请求取消被忽略。命令发出后要中断任务，使用 cancel-action、mission Cancel、stop-nav 或 estop。设备回复经 receive 更新权威状态。

### ROSBridge

在目标 ROS 2 环境中启动适配该发行版的 rosbridge_suite WebSocket 服务，例如 `ros2 launch rosbridge_server rosbridge_websocket_launch.xml`。选择 ROSBridge 与实际地址，按设备配置校对以下映射。参考 [rosbridge 协议](https://github.com/RobotWebTools/rosbridge_suite/blob/ros2/ROSBRIDGE_PROTOCOL.md)。

| 方向 | 名称 | 类型和处理 |
| --- | --- | --- |
| 订阅 | /map | nav_msgs/msg/OccupancyGrid，米/格，行优先，-1 未知，0 空闲，≥50 占用 |
| 订阅 | /odom | nav_msgs/msg/Odometry，提取平面位置和四元数航向 |
| 订阅 | /scan | sensor_msgs/msg/LaserScan，过滤量程后转换为世界坐标 |
| 发布 | /cmd_vel | geometry_msgs/msg/Twist，linear.x/y 为 m/s，angular.z 为 rad/s |
| 发布 | /goal_pose | geometry_msgs/msg/PoseStamped，frame_id=map |
| 发布 | /initialpose | geometry_msgs/msg/PoseWithCovarianceStamped，带平面协方差 |
| 调用 | /console/estop | **自定义网关** std_srvs/srv/SetBool，true 锁定，false 请求解除 |
| 发布 / 订阅 | /console/command、/console/state | **自定义网关** std_msgs/msg/String，data 内为命令或状态 JSON |

示例假设 odom 位姿已对齐 map，雷达位于底盘原点。存在 TF 偏移时在网关完成时间同步和 map ← odom、base ← laser 坐标变换。依据实际 QoS、话题重映射、底盘类型和速度消息版本调整适配器。仅发布 /goal_pose 不保证导航栈已接收或取消目标。

网关需把 mode、mission、stop-nav、point/Waypoint、action、cancel-action、视频选路等映射到现场 Action 或 Service。例如导航可映射到 Nav2 NavigateToPose / FollowWaypoints，保存 goal ID 并在取消和急停时撤销。用 /console/state 回传 mode、mission、goal、path、action、telemetry、视频、latched。设备锁存优先于任何速度、导航和动作命令。若缺少这些自定义端点，仅标准话题部分可用。Online 表示 WebSocket 已连接，不代表控制器就绪。

### Custom WS

使用原生 RFC 6455 JSON WebSocket，例如 FastAPI 的 websocket 路由。Flask-SocketIO 需要原生 WebSocket 桥或替换传输层为匹配的 Socket.IO 客户端。连接时发送 subscribe，后续每帧一个 Command，服务端发送 type=state 的增量快照。嵌套结构必须按 contracts.ts 提供完整字段，地图 data 在 JSON 中为数字数组。video 为浏览器可显示的受信图片 URL 或 data URL。

```json
{"type":"subscribe","topics":["state","video","logs"]}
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
