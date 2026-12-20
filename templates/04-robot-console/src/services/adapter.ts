import { createMockAdapter, zero } from "./mockAdapter";
import { rosbridgeAdapter } from "./rosbridgeAdapter";
import { wsAdapter } from "./wsAdapter";
import type { RobotAdapter, Command, TwistCommand } from "./contracts";
const env = import.meta.env ?? {};
export const adapter: RobotAdapter = createMockAdapter(
  (p) => (p === "ROSBridge" ? rosbridgeAdapter() : wsAdapter()),
  {
    protocol:
      env.VITE_ROBOT_PROTOCOL === "rosbridge"
        ? "ROSBridge"
        : env.VITE_ROBOT_PROTOCOL === "ws"
          ? "Custom WS"
          : "Mock",
    ros: env.VITE_ROS_URL,
    ws: env.VITE_WS_URL,
  },
);
export const dispatch = (c: Command) => void adapter.dispatch(c);
export { zero };
export function driveInput(robot: RobotAdapter) {
  const keys = new Set<string>();
  let stick = zero,
    timer: ReturnType<typeof setInterval> | undefined;
  function release() {
    clearInterval(timer);
    timer = undefined;
    keys.clear();
    stick = zero;
    void robot.dispatch({ type: "zero" });
  }
  const pressed = (k: string) => Number(keys.has(k));
  function update() {
    const s = robot.getSnapshot();
    if (
      s.ui.showcase ||
      s.ui.commands ||
      s.workspace !== "Base" ||
      !s.capabilities.base?.enabled ||
      s.arms.some((a) => a.active || a.move || a.jog) ||
      ["Running", "Paused"].includes(s.sequence.state) ||
      s.estop.latched ||
      s.mode !== "Manual" ||
      s.connection !== "Online" ||
      s.action?.state === "Running"
    ) {
      release();
      return;
    }
    const value = {
      x: stick.x + pressed("w") - pressed("s"),
      y: stick.y + pressed("a") - pressed("d"),
      z: stick.z + pressed("q") - pressed("e"),
    };
    if (!value.x && !value.y && !value.z) {
      release();
      return;
    }
    void robot.dispatch({ type: "drive", value });
    if (!timer) timer = setInterval(update, 100);
  }
  return {
    release,
    move(value: TwistCommand) {
      stick = value;
      update();
    },
    key(k: string, down: boolean) {
      if (!"wasdqe".includes(k) || k.length !== 1) return;
      if (!down) {
        if (keys.has(k)) release();
        return;
      }
      keys.add(k);
      update();
    },
  };
}
export const input = driveInput(adapter);
