import type { Pose2D, MapGrid } from "./contracts";
import { socketTransport, receiveState } from "./wsAdapter";
type RosPose = {
  position: { x: number; y: number };
  orientation: { x: number; y: number; z: number; w: number };
};
type Frame = {
  pose: { pose: RosPose };
  info: { width: number; height: number; resolution: number; origin: RosPose };
  data: string | number[];
  name: string[];
  position: number[];
  effort?: number[];
  ranges: number[];
  angle_min: number;
  angle_increment: number;
  range_min: number;
  range_max: number;
};
function pose(p: RosPose) {
  const { x, y, z, w } = p.orientation;
  return {
    x: p.position.x,
    y: p.position.y,
    yaw: Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z)),
  };
}
function stamped(p: Pose2D) {
  return {
    header: { frame_id: "map" },
    pose: {
      position: { x: p.x, y: p.y, z: 0 },
      orientation: {
        x: 0,
        y: 0,
        z: Math.sin(p.yaw / 2),
        w: Math.cos(p.yaw / 2),
      },
    },
  };
}
export function rosbridgeAdapter() {
  let base: Pose2D | undefined;
  const topics = {
    "/joint_states": "sensor_msgs/msg/JointState",
    "/left/joint_states": "sensor_msgs/msg/JointState",
    "/right/joint_states": "sensor_msgs/msg/JointState",
    "/map": "nav_msgs/msg/OccupancyGrid",
    "/odom": "nav_msgs/msg/Odometry",
    "/scan": "sensor_msgs/msg/LaserScan",
    "/console/state": "std_msgs/msg/String",
  };
  return socketTransport(
    (write) => {
      for (const [topic, type] of Object.entries(topics))
        write({ op: "subscribe", topic, type, throttle_rate: 50 });
      for (const [topic, type] of Object.entries({
        "/cmd_vel": "geometry_msgs/msg/Twist",
        "/goal_pose": "geometry_msgs/msg/PoseStamped",
        "/initialpose": "geometry_msgs/msg/PoseWithCovarianceStamped",
        "/console/command": "std_msgs/msg/String",
      }))
        write({ op: "advertise", topic, type });
    },
    (frame, receive) => {
      if (frame.op !== "publish") return;
      const msg = frame.msg as Frame;
      switch (frame.topic) {
        case "/joint_states":
        case "/left/joint_states":
        case "/right/joint_states": {
          const ns =
            frame.topic.split("/").length === 3
              ? frame.topic.split("/")[1] + "_"
              : "";
          if (
            msg.name.length !== msg.position.length ||
            !msg.position.every(Number.isFinite)
          )
            throw Error();
          const jointFrame = Object.fromEntries(
            msg.name.map((name, i) => [
              ns && !name.startsWith(ns) ? ns + name : name,
              {
                angle: (msg.position[i] * 180) / Math.PI,
                torque: msg.effort?.[i],
              },
            ]),
          );
          receive({ jointFrame });
          break;
        }
        case "/map": {
          const { origin, ...info } = msg.info;
          const grid: MapGrid = {
            ...info,
            origin: pose(origin),
            data: Int8Array.from(msg.data as number[]),
            name: "ROS map",
          };
          if (
            grid.width * grid.height !== grid.data.length ||
            grid.resolution <= 0
          )
            throw Error();
          receive({ map: grid });
          break;
        }
        case "/odom":
          base = pose(msg.pose.pose);
          receive({ pose: base });
          break;
        case "/scan": {
          const p = base;
          if (!p) return;
          receive({
            scan: {
              points: msg.ranges.flatMap((r, i) => {
                const yaw = p.yaw + msg.angle_min + i * msg.angle_increment;
                return Number.isFinite(r) &&
                  r >= msg.range_min &&
                  r <= msg.range_max
                  ? [
                      {
                        x: p.x + Math.cos(yaw) * r,
                        y: p.y + Math.sin(yaw) * r,
                        yaw,
                      },
                    ]
                  : [];
              }),
            },
          });
          break;
        }
        case "/console/state":
          receiveState(JSON.parse(String(msg.data)), receive);
      }
    },
    (c, write) => {
      const publish = (topic: string, msg: unknown) =>
        write({ op: "publish", topic, msg });
      if (c.type === "drive" || c.type === "zero") {
        const v = c.type === "zero" ? { x: 0, y: 0, z: 0 } : c.value;
        publish("/cmd_vel", {
          linear: { x: v.x, y: v.y, z: 0 },
          angular: { x: 0, y: 0, z: v.z },
        });
        return;
      }
      if (c.type === "point" && c.tool === "Nav Goal") {
        publish("/goal_pose", stamped(c.value));
        return;
      }
      if (c.type === "point" && c.tool === "2D Pose") {
        const p = stamped(c.value);
        publish("/initialpose", {
          header: p.header,
          pose: {
            pose: p.pose,
            covariance: Array.from({ length: 36 }, (_, i) =>
              i === 0 || i === 7 ? 0.25 : i === 35 ? 0.07 : 0,
            ),
          },
        });
        return;
      }
      // Robot-specific service contract, implemented by the gateway.
      if (c.type === "estop" || c.type === "release") {
        write({
          op: "call_service",
          service: "/console/estop",
          args: { data: c.type === "estop" },
        });
        return;
      }
      // Gateway routes arm.id into /left or /right. Convert degrees and mm to SI.
      // Jog -> MoveIt Servo delta_joint_cmds / delta_twist_cmds (Base or Tool).
      // Stop must cancel Servo and trajectories. MoveJ/Home -> MoveGroup;
      // MoveL -> Cartesian path + ExecuteTrajectory after limit & collision checks.
      // /console/estop must latch both namespaces, Nav2 and the chassis together.
      // Map action / cancel-action to your ROS 2 action server in the gateway.
      publish("/console/command", { data: JSON.stringify(c) });
    },
  );
}
